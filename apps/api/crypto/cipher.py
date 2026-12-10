from __future__ import annotations

import base64
import hashlib
import json
import os
import secrets
from functools import lru_cache
from pathlib import Path
from typing import Any

from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

from app.config import get_settings

_TOKEN_PREFIX = "enc:v1:"


def _decode_master_key(raw: str) -> bytes:
    cleaned = raw.strip()
    if len(cleaned) == 64:
        try:
            key = bytes.fromhex(cleaned)
            if len(key) == 32:
                return key
        except ValueError:
            pass
    # Support standard or URL-safe base64 (with or without padding).
    padded = cleaned + "=" * (-len(cleaned) % 4)
    try:
        key = base64.urlsafe_b64decode(padded.encode("ascii"))
        if len(key) == 32:
            return key
    except Exception:
        pass
    try:
        key = base64.b64decode(padded.encode("ascii"))
        if len(key) == 32:
            return key
    except Exception as exc:
        raise ValueError(
            "Invalid DREAMPSI_MASTER_KEY / NANIA_MASTER_KEY format; expected 32-byte key."
        ) from exc
    raise ValueError(
        "DREAMPSI_MASTER_KEY / NANIA_MASTER_KEY must decode to exactly 32 bytes (256 bits)."
    )


def load_or_create_master_key(env_key: str, key_path: Path) -> bytes:
    """Loads 256-bit master key from env or file, generating one if absent."""
    if env_key.strip():
        return _decode_master_key(env_key)

    key_path.parent.mkdir(parents=True, exist_ok=True)
    if key_path.exists():
        content = key_path.read_text(encoding="utf-8").strip()
        if content:
            return _decode_master_key(content)

    raw_key = secrets.token_bytes(32)
    encoded = base64.urlsafe_b64encode(raw_key).decode("ascii")
    key_path.write_text(encoded, encoding="utf-8")
    try:
        os.chmod(key_path, 0o600)
    except OSError:
        pass
    return raw_key


class FieldCipher:
    """AES-256-GCM at-rest field cipher with HKDF key separation."""

    def __init__(self, master_key: bytes) -> None:
        if len(master_key) != 32:
            raise ValueError("Master key must be 32 bytes for AES-256-GCM.")
        # Preserve legacy HKDF salt/info bytes so existing encrypted SQLite records remain decryptable.
        hkdf = HKDF(
            algorithm=hashes.SHA256(),
            length=32,
            salt=b"nania-uupdp-salt-v1",
            info=b"nania-field-encryption-v1",
        )
        derived = hkdf.derive(master_key)
        self._aead = AESGCM(derived)

    def encrypt_str(self, plaintext: str | None, aad: str = "") -> str | None:
        if plaintext is None:
            return None
        nonce = secrets.token_bytes(12)
        aad_bytes = aad.encode("utf-8") if aad else b"nania-v1"
        ct = self._aead.encrypt(nonce, plaintext.encode("utf-8"), aad_bytes)
        payload = base64.urlsafe_b64encode(nonce + ct).decode("ascii")
        return f"{_TOKEN_PREFIX}{payload}"

    def decrypt_str(self, token: str | None, aad: str = "") -> str | None:
        if token is None:
            return None
        if not token.startswith(_TOKEN_PREFIX):
            raise ValueError("Unsupported ciphertext format.")
        raw = base64.urlsafe_b64decode(token[len(_TOKEN_PREFIX) :].encode("ascii"))
        if len(raw) < 13:
            raise ValueError("Corrupted ciphertext payload.")
        nonce, ct = raw[:12], raw[12:]
        aad_bytes = aad.encode("utf-8") if aad else b"nania-v1"
        pt = self._aead.decrypt(nonce, ct, aad_bytes)
        return pt.decode("utf-8")

    def encrypt_json(self, value: Any, aad: str = "") -> str:
        serialized = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
        token = self.encrypt_str(serialized, aad=aad)
        assert token is not None
        return token

    def decrypt_json(self, token: str | None, aad: str = "", default: Any = None) -> Any:
        if token is None:
            return default
        raw = self.decrypt_str(token, aad=aad)
        if raw is None:
            return default
        return json.loads(raw)

    @staticmethod
    def hash_identifier(value: str) -> str:
        return hashlib.sha256(value.strip().lower().encode("utf-8")).hexdigest()


@lru_cache(maxsize=1)
def get_cipher() -> FieldCipher:
    settings = get_settings()
    master_key = load_or_create_master_key(settings.dreampsi_master_key, settings.master_key_path)
    return FieldCipher(master_key)


def reset_cipher_cache() -> None:
    get_cipher.cache_clear()
