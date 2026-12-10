"""Shared dependencies: authentication, role gates and audit logging."""

from __future__ import annotations

import sqlite3

from fastapi import Depends, Header, HTTPException, Request, status

from .db import connection, new_id, now_iso
from .security import decode_token

PERMISSIONS = {
    "registry": {
        "records:read",
        "records:write",
        "custody:write",
        "dispatch:write",
        "dispatch:read",
        "repository:read",
        "repository:write",
        "audit:read",
    },
    "department": {"dispatch:read", "dispatch:ack", "repository:read"},
    "audit": {"records:read", "dispatch:read", "repository:read", "audit:read"},
}


def _row_to_user(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "title": row["title"],
        "role": row["role"],
        "department": row["department"],
        "email": row["email"],
        "initials": row["initials"],
        "online": bool(row["online"]),
    }


def get_current_user(authorization: str | None = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sign in to continue.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    claims = decode_token(authorization.split(" ", 1)[1].strip())
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Your session has ended. Sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    with connection() as conn:
        row = conn.execute("SELECT * FROM users WHERE id = ?", (claims["sub"],)).fetchone()
    if not row:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account not found.")
    return _row_to_user(row)


def require(permission: str):
    """Role gate: the caller's role must hold `permission`."""

    def dependency(user: dict = Depends(get_current_user)) -> dict:
        if permission not in PERMISSIONS.get(user["role"], set()):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This action is reserved for the registry desk.",
            )
        return user

    return dependency


def client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def log_event(
    user: dict | None,
    action: str,
    target: str,
    request: Request | None = None,
    outcome: str = "Success",
    actor: str | None = None,
    role: str | None = None,
) -> None:
    """Append to the immutable audit trail."""
    with connection() as conn:
        conn.execute(
            """
            INSERT INTO audit_events (id, at, actor, role, action, target, origin, outcome)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                new_id(),
                now_iso(),
                actor or (user["name"] if user else "Unrecognised"),
                role or (user["title"] if user else "—"),
                action,
                target,
                client_ip(request) if request else "internal",
                outcome,
            ),
        )
