"""Database access.

SQLite keeps the prototype zero-setup. Every query goes through this module so
the file can be swapped for PostgreSQL later without touching the routes.
"""

from __future__ import annotations

import sqlite3
import uuid
from collections.abc import Iterator
from contextlib import contextmanager
from datetime import UTC, datetime

from .config import get_settings

SCHEMA = """
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    id            TEXT PRIMARY KEY,
    email         TEXT NOT NULL UNIQUE,
    name          TEXT NOT NULL,
    title         TEXT NOT NULL,
    role          TEXT NOT NULL CHECK (role IN ('registry', 'department', 'audit')),
    department    TEXT NOT NULL,
    initials      TEXT NOT NULL,
    online        INTEGER NOT NULL DEFAULT 0,
    password_hash TEXT NOT NULL,
    created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS challenges (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL REFERENCES users(id),
    code_hash   TEXT NOT NULL,
    expires_at  TEXT NOT NULL,
    used        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS records (
    id             TEXT PRIMARY KEY,
    title          TEXT NOT NULL,
    category       TEXT NOT NULL,
    classification TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'Available',
    shelf          TEXT NOT NULL DEFAULT '',
    handled_by     TEXT NOT NULL DEFAULT '',
    pages          INTEGER NOT NULL DEFAULT 0,
    created_at     TEXT NOT NULL,
    updated_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS custody (
    id           TEXT PRIMARY KEY,
    record_id    TEXT NOT NULL REFERENCES records(id),
    kind         TEXT NOT NULL CHECK (kind IN ('issue', 'return', 'register')),
    holder_name  TEXT,
    holder_entity TEXT,
    holder_contact TEXT,
    due_at       TEXT,
    returned_at  TEXT,
    condition    TEXT,
    shelf        TEXT,
    notes        TEXT,
    actor        TEXT NOT NULL,
    reference    TEXT NOT NULL,
    created_at   TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS dispatches (
    id             TEXT PRIMARY KEY,
    record_id      TEXT REFERENCES records(id),
    title          TEXT NOT NULL,
    category       TEXT NOT NULL,
    classification TEXT NOT NULL,
    priority       TEXT NOT NULL DEFAULT 'Standard',
    summary        TEXT NOT NULL DEFAULT '',
    to_office      TEXT NOT NULL,
    from_office    TEXT NOT NULL,
    second_step    TEXT,
    state          TEXT NOT NULL DEFAULT 'Dispatched',
    issued_at      TEXT NOT NULL,
    due_at         TEXT,
    read_at        TEXT,
    read_by        TEXT
);

CREATE TABLE IF NOT EXISTS repository_documents (
    id          TEXT PRIMARY KEY,
    category    TEXT NOT NULL,
    folder      TEXT NOT NULL,
    title       TEXT NOT NULL,
    kind        TEXT NOT NULL DEFAULT 'PDF',
    size_bytes  INTEGER NOT NULL DEFAULT 0,
    owner       TEXT NOT NULL,
    stored_name TEXT,
    created_at  TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
    id         TEXT PRIMARY KEY,
    at         TEXT NOT NULL,
    actor      TEXT NOT NULL,
    role       TEXT NOT NULL,
    action     TEXT NOT NULL,
    target     TEXT NOT NULL,
    origin     TEXT NOT NULL,
    outcome    TEXT NOT NULL DEFAULT 'Success'
);

CREATE INDEX IF NOT EXISTS idx_audit_at ON audit_events (at DESC);
CREATE INDEX IF NOT EXISTS idx_dispatch_state ON dispatches (state);
CREATE INDEX IF NOT EXISTS idx_custody_record ON custody (record_id);

-- Access requests: officers ask the registry for an account; the registry
-- approves, which issues the account and records it here.
CREATE TABLE IF NOT EXISTS access_requests (
    id           TEXT PRIMARY KEY,
    reference    TEXT NOT NULL UNIQUE,
    name         TEXT NOT NULL,
    email        TEXT NOT NULL,
    department   TEXT NOT NULL,
    staff_number TEXT NOT NULL,
    reason       TEXT NOT NULL DEFAULT '',
    status       TEXT NOT NULL DEFAULT 'Pending'
                 CHECK (status IN ('Pending', 'Approved', 'Declined')),
    created_at   TEXT NOT NULL,
    decided_at   TEXT,
    decided_by   TEXT,
    note         TEXT,
    user_id      TEXT
);

CREATE INDEX IF NOT EXISTS idx_access_status ON access_requests (status, created_at DESC);
"""


def now_iso() -> str:
    return datetime.now(UTC).isoformat(timespec="seconds")


def new_id(prefix: str = "") -> str:
    value = uuid.uuid4().hex[:12]
    return f"{prefix}{value}" if prefix else value


def connect() -> sqlite3.Connection:
    settings = get_settings()
    conn = sqlite3.connect(settings.db_path, timeout=10, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


@contextmanager
def connection() -> Iterator[sqlite3.Connection]:
    conn = connect()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


# Columns added after the first release. Applied on start-up so a deployed
# database keeps working without a manual reset.
ADDED_COLUMNS = [
    ("dispatches", "reply_text", "TEXT"),
    ("custody", "sealed", "INTEGER NOT NULL DEFAULT 0"),
    ("access_requests", "user_id", "TEXT"),
]

SCHEMA_VERSION = 2


def _migrate(conn: sqlite3.Connection) -> None:
    for table, column, definition in ADDED_COLUMNS:
        existing = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})")}
        if column not in existing:
            conn.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
    conn.execute(f"PRAGMA user_version = {SCHEMA_VERSION}")


def init_db() -> None:
    with connection() as conn:
        conn.executescript(SCHEMA)
        _migrate(conn)
