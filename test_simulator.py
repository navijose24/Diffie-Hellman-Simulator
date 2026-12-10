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

    # 5. Seeded RNG reproducibility & per-link loss override
    r1 = client.post(
        "/api/simulate",
        json={
            "message": "Seeded deterministic check",
            "dh_group": "256",
            "packet_size": 24,
            "loss_probability": 0.0,
            "routing_mode": "shortest",
            "retransmit": False,
            "link_loss_overrides": {"R1|R3": 0.95},
            "seed": 42,
        },
    ).json()
    r2 = client.post(
        "/api/simulate",
        json={
            "message": "Seeded deterministic check",
            "dh_group": "256",
            "packet_size": 24,
            "loss_probability": 0.0,
            "routing_mode": "shortest",
            "retransmit": False,
            "link_loss_overrides": {"R1|R3": 0.95},
            "seed": 42,
        },
    ).json()
    assert r1["packets"] == r2["packets"]
    assert r1["metrics"]["lost_packets"] > 0

    # 6. Node-down mid-run: shortest fails on R3, multipath + ARQ survives
    down_fail = client.post(
        "/api/simulate",
        json={
            "message": "Emergency failover check across multiple packets",
            "dh_group": "256",
            "packet_size": 16,
            "loss_probability": 0.0,
            "routing_mode": "shortest",
            "retransmit": True,
            "node_down": {"node": "R3", "after_packet": 1},
            "seed": 404,
        },
    ).json()
    assert down_fail["decryption"]["verified"] is False
    assert down_fail["metrics"]["lost_packets"] > 0

    down_ok = client.post(
        "/api/simulate",
        json={
            "message": "Emergency failover check across multiple packets",
            "dh_group": "256",
            "packet_size": 16,
            "loss_probability": 0.0,
            "routing_mode": "multipath",
            "retransmit": True,
            "node_down": {"node": "R3", "after_packet": 1},
            "seed": 404,
        },
    ).json()
    assert down_ok["decryption"]["verified"] is True
    assert down_ok["metrics"]["delivery_rate_pct"] == 100.0

    # 7. MITM interception causes secret mismatch & AES-GCM failure
    mitm_resp = client.post(
        "/api/simulate",
        json={
            "message": "MITM test payload",
            "dh_group": "256",
            "packet_size": 32,
            "loss_probability": 0.0,
            "routing_mode": "shortest",
            "retransmit": False,
            "mitm_intercept": True,
            "seed": 77,
        },
    ).json()
    assert mitm_resp["key_exchange"]["secrets_match"] is False
    assert mitm_resp["key_exchange"]["mitm_intercepted"] is True
    assert mitm_resp["decryption"]["verified"] is False

    # 8. /api/levels endpoint and mission solvability check
    levels_resp = client.get("/api/levels")
    assert levels_resp.status_code == 200
    levels = levels_resp.json()
    assert len(levels["missions"]) == 5
    assert len(levels["attacker_levels"]) == 2
    for m in levels["missions"]:
        opt_routing = "shortest" if m["number"] in (1, 2) else "multipath"
        sim = client.post(
            "/api/simulate",
            json={
                "message": m["message"],
                "dh_group": m["controls"]["allowed_groups"][-1],
                "packet_size": m["controls"]["allowed_packet_sizes"][-1],
                "loss_probability": m["config"]["loss_probability"],
                "routing_mode": opt_routing,
                "retransmit": m["controls"]["allow_retransmit"],
                "link_loss_overrides": m["config"]["link_loss_overrides"],
                "node_down": m["config"]["node_down"],
                "seed": m["config"]["seed"],
            },
        ).json()
        assert sim["decryption"]["verified"] is True, f"{m['id']} failed decrypt: {sim['metrics']}"
        assert sim["metrics"]["delivery_rate_pct"] >= m["win"]["min_pdr"], f"{m['id']} PDR too low"
        assert (
            sim["metrics"]["avg_latency_ms"] <= m["win"]["max_avg_latency_ms"]
        ), f"{m['id']} latency {sim['metrics']['avg_latency_ms']} > {m['win']['max_avg_latency_ms']}"
        if "max_retransmissions" in m["win"]:
            assert (
                sim["metrics"]["retransmissions"] <= m["win"]["max_retransmissions"]
            ), f"{m['id']} retries {sim['metrics']['retransmissions']} > {m['win']['max_retransmissions']}"

    print("All simulator checks passed.")


if __name__ == "__main__":
    main()
