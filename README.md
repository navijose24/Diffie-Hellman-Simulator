# Diffie-Hellman Based Secure Communication & Network Traffic Simulator

A Python web-based simulator demonstrating **Diffie-Hellman Key Exchange**, **AES-256-GCM** authenticated encryption, and **probabilistic packet-level network routing**.

## Features

- **Diffie-Hellman Key Exchange (`crypto.py`)**: Generates private/public key pairs for Source and Destination across verified safe-prime groups (`64-bit` educational, `256-bit` standard, and `2048-bit` RFC 3526 Group 14) and verifies shared secret agreement (`S_source == S_dest`).
- **Key Derivation & Encryption (`crypto.py`)**: Derives a 256-bit symmetric key using SHA-256 and encrypts plaintext with `AES-256-GCM` (12-byte random nonce + authentication tag).
- **Network Routing & Traffic Simulation (`network.py`)**:
  - Models a 6-node weighted topology (`Source`, `R1`, `R2`, `R3`, `R4`, `Destination`).
  - Supports **Shortest Path (Dijkstra)** and **Balanced Multi-Path** routing.
  - Simulates packet splitting, hop-by-hop probabilistic packet loss, link latency jitter, and optional **Auto-Retransmit (ARQ)**.
  - Evaluates Packet Delivery Ratio (PDR), loss rate, retransmission count, average latency, and demonstrates how packet loss breaks AES-GCM integrity verification when retransmission is disabled.
- **Interactive UI (`static/`)**: Includes a Verlet physics **Silk Hero** canvas that drapes like cloth and responds to cursor movement, plus an uncluttered workspace for keys, animated packet topology, performance metrics, and packet logs.

## Project Structure

```text
Diffie-Hellman-Simulator/
├── app.py               # FastAPI server and /api/simulate endpoint
├── crypto.py            # Diffie-Hellman exchange, SHA-256 KDF, AES-256-GCM
├── network.py           # 6-node topology, Dijkstra routing, packet loss simulation
├── test_simulator.py    # Assert-based verification checks
├── requirements.txt     # Python dependencies
└── static/
    ├── index.html       # Main page layout
    ├── style.css        # 5-color editorial styling (#1f1f1f, #b6ab9c, #ece6de, #fdfefe, #b9c5cf)
    ├── silk.js          # Verlet cloth simulation for the Silk hero
    └── app.js           # Frontend simulation controller & SVG packet animation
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
