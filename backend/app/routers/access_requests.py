"""Access requests: officers ask the registry for an account.

The request is public (it is how someone who cannot sign in reaches the desk);
reading, approving and declining is restricted to the registry. Approving
issues an account — using the existing seeded password for the prototype, and
the audit trail records the decision either way.
"""

from __future__ import annotations

import re
import secrets
from sqlite3 import Row
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, Field

from ..db import connection, new_id, now_iso
from ..deps import log_event, require
from ..schemas import AccessRequestIn, AccessRequestOut, AccountInvitation
from ..security import hash_password
from ..seed import PROTOTYPE_PASSWORD

router = APIRouter(prefix="/api/access-requests", tags=["access requests"])

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
StatusFilter = Literal["Pending", "Approved", "Declined", "all"]


class DecisionIn(BaseModel):
    note: str = Field(default="", max_length=500)


def _out(row: Row) -> dict:
    return {
        "id": row["id"],
        "reference": row["reference"],
        "name": row["name"],
        "email": row["email"],
        "department": row["department"],
        "staffNumber": row["staff_number"],
        "reason": row["reason"],
        "status": row["status"],
        "createdAt": row["created_at"],
        "decidedAt": row["decided_at"],
        "decidedBy": row["decided_by"],
        "note": row["note"],
        "userId": row["user_id"],
    }


def _initials(name: str) -> str:
    parts = [
        part
        for part in re.split(r"\s+", re.sub(r"^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*", "", name))
        if len(part.replace(".", "")) > 1
    ][:2]
    return "".join(part[0] for part in parts).upper() or name[:2].upper()


def _reference() -> str:
    return f"REQ-{secrets.randbelow(900000) + 100000}"


@router.post("", response_model=AccessRequestOut, status_code=status.HTTP_201_CREATED)
def submit(payload: AccessRequestIn, request: Request) -> dict:
    """Anyone may ask for access; the request is queued for the registry."""
    email = payload.email.strip().lower()
    if not EMAIL_PATTERN.match(email):
        raise HTTPException(status_code=422, detail="Enter a valid official email address.")

    name = " ".join(payload.name.split())
    staff_number = payload.staff_number.strip()
    department = payload.department.strip()

    with connection() as conn:
        with conn:
            # One open request per address; a duplicate is friendly, not an error.
            open_request = conn.execute(
                "SELECT * FROM access_requests WHERE email = ? AND status = 'Pending'",
                (email,),
            ).fetchone()
            if open_request:
                return _out(open_request)

            existing_user = conn.execute(
                "SELECT id FROM users WHERE lower(email) = ?", (email,)
            ).fetchone()
            if existing_user:
                raise HTTPException(
                    status_code=409,
                    detail="An account already exists for this address. Sign in, or ask the registry to reset it.",
                )

            request_id = new_id()
            reference = _reference()
            conn.execute(
                """
                INSERT INTO access_requests
                    (id, reference, name, email, department, staff_number, reason, status, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
                """,
                (
                    request_id,
                    reference,
                    name,
                    email,
                    department,
                    staff_number,
                    payload.reason.strip(),
                    now_iso(),
                ),
            )
            row = conn.execute(
                "SELECT * FROM access_requests WHERE id = ?", (request_id,)
            ).fetchone()

    log_event(
        None,
        "Requested access",
        reference,
        request,
        actor=name,
        role=f"Access request · {department}",
    )
    return _out(row)


@router.get("", response_model=list[AccessRequestOut])
def list_requests(
    status_filter: StatusFilter = Query(default="Pending", alias="status"),
    user: dict = Depends(require("records:write")),
) -> list[dict]:
    clauses, params = [], []
    if status_filter != "all":
        clauses.append("status = ?")
        params.append(status_filter)
    clause = f" WHERE {' AND '.join(clauses)}" if clauses else ""
    with connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM access_requests{clause} ORDER BY created_at DESC", params
        ).fetchall()
    return [_out(row) for row in rows]


@router.post("/{request_id}/approve", response_model=AccountInvitation)
def approve(
    request_id: str,
    request: Request,
    payload: DecisionIn | None = None,
    user: dict = Depends(require("records:write")),
) -> dict:
    note = (payload.note if payload else "").strip()
    stamp = now_iso()
    with connection() as conn:
        with conn:
            row = conn.execute(
                "SELECT * FROM access_requests WHERE id = ?", (request_id,)
            ).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="No such request.")
            if row["status"] != "Pending":
                raise HTTPException(
                    status_code=409, detail=f"This request was already {row['status'].lower()}."
                )

            # Issue the account unless one already exists for the address.
            existing = conn.execute(
                "SELECT id FROM users WHERE lower(email) = ?", (row["email"],)
            ).fetchone()
            account_created = False
            user_id = existing["id"] if existing else new_id()
            if not existing:
                conn.execute(
                    """
                    INSERT INTO users (id, email, name, title, role, department,
                                       initials, online, password_hash, created_at)
                    VALUES (?, ?, ?, ?, 'department', ?, ?, 0, ?, ?)
                    """,
                    (
                        user_id,
                        row["email"],
                        row["name"],
                        f"Officer, {row['department']}",
                        row["department"],
                        _initials(row["name"]),
                        hash_password(PROTOTYPE_PASSWORD),
                        stamp,
                    ),
                )
                account_created = True

            conn.execute(
                """
                UPDATE access_requests
                   SET status = 'Approved', decided_at = ?, decided_by = ?, note = ?, user_id = ?
                 WHERE id = ?
                """,
                (stamp, user["name"], note or None, user_id, request_id),
            )
            updated = conn.execute(
                "SELECT * FROM access_requests WHERE id = ?", (request_id,)
            ).fetchone()

    log_event(user, "Approved access", row["reference"], request)
    return {
        "request": _out(updated),
        "accountCreated": account_created,
        "signInAs": updated["email"],
    }


@router.post("/{request_id}/decline", response_model=AccessRequestOut)
def decline(
    request_id: str,
    request: Request,
    payload: DecisionIn | None = None,
    user: dict = Depends(require("records:write")),
) -> dict:
    note = (payload.note if payload else "").strip()
    with connection() as conn:
        with conn:
            row = conn.execute(
                "SELECT * FROM access_requests WHERE id = ?", (request_id,)
            ).fetchone()
            if not row:
                raise HTTPException(status_code=404, detail="No such request.")
            if row["status"] != "Pending":
                raise HTTPException(
                    status_code=409, detail=f"This request was already {row['status'].lower()}."
                )
            conn.execute(
                """
                UPDATE access_requests
                   SET status = 'Declined', decided_at = ?, decided_by = ?, note = ?
                 WHERE id = ?
                """,
                (now_iso(), user["name"], note or None, request_id),
            )
            updated = conn.execute(
                "SELECT * FROM access_requests WHERE id = ?", (request_id,)
            ).fetchone()

    log_event(user, "Declined access", row["reference"], request)
    return _out(updated)


class PendingCount(BaseModel):
    pending: int


@router.get("/count", response_model=PendingCount)
def count_pending(user: dict = Depends(require("records:write"))) -> dict:
    with connection() as conn:
        pending = conn.execute(
            "SELECT COUNT(*) AS n FROM access_requests WHERE status = 'Pending'"
        ).fetchone()["n"]
    return {"pending": pending}
