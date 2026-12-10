# Secure Channel: The Game (Diffie-Hellman & Network Simulator)

A Python + vanilla JS web simulator and interactive mini-game demonstrating **Diffie-Hellman Key Exchange**, **AES-256-GCM** authenticated encryption, **probabilistic packet-level network routing**, and **adversary threats**.

## Modes & Features

### 1. Mission Mode (5 Escalating Levels)
- **Level Select & Progression**: 5 campaign missions (`L1`–`L5`) served from `levels.json` via `/api/levels`, with a **1–3 star rating** per level (integrity, speed, efficiency) persisted in `localStorage`.
- **Escalating Network Conditions**:
  - `L1 · Clean Wire`: No packet loss; select a strong DH prime group (`>= 256-bit`) and shortest-path routing.
  - `L2 · Static on the Line`: 15% uniform link loss requiring ARQ retransmission.
  - `L3 · Congested Trunk`: 75% loss override on link `R1–R3`, solved with Balanced Multi-Path + ARQ.
  - `L4 · Router Outage`: Mid-run `R3` node failure after packet #1, requiring Multi-Path failover + ARQ.
  - `L5 · Zero Margin`: High base and link-specific loss under a tight latency and retransmission budget.
- **Live HUD & Result Modal**: Shows current level, objective, live PDR, latency, retransmissions, stars, breakdown checks, hints, replay, and retry controls.

### 2. Attacker Mode (Simulated Adversary Lab)
- **Eve (Passive Eavesdropper)**: Captures public `p`, `g`, `A`, `B` and runs an animated simulated discrete-log search—showing why 64-bit primes are vulnerable while 256-bit and 2048-bit groups resist brute force.
- **Mallory (Active Man-in-the-Middle)**: Intercepts and swaps public keys `A ↔ M` and `B ↔ M`, causing Source and Destination shared secrets to diverge and **AES-256-GCM verification to fail**, illustrating why authenticated key exchange (certificates/signatures) is essential.

### 3. Sandbox Mode
- Preserves the original free-play simulator: configure custom plaintext, DH prime group (`64` / `256` / `2048`-bit), packet size, shortest-path vs. multi-path routing, link loss probability (`0–40%`), and ARQ on/off.

### 4. Animations, Audio & Accessibility
- **Step-by-Step Key Exchange**: Public keys `A` and `B` travel across the wire and both sides highlight when shared secrets match (or warn on mismatch).
- **Topology Packet Flow**: Sprites move hop by hop across the SVG topology; dropped packets burst at the failing link, ARQ retries bounce back and resend, and downed routers visually go offline.
- **WebAudio SFX & Motion**: Subtle synthesized WebAudio sound effects (`static/audio.js`) with a mute toggle, keyboard-accessible controls/modals, and `prefers-reduced-motion` support.
- **Editorial Theme**: Preserves the 5-color palette (`#1f1f1f`, `#b6ab9c`, `#ece6de`, `#fdfefe`, `#b9c5cf`), serif + sans typography, and Verlet physics **Silk Hero** (`static/silk.js`).

## Project Structure

```text
Diffie-Hellman-Simulator/
├── app.py               # FastAPI server, /api/simulate, /api/levels, /api/health
├── crypto.py            # Diffie-Hellman exchange (with optional MITM swap), SHA-256 KDF, AES-256-GCM
├── network.py           # 6-node topology, Dijkstra/multi-path routing, link overrides, node-down & seeded RNG
├── levels.json          # Mission and Attacker Mode level definitions
├── test_simulator.py    # Assert-based verification checks for crypto, network, levels, and API
├── requirements.txt     # Python dependencies
└── static/
    ├── index.html       # Page layout, mode switcher, HUD, and modals
    ├── style.css        # Editorial styling, transitions, and reduced-motion rules
    ├── silk.js          # Verlet cloth simulation for the Silk hero
    ├── audio.js         # Synthesized WebAudio SFX with mute toggle
    ├── app.js           # Sandbox, Mission Mode, HUD, and handshake/packet animations
    └── attacker.js      # Eve & Mallory interactive Attacker Mode scenarios
```

## Setup & Running (Windows PowerShell)

1. **Activate the virtual environment**:
   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```
   *(If creating `.venv` from scratch: `python -m venv .venv`, activate it, then run `pip install -r requirements.txt`.)*

2. **Start the simulator server**:
   ```powershell
   python app.py
   ```
   Then open **http://127.0.0.1:8000** in your browser.

3. **Run verification checks**:
   ```powershell
   python test_simulator.py
   ```
