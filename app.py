"""FastAPI server for the Diffie-Hellman Secure Communication & Network Simulator."""

from dataclasses import asdict
import json
from pathlib import Path
from typing import Literal
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from crypto import decrypt_message, encrypt_message, run_diffie_hellman
from network import NODE_POSITIONS, TOPOLOGY, simulate_transmission

STATIC_DIR = Path(__file__).parent / "static"
LEVELS_FILE = Path(__file__).parent / "levels.json"

app = FastAPI(title="Diffie-Hellman Secure Channel Simulator")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


class NodeDownEvent(BaseModel):
    node: Literal["Source", "R1", "R2", "R3", "R4", "Destination"]
    after_packet: int = Field(default=1, ge=0, le=50)


class SimulationRequest(BaseModel):
    message: str = Field(
        default="Meet at Gate 4 at 18:30. Coordinates encrypted via DH-AES.",
        min_length=1,
        max_length=1000,
    )
    dh_group: Literal["64", "256", "2048"] = "256"
    packet_size: int = Field(default=24, ge=8, le=128)
    loss_probability: float = Field(default=0.10, ge=0.0, le=0.45)
    routing_mode: Literal["shortest", "multipath"] = "shortest"
    retransmit: bool = False
    link_loss_overrides: dict[str, float] | None = None
    node_down: NodeDownEvent | None = None
    seed: int | None = None
    mitm_intercept: bool = False


@app.get("/")
def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/levels")
def get_levels() -> dict[str, object]:
    with LEVELS_FILE.open("r", encoding="utf-8") as fh:
        return json.load(fh)


def _topology_payload() -> dict[str, object]:
    edges: list[dict[str, object]] = []
    seen: set[tuple[str, str]] = set()
    for u, neighbors in TOPOLOGY.items():
        for v, latency, _ in neighbors:
            pair = tuple(sorted((u, v)))
            if pair not in seen:
                seen.add(pair)
                edges.append({"from": u, "to": v, "latency_ms": latency})
    return {"nodes": NODE_POSITIONS, "edges": edges}


@app.post("/api/simulate")
def simulate(req: SimulationRequest) -> dict[str, object]:
    dh_result, aes_key = run_diffie_hellman(
        req.dh_group, seed=req.seed, mitm_intercept=req.mitm_intercept
    )
    nonce, ciphertext = encrypt_message(req.message, aes_key, seed=req.seed)
    wire_payload = nonce + ciphertext

    records, received_chunks, metrics = simulate_transmission(
        payload=wire_payload,
        plaintext_bytes=len(req.message.encode("utf-8")),
        packet_size=req.packet_size,
        link_loss_prob=req.loss_probability,
        routing_mode=req.routing_mode,
        retransmit=req.retransmit,
        link_loss_overrides=req.link_loss_overrides,
        node_down=req.node_down.model_dump() if req.node_down else None,
        seed=req.seed,
    )

    if len(received_chunks) == metrics.total_packets and metrics.total_packets > 0:
        reassembled = b"".join(
            received_chunks[i] for i in range(1, metrics.total_packets + 1)
        )
        # In MITM mode, Destination holds a different AES key derived from Mallory's public value.
        dest_key = (
            bytes.fromhex(dh_result.dest_aes_key_hex)
            if dh_result.mitm_intercepted and dh_result.dest_aes_key_hex
            else aes_key
        )
        dec_ok, dec_output = decrypt_message(
            reassembled[:12], reassembled[12:], dest_key
        )
        if not dec_ok and dh_result.mitm_intercepted:
            dec_output = (
                "AES-GCM verification failed: shared secrets do not match due to "
                "Man-in-the-Middle public key substitution."
            )
    else:
        missing = metrics.total_packets - len(received_chunks)
        dec_ok = False
        dec_output = (
            f"AES-GCM verification failed: {missing} of {metrics.total_packets} "
            "packet(s) lost in transit. Enable retransmission or lower link loss."
        )

    return {
        "key_exchange": asdict(dh_result),
        "encryption": {
            "algorithm": "AES-256-GCM",
            "nonce_hex": nonce.hex().upper(),
            "ciphertext_hex": ciphertext.hex().upper(),
            "plaintext_bytes": metrics.plaintext_bytes,
            "wire_bytes": len(wire_payload),
        },
        "topology": _topology_payload(),
        "packets": [asdict(r) for r in records],
        "metrics": asdict(metrics),
        "decryption": {
            "verified": dec_ok,
            "output": dec_output,
        },
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("app:app", host="127.0.0.1", port=8000, reload=False)
