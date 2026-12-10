"""Diffie-Hellman key exchange, SHA-256 key derivation, and AES-GCM encryption."""

from dataclasses import dataclass
import hashlib
import os
import random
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
    mitm_intercepted: bool = False
    mallory_public_hex: str | None = None
    mallory_source_shared_hex: str | None = None
    mallory_dest_shared_hex: str | None = None
    dest_aes_key_hex: str | None = None


def _int_to_hex(value: int) -> str:
    return hex(value)[2:].upper()


def _rand_exponent(upper_bound: int, rng: random.Random | None) -> int:
    if rng is None:
        return secrets.randbelow(upper_bound) + 2
    return rng.randrange(upper_bound) + 2


def derive_aes_key(shared_secret: int, p: int) -> bytes:
    """Derive a 256-bit AES key from a DH shared secret via SHA-256."""
    byte_len = (p.bit_length() + 7) // 8
    return hashlib.sha256(shared_secret.to_bytes(byte_len, "big")).digest()


def run_diffie_hellman(
    group_id: str = "256",
    seed: int | None = None,
    mitm_intercept: bool = False,
) -> tuple[KeyExchangeResult, bytes]:
    """Perform a Diffie-Hellman exchange (with optional MITM swap) and derive a 256-bit AES key."""
    if group_id not in DH_GROUPS:
        raise ValueError(f"Unsupported DH group: {group_id}")

    rng = random.Random(seed) if seed is not None else None
    label, p, g = DH_GROUPS[group_id]
    # Keep private exponents inside [2, p - 2] using full prime bit width.
    upper_bound = p - 3
    a = _rand_exponent(upper_bound, rng)
    b = _rand_exponent(upper_bound, rng)

    public_a = pow(g, a, p)
    public_b = pow(g, b, p)

    mallory_pub_hex: str | None = None
    mallory_src_hex: str | None = None
    mallory_dst_hex: str | None = None

    if mitm_intercept:
        m = _rand_exponent(upper_bound, rng)
        public_m = pow(g, m, p)
        if public_m == public_a or public_m == public_b:
            m = (m + 1) % upper_bound + 2
            public_m = pow(g, m, p)
        # Mallory substitutes her own public key on both sides of the wire.
        shared_source = pow(public_m, a, p)
        shared_dest = pow(public_m, b, p)
        mallory_src_shared = pow(public_a, m, p)
        mallory_dst_shared = pow(public_b, m, p)
        mallory_pub_hex = _int_to_hex(public_m)
        mallory_src_hex = _int_to_hex(mallory_src_shared)
        mallory_dst_hex = _int_to_hex(mallory_dst_shared)
    else:
        shared_source = pow(public_b, a, p)
        shared_dest = pow(public_a, b, p)

    aes_key_source = derive_aes_key(shared_source, p)
    aes_key_dest = derive_aes_key(shared_dest, p)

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
        aes_key_hex=aes_key_source.hex().upper(),
        mitm_intercepted=mitm_intercept,
        mallory_public_hex=mallory_pub_hex,
        mallory_source_shared_hex=mallory_src_hex,
        mallory_dest_shared_hex=mallory_dst_hex,
        dest_aes_key_hex=aes_key_dest.hex().upper(),
    )
    return result, aes_key_source


def encrypt_message(
    plaintext: str, aes_key: bytes, seed: int | None = None
) -> tuple[bytes, bytes]:
    """Encrypt UTF-8 plaintext with AES-256-GCM. Returns (nonce, ciphertext_with_tag)."""
    nonce = random.Random(seed).randbytes(12) if seed is not None else os.urandom(12)
    ciphertext = AESGCM(aes_key).encrypt(nonce, plaintext.encode("utf-8"), None)
    return nonce, ciphertext


def decrypt_message(nonce: bytes, ciphertext: bytes, aes_key: bytes) -> tuple[bool, str]:
    """Attempt AES-256-GCM decryption. Returns (verified, plaintext_or_error)."""
    try:
        raw = AESGCM(aes_key).decrypt(nonce, ciphertext, None)
        return True, raw.decode("utf-8")
    except Exception:
        return False, "Authentication failed: incomplete or corrupted encrypted payload."
