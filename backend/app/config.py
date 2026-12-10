"""MICT EDMS backend — configuration.

Settings come from the environment so the same code runs on a laptop (SQLite
file + in-memory auth) and on a host (token secret + persistent data volume).
"""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="EDMS_", env_file=".env", extra="ignore")

    # Where the SQLite database and uploaded files live.
    data_dir: Path = BACKEND_DIR / "var"

    # Signing key for session tokens. Set EDMS_SECRET_KEY in production; a
    # random key is generated per process for local development only, which
    # simply means tokens do not survive a restart.
    secret_key: str = ""
    token_ttl_minutes: int = 60 * 8
    otp_ttl_seconds: int = 5 * 60

    # Browser origins allowed to call the API (Vite in dev, the preview URL).
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]
    # Vercel preview deployments: <project>-<hash>-<team>.vercel.app
    cors_origin_regex: str = r"https://[a-z0-9-]+\.vercel\.app"

    # Prototype sign-in: show the one-time code in the API response so people
    # reviewing the preview can sign in. Turn off once an authenticator is wired.
    show_demo_code: bool = True

    # Maximum document upload size, in bytes.
    max_upload_bytes: int = 25 * 1024 * 1024

    @property
    def resolved_secret(self) -> str:
        return self.secret_key or _dev_secret()

    @property
    def db_path(self) -> Path:
        return self.data_dir / "edms.sqlite3"

    @property
    def upload_dir(self) -> Path:
        return self.data_dir / "uploads"


@lru_cache
def _dev_secret() -> str:
    return secrets.token_urlsafe(48)


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    return settings
