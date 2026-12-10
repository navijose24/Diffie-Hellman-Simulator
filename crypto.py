"""Diffie-Hellman key exchange, SHA-256 key derivation, and AES-GCM encryption."""

from dataclasses import dataclass
import hashlib
import os
import secrets
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

# Verified safe primes ((p - 1) / 2 is prime) with generator g = 2.
DH_GROUPS: dict[str, tuple[str, int, int]] = {
    "64": (
        "64-bit Educational Safe Prime",
        18446744073709550147,
        2,
    ),
    "256": (
        "256-bit Standard Safe Prime",
        115792089237316195423570985008687907853269984665640564039457584007913129603823,
        2,
    ),
    "2048": (
        "2048-bit RFC 3526 Group 14",
        int(
            "FFFFFFFFFFFFFFFFC90FDAA22168C234C4C6628B80DC1CD1"
            "29024E088A67CC74020BBEA63B139B22514A08798E3404DD"
            "EF9519B3CD3A431B302B0A6DF25F14374FE1356D6D51C245"
            "E485B576625E7EC6F44C42E9A637ED6B0BFF5CB6F406B7ED"
            "EE386BFB5A899FA5AE9F24117C4B1FE649286651ECE45B3D"
            "C2007CB8A163BF0598DA48361C55D39A69163FA8FD24CF5F"
            "83655D23DCA3AD961C62F356208552BB9ED529077096966D"
            "670C354E4ABC9804F1746C08CA18217C32905E462E36CE3B"
            "E39E772C180E86039B2783A2EC07A28FB5C55DF06F4C52C9"
            "DE2BCBF6955817183995497CEA956AE515D2261898FA0510"
            "15728E5A8AACAA68FFFFFFFFFFFFFFFF",
            16,
        ),
        2,
    ),
}


@dataclass(frozen=True)
class KeyExchangeResult:
    group_label: str
    p_hex: str
    g: int
    source_private_hex: str
    source_public_hex: str
    dest_private_hex: str
    dest_public_hex: str
    source_shared_hex: str
    dest_shared_hex: str
    secrets_match: bool
    aes_key_hex: str


def _int_to_hex(value: int) -> str:
    return hex(value)[2:].upper()


def run_diffie_hellman(group_id: str = "256") -> tuple[KeyExchangeResult, bytes]:
    """Perform a full Diffie-Hellman exchange and derive a 256-bit AES key."""
    if group_id not in DH_GROUPS:
        raise ValueError(f"Unsupported DH group: {group_id}")

    label, p, g = DH_GROUPS[group_id]
    # Keep private exponents inside [2, p - 2] using full prime bit width.
    upper_bound = p - 3
    a = secrets.randbelow(upper_bound) + 2
    b = secrets.randbelow(upper_bound) + 2

    public_a = pow(g, a, p)
    public_b = pow(g, b, p)

    shared_source = pow(public_b, a, p)
    shared_dest = pow(public_a, b, p)

    # Convert shared secret to fixed big-endian bytes before SHA-256 KDF.
    byte_len = (p.bit_length() + 7) // 8
    aes_key = hashlib.sha256(shared_source.to_bytes(byte_len, "big")).digest()

    result = KeyExchangeResult(
        group_label=label,
        p_hex=_int_to_hex(p),
        g=g,
        source_private_hex=_int_to_hex(a),
        source_public_hex=_int_to_hex(public_a),
        dest_private_hex=_int_to_hex(b),
        dest_public_hex=_int_to_hex(public_b),
        source_shared_hex=_int_to_hex(shared_source),
        dest_shared_hex=_int_to_hex(shared_dest),
        secrets_match=(shared_source == shared_dest),
        aes_key_hex=aes_key.hex().upper(),
    )
    return result, aes_key


def encrypt_message(plaintext: str, aes_key: bytes) -> tuple[bytes, bytes]:
    """Encrypt UTF-8 plaintext with AES-256-GCM. Returns (nonce, ciphertext_with_tag)."""
    nonce = os.urandom(12)
    ciphertext = AESGCM(aes_key).encrypt(nonce, plaintext.encode("utf-8"), None)
    return nonce, ciphertext


def decrypt_message(nonce: bytes, ciphertext: bytes, aes_key: bytes) -> tuple[bool, str]:
    """Attempt AES-256-GCM decryption. Returns (verified, plaintext_or_error)."""
    try:
        raw = AESGCM(aes_key).decrypt(nonce, ciphertext, None)
        return True, raw.decode("utf-8")
    except Exception:
        return False, "Authentication failed: incomplete or corrupted encrypted payload."
