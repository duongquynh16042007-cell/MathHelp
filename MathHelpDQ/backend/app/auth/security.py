"""Cryptographic password hashing (Argon2id) and opaque session/CSRF token helpers."""

from __future__ import annotations

import hashlib
import hmac
import secrets

from pwdlib import PasswordHash
from pwdlib.hashers.argon2 import Argon2Hasher

# Standard maintained Argon2id password hasher — never hand-roll password hashing
_password_hasher = PasswordHash((Argon2Hasher(),))


def hash_password(plain_password: str) -> str:
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, stored_hash: str) -> tuple[bool, str | None]:
    """Return (is_valid, updated_hash_if_rehash_needed)."""
    if not stored_hash or not plain_password:
        return False, None
    try:
        valid, updated_hash = _password_hasher.verify_and_update(plain_password, stored_hash)
        return bool(valid), updated_hash
    except Exception:  # noqa: BLE001
        return False, None


def generate_opaque_token(nbytes: int = 32) -> str:
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def constant_time_equals(a: str | None, b: str | None) -> bool:
    if not a or not b:
        return False
    return hmac.compare_digest(a.encode("utf-8"), b.encode("utf-8"))
