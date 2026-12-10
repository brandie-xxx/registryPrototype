"""Departmental mail: intake despatch, the department inbox and read receipts."""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field

from ..db import connection, new_id, now_iso
from ..deps import get_current_user, log_event, require
from ..mappers import dispatch_out, fetch_record
from ..schemas import DespatchResult, DispatchOut, DispatchRequest
from ..seed import TWO_FACTOR_PIN

router = APIRouter(prefix="/api/dispatches", tags=["dispatches"])


class ReplyIn(BaseModel):
    text: str = Field(default="", max_length=4000)


def _due_in(days: int) -> str:
    return (datetime.now(UTC) + timedelta(days=days)).date().isoformat()


def _load(dispatch_id: str, user: dict) -> dict:
    """Fetch a dispatch, enforcing that departments only touch their own mail."""
    with connection() as conn:
        row = conn.execute("SELECT * FROM dispatches WHERE id = ?", (dispatch_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="No such dispatch.")
    if user["role"] == "department" and row["to_office"] != user["department"]:
        raise HTTPException(
            status_code=403, detail="This dispatch is not addressed to your office."
        )
    return row


@router.get("", response_model=list[DispatchOut])
def list_dispatches(
    office: str | None = Query(default=None),
    state: str | None = Query(default=None),
    user: dict = Depends(require("dispatch:read")),
) -> list[dict]:
    clauses, params = [], []
    # Departments only ever see mail addressed to their own office.
    if user["role"] == "department":
        clauses.append("to_office = ?")
        params.append(user["department"])
    elif office:
        clauses.append("lower(to_office) = ?")
        params.append(office.lower())
    if state:
        clauses.append("state = ?")
        params.append(state)

    clause = f" WHERE {' AND '.join(clauses)}" if clauses else ""
    with connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM dispatches{clause} ORDER BY issued_at DESC", params
        ).fetchall()
    return [dispatch_out(row) for row in rows]


@router.post("", response_model=DespatchResult, status_code=201)
def despatch(
    payload: DispatchRequest,
    request: Request,
    user: dict = Depends(require("dispatch:write")),
) -> dict:
    stamp = now_iso()
    with connection() as conn:
        with conn:
            title = payload.title.strip()
            existing = conn.execute(
                "SELECT * FROM records WHERE lower(title) = ? AND status != 'Archived'",
                (title.lower(),),
            ).fetchone()

            if existing:
                record_id = existing["id"]
                conn.execute(
                    "UPDATE records SET handled_by = ?, updated_at = ? WHERE id = ?",
                    (user["name"], stamp, record_id),
                )
            else:
                year = stamp[:4]
                header = conn.execute(
                    "SELECT id FROM records WHERE id LIKE ? ORDER BY id DESC LIMIT 1",
                    (f"MICT-EDMS-{year}-%",),
                ).fetchone()
                sequence = int(header["id"].rsplit("-", 1)[1]) + 1 if header else 1001
                record_id = f"MICT-EDMS-{year}-{sequence:04d}"
                conn.execute(
                    """
                    INSERT INTO records (id, title, category, classification, status, shelf,
                                         handled_by, pages, created_at, updated_at)
                    VALUES (?, ?, ?, ?, 'Available', ?, ?, ?, ?, ?)
                    """,
                    (
                        record_id,
                        title,
                        payload.category,
                        payload.classification,
                        payload.shelf,
                        user["name"],
                        payload.pages or 0,
                        stamp,
                        stamp,
                    ),
                )

            dispatch_id = f"MICT-EDMS-{new_id()[:6].upper()}"
            conn.execute(
                """
                INSERT INTO dispatches (id, record_id, title, category, classification,
                                        priority, summary, to_office, from_office, second_step,
                                        state, issued_at, due_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Dispatched', ?, ?)
                """,
                (
                    dispatch_id,
                    record_id,
                    title,
                    payload.category,
                    payload.classification,
                    payload.priority,
                    payload.summary or payload.notes,
                    payload.first_step,
                    "Central Registry",
                    payload.second_step or None,
                    stamp,
                    _due_in(5 if payload.priority == "Urgent" else 14),
                ),
            )
            row = conn.execute(
                "SELECT * FROM dispatches WHERE id = ?", (dispatch_id,)
            ).fetchone()
            record = fetch_record(conn, record_id)

    log_event(user, "Despatched record", record_id, request)
    return {"dispatch": dispatch_out(row), "record": record}


@router.post("/{dispatch_id}/read", response_model=DispatchOut)
def read_receipt(
    dispatch_id: str,
    request: Request,
    user: dict = Depends(require("dispatch:ack")),
) -> dict:
    _load(dispatch_id, user)
    with connection() as conn:
        with conn:
            row = conn.execute(
                "SELECT * FROM dispatches WHERE id = ?", (dispatch_id,)
            ).fetchone()
            if row["state"] != "Read":
                conn.execute(
                    "UPDATE dispatches SET state = 'Read', read_at = ?, read_by = ? WHERE id = ?",
                    (now_iso(), user["name"], dispatch_id),
                )
                row = conn.execute(
                    "SELECT * FROM dispatches WHERE id = ?", (dispatch_id,)
                ).fetchone()

    log_event(user, "Opened dispatch", dispatch_id, request)
    return dispatch_out(row)


@router.post("/{dispatch_id}/reply", status_code=204)
def reply(
    dispatch_id: str,
    request: Request,
    payload: ReplyIn | None = None,
    user: dict = Depends(require("dispatch:ack")),
) -> None:
    """Store the department's response against the dispatch."""
    _load(dispatch_id, user)
    text = (payload.text if payload else "").strip() or "Acknowledged without further comment."
    with connection() as conn:
        conn.execute(
            "UPDATE dispatches SET reply_text = ? WHERE id = ?", (text[:4000], dispatch_id)
        )
    log_event(user, "Replied to dispatch", dispatch_id, request)


@router.post("/{dispatch_id}/unlock", status_code=204)
def unlock(
    dispatch_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
) -> None:
    """Confidential payloads are decrypted server-side once the PIN clears."""
    _load(dispatch_id, user)
    pin = request.headers.get("x-department-pin", "")
    if pin != TWO_FACTOR_PIN:
        log_event(user, "Pin rejected", dispatch_id, request, outcome="Blocked")
        raise HTTPException(
            status_code=403, detail="That PIN is not recognised for this department."
        )
    log_event(user, "Decrypted dispatch", dispatch_id, request)
