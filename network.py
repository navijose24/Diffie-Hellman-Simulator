"""Simulated packetized network routing and probability-based traffic evaluation."""

from dataclasses import dataclass
import heapq
import random

# Fixed 6-node network topology: (neighbor, base_latency_ms, base_loss_weight)
TOPOLOGY: dict[str, list[tuple[str, float, float]]] = {
    "Source": [("R1", 8.0, 0.8), ("R2", 12.0, 0.6)],
    "R1": [("Source", 8.0, 0.8), ("R3", 10.0, 1.0), ("R2", 6.0, 0.7)],
    "R2": [("Source", 12.0, 0.6), ("R1", 6.0, 0.7), ("R4", 11.0, 0.9)],
    "R3": [("R1", 10.0, 1.0), ("R4", 7.0, 0.8), ("Destination", 9.0, 1.0)],
    "R4": [("R2", 11.0, 0.9), ("R3", 7.0, 0.8), ("Destination", 10.0, 0.9)],
    "Destination": [("R3", 9.0, 1.0), ("R4", 10.0, 0.9)],
}

NODE_POSITIONS: dict[str, tuple[int, int]] = {
    "Source": (70, 130),
    "R1": (235, 65),
    "R2": (235, 195),
    "R3": (425, 65),
    "R4": (425, 195),
    "Destination": (590, 130),
}

ROUTING_PATHS: list[list[str]] = [
    ["Source", "R1", "R3", "Destination"],
    ["Source", "R2", "R4", "Destination"],
    ["Source", "R1", "R2", "R4", "Destination"],
    ["Source", "R1", "R3", "R4", "Destination"],
]


@dataclass(frozen=True)
class PacketRecord:
    seq: int
    size_bytes: int
    payload_hex: str
    route: list[str]
    latency_ms: float
    attempts: int
    delivered: bool
    dropped_at: str | None


@dataclass(frozen=True)
class NetworkMetrics:
    total_packets: int
    delivered_packets: int
    lost_packets: int
    total_transmissions: int
    retransmissions: int
    delivery_rate_pct: float
    loss_rate_pct: float
    avg_latency_ms: float
    plaintext_bytes: int
    encrypted_bytes: int


def shortest_path(start: str = "Source", end: str = "Destination") -> list[str]:
    """Compute minimum-latency path using Dijkstra's algorithm."""
    heap: list[tuple[float, str, list[str]]] = [(0.0, start, [start])]
    visited: set[str] = set()

    while heap:
        cost, node, path = heapq.heappop(heap)
        if node == end:
            return path
        if node in visited:
            continue
        visited.add(node)
        for neighbor, latency, _ in TOPOLOGY[node]:
            if neighbor not in visited:
                heapq.heappush(heap, (cost + latency, neighbor, path + [neighbor]))
    return [start, end]


def _link_stats(u: str, v: str) -> tuple[float, float]:
    for neighbor, latency, weight in TOPOLOGY[u]:
        if neighbor == v:
            return latency, weight
    return 10.0, 1.0


def _traverse_once(route: list[str], link_loss_prob: float) -> tuple[bool, float, str | None]:
    """Simulate a single hop-by-hop traversal for one packet."""
    total_latency = 0.0
    for idx in range(len(route) - 1):
        u, v = route[idx], route[idx + 1]
        base_latency, weight = _link_stats(u, v)
        # Jitter +/- 20% simulates realistic queuing variance across links.
        total_latency += base_latency * random.uniform(0.8, 1.2)
        effective_loss = min(0.95, max(0.0, link_loss_prob * weight))
        if random.random() < effective_loss:
            return False, round(total_latency, 2), f"{u} -> {v}"
    return True, round(total_latency, 2), None


def simulate_transmission(
    payload: bytes,
    plaintext_bytes: int,
    packet_size: int = 32,
    link_loss_prob: float = 0.1,
    routing_mode: str = "shortest",
    retransmit: bool = False,
    max_attempts: int = 4,
) -> tuple[list[PacketRecord], dict[int, bytes], NetworkMetrics]:
    """Split encrypted payload into packets, route them, and evaluate network metrics."""
    if packet_size < 8:
        raise ValueError("packet_size must be at least 8 bytes")

    chunks = [payload[i : i + packet_size] for i in range(0, len(payload), packet_size)]
    primary_route = shortest_path()

    records: list[PacketRecord] = []
    received_chunks: dict[int, bytes] = {}
    total_transmissions = 0
    delivered_latencies: list[float] = []

    for seq, chunk in enumerate(chunks, start=1):
        attempts = 0
        delivered = False
        cumulative_latency = 0.0
        dropped_at: str | None = None
        chosen_route = primary_route

        max_tries = max_attempts if retransmit else 1
        while attempts < max_tries and not delivered:
            attempts += 1
            total_transmissions += 1
            if routing_mode == "multipath":
                chosen_route = random.choice(ROUTING_PATHS)
            else:
                chosen_route = primary_route

            ok, hop_latency, drop_edge = _traverse_once(chosen_route, link_loss_prob)
            cumulative_latency += hop_latency
            if ok:
                delivered = True
                dropped_at = None
                received_chunks[seq] = chunk
                delivered_latencies.append(round(cumulative_latency, 2))
            else:
                dropped_at = drop_edge

        records.append(
            PacketRecord(
                seq=seq,
                size_bytes=len(chunk),
                payload_hex=chunk.hex().upper(),
                route=chosen_route,
                latency_ms=round(cumulative_latency, 2),
                attempts=attempts,
                delivered=delivered,
                dropped_at=dropped_at,
            )
        )

    total_packets = len(records)
    delivered_count = sum(1 for r in records if r.delivered)
    lost_count = total_packets - delivered_count
    delivery_rate = round((delivered_count / total_packets) * 100, 1) if total_packets else 0.0
    loss_rate = round(100.0 - delivery_rate, 1) if total_packets else 0.0
    avg_latency = (
        round(sum(delivered_latencies) / len(delivered_latencies), 2)
        if delivered_latencies
        else 0.0
    )

    metrics = NetworkMetrics(
        total_packets=total_packets,
        delivered_packets=delivered_count,
        lost_packets=lost_count,
        total_transmissions=total_transmissions,
        retransmissions=total_transmissions - total_packets,
        delivery_rate_pct=delivery_rate,
        loss_rate_pct=loss_rate,
        avg_latency_ms=avg_latency,
        plaintext_bytes=plaintext_bytes,
        encrypted_bytes=len(payload),
    )
    return records, received_chunks, metrics
