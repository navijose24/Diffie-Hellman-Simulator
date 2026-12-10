"""Minimal runnable verification suite for crypto, network, and API behavior."""

from fastapi.testclient import TestClient

from app import app
from crypto import decrypt_message, encrypt_message, run_diffie_hellman
from network import shortest_path, simulate_transmission


def main() -> None:
    # 1. Diffie-Hellman shared secret agreement across all groups
    for group in ("64", "256", "2048"):
        res, aes_key = run_diffie_hellman(group)
        assert res.secrets_match, f"Shared secret mismatch in group {group}"
        assert res.source_shared_hex == res.dest_shared_hex
        assert len(aes_key) == 32

        msg = "Hello secure network!"
        nonce, ct = encrypt_message(msg, aes_key)
        ok, decoded = decrypt_message(nonce, ct, aes_key)
        assert ok and decoded == msg

    # 2. Shortest path and lossless transmission roundtrip
    path = shortest_path()
    assert path[0] == "Source" and path[-1] == "Destination"
    _, key = run_diffie_hellman("256")
    msg = "Packetized AES payload verification test."
    nonce, ct = encrypt_message(msg, key)
    wire = nonce + ct

    records, chunks, metrics = simulate_transmission(
        payload=wire,
        plaintext_bytes=len(msg.encode()),
        packet_size=16,
        link_loss_prob=0.0,
        routing_mode="shortest",
    )
    assert metrics.lost_packets == 0
    assert metrics.delivery_rate_pct == 100.0
    reassembled = b"".join(chunks[i] for i in range(1, len(records) + 1))
    ok, decoded = decrypt_message(reassembled[:12], reassembled[12:], key)
    assert ok and decoded == msg

    # 3. Complete loss scenario fails decryption cleanly
    _, chunks_lost, metrics_lost = simulate_transmission(
        payload=wire,
        plaintext_bytes=len(msg.encode()),
        packet_size=16,
        link_loss_prob=1.0,
        routing_mode="shortest",
        retransmit=False,
    )
    assert metrics_lost.delivered_packets == 0
    assert len(chunks_lost) == 0

    # 4. API endpoint integration check
    client = TestClient(app)
    resp = client.get("/")
    assert resp.status_code == 200 and "Diffie-Hellman" in resp.text

    sim_resp = client.post(
        "/api/simulate",
        json={
            "message": "College mini project verification",
            "dh_group": "256",
            "packet_size": 24,
            "loss_probability": 0.0,
            "routing_mode": "multipath",
            "retransmit": False,
        },
    )
    assert sim_resp.status_code == 200
    body = sim_resp.json()
    assert body["key_exchange"]["secrets_match"] is True
    assert body["decryption"]["verified"] is True
    assert body["decryption"]["output"] == "College mini project verification"
    print("All simulator checks passed.")


if __name__ == "__main__":
    main()
