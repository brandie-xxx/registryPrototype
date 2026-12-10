"""Password and token primitives.

No third-party crypto beyond PyJWT: PBKDF2-HMAC-SHA256 is in the standard
library and is appropriate for a prototype's small user table.
"""

from __future__ import annotations

import hashlib
import hmac
import secrets
from datetime import UTC, datetime, timedelta

import jwt

from .config import get_settings

PBKDF2_ITERATIONS = 210_000
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = stored.split("$")
    except ValueError:
        return False
    if algorithm != "pbkdf2_sha256":
        return False
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), bytes.fromhex(salt_hex), int(iterations)
    )
    return hmac.compare_digest(digest.hex(), digest_hex)


def hash_code(code: str) -> str:
    """One-time codes are stored hashed so a database copy cannot be replayed."""
    return hashlib.sha256(code.encode()).hexdigest()


def new_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def issue_token(user_id: str, role: str) -> tuple[str, int]:
    settings = get_settings()
    expires_in = settings.token_ttl_minutes * 60
    issued = datetime.now(UTC)
    payload = {
        "sub": user_id,
        "role": role,
        "iat": issued,
        "exp": issued + timedelta(seconds=expires_in),
        "iss": "mict-edms",
    }
    token = jwt.encode(payload, settings.resolved_secret, algorithm=ALGORITHM)
    return token, expires_in


def decode_token(token: str) -> dict | None:
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.resolved_secret,
            algorithms=[ALGORITHM],
            issuer="mict-edms",
            options={"require": ["sub", "exp"]},
        )
    except jwt.PyJWTError:
        return None
