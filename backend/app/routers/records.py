"""The record register: search, register, custody transactions, lifecycle."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from ..db import connection, new_id, now_iso
from ..deps import get_current_user, log_event, require
from ..mappers import fetch_record, fetch_records, reference
from ..schemas import (
    IssueRequest,
    RecordOut,
    RegisterRequest,
    ReturnRequest,
    TransactionOut,
)

router = APIRouter(prefix="/api/records", tags=["records"])


@router.get("", response_model=list[RecordOut])
def list_records(
    q: str = Query(default="", max_length=120),
    status_filter: str = Query(default="", alias="status"),
    user: dict = Depends(require("records:read")),
) -> list[dict]:
    clauses, params = [], []
    if q:
        clauses.append("(lower(r.id) LIKE ? OR lower(r.title) LIKE ?)")
        needle = f"%{q.lower()}%"
        params += [needle, needle]
    if status_filter:
        clauses.append("r.status = ?")
        params.append(status_filter)
    with connection() as conn:
        return fetch_records(conn, " AND ".join(clauses), tuple(params))


@router.get("/{record_id}", response_model=RecordOut)
def get_record(record_id: str, user: dict = Depends(require("records:read"))) -> dict:
    with connection() as conn:
        record = fetch_record(conn, record_id)
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No such record.")
    return record


@router.post("", response_model=RecordOut, status_code=201)
def register(
    payload: RegisterRequest,
    request: Request,
    user: dict = Depends(require("records:write")),
) -> dict:
    year = now_iso()[:4]
    with connection() as conn:
        with conn:
            # IDs follow MICT-EDMS-<year>-<n>, continuing the seed series.
            row = conn.execute(
                "SELECT id FROM records WHERE id LIKE ? ORDER BY id DESC LIMIT 1",
                (f"MICT-EDMS-{year}-%",),
            ).fetchone()
            sequence = int(row["id"].rsplit("-", 1)[1]) + 1 if row else 1001
            record_id = f"MICT-EDMS-{year}-{sequence:04d}"
            stamp = now_iso()
            conn.execute(
                """
                INSERT INTO records (id, title, category, classification, status, shelf,
                                     handled_by, pages, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'Available', ?, ?, 0, ?, ?)
                """,
                (
                    record_id,
                    payload.title.strip(),
                    payload.category,
                    payload.classification,
                    payload.shelf,
                    user["name"],
                    stamp,
                    stamp,
                ),
            )
            conn.execute(
                """
                INSERT INTO custody (id, record_id, kind, shelf, actor, reference, created_at)
                VALUES (?, ?, 'register', ?, ?, ?, ?)
                """,
                (new_id(), record_id, payload.shelf, user["name"], reference(), stamp),
            )
            record = fetch_record(conn, record_id)

    log_event(user, "Registered record", record_id, request)
    return record


@router.post("/{record_id}/issue", response_model=TransactionOut)
def issue(
    record_id: str,
    payload: IssueRequest,
    request: Request,
    user: dict = Depends(require("custody:write")),
) -> dict:
    with connection() as conn:
        with conn:
            record = fetch_record(conn, record_id)
            if not record:
                raise HTTPException(status_code=404, detail="No such record.")
            if record["holder"]:
                raise HTTPException(status_code=409, detail="This folder is already out on loan.")
            stamp = now_iso()
            ref = reference()
            conn.execute(
                """
                INSERT INTO custody (id, record_id, kind, holder_name, holder_entity,
                                     holder_contact, due_at, notes, shelf, actor, reference, created_at)
                VALUES (?, ?, 'issue', ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    new_id(),
                    record_id,
                    payload.name.strip(),
                    payload.entity.strip(),
                    payload.contact.strip(),
                    payload.due,
                    payload.notes,
                    record["shelf"],
                    user["name"],
                    ref,
                    stamp,
                ),
            )
            conn.execute(
                "UPDATE records SET status = 'On loan', handled_by = ?, updated_at = ? WHERE id = ?",
                (user["name"], stamp, record_id),
            )
            updated = fetch_record(conn, record_id)

    log_event(user, "Issued record", record_id, request)
    return {"reference": ref, "kind": "issue", "at": stamp, "record": updated}


@router.post("/{record_id}/return", response_model=TransactionOut)
def receive(
    record_id: str,
    payload: ReturnRequest,
    request: Request,
    user: dict = Depends(require("custody:write")),
) -> dict:
    with connection() as conn:
        with conn:
            record = fetch_record(conn, record_id)
            if not record:
                raise HTTPException(status_code=404, detail="No such record.")
            open_loan = conn.execute(
                "SELECT * FROM custody WHERE record_id = ? AND returned_at IS NULL",
                (record_id,),
            ).fetchone()
            if not open_loan:
                raise HTTPException(status_code=409, detail="This folder is not out on loan.")

            discrepancy = payload.condition == "Discrepancy"
            shelf = record["shelf"] if discrepancy else payload.shelf
            status_value = "Overdue" if discrepancy else "Available"
            stamp = now_iso()
            ref = reference()
            conn.execute(
                "UPDATE custody SET returned_at = ?, condition = ?, notes = ? WHERE id = ?",
                (stamp, payload.condition, payload.notes, open_loan["id"]),
            )
            conn.execute(
                """
                INSERT INTO custody (id, record_id, kind, condition, notes, shelf, actor, reference, created_at)
                VALUES (?, ?, 'return', ?, ?, ?, ?, ?, ?)
                """,
                (new_id(), record_id, payload.condition, payload.notes, shelf, user["name"], ref, stamp),
            )
            conn.execute(
                "UPDATE records SET status = ?, shelf = ?, handled_by = ?, updated_at = ? WHERE id = ?",
                (status_value, shelf, user["name"], stamp, record_id),
            )
            updated = fetch_record(conn, record_id)

    log_event(user, "Received return", record_id, request)
    return {"reference": ref, "kind": "return", "at": stamp, "record": updated}


@router.get("/{record_id}/custody")
def custody_trail(record_id: str, user: dict = Depends(require("records:read"))) -> list[dict]:
    with connection() as conn:
        rows = conn.execute(
            "SELECT * FROM custody WHERE record_id = ? ORDER BY created_at DESC",
            (record_id,),
        ).fetchall()
    return [
        {
            "kind": row["kind"],
            "reference": row["reference"],
            "at": row["created_at"],
            "holder": row["holder_name"],
            "entity": row["holder_entity"],
            "due": row["due_at"],
            "returned": row["returned_at"],
            "condition": row["condition"],
            "shelf": row["shelf"],
            "actor": row["actor"],
        }
        for row in rows
    ]


@router.post("/{record_id}/hold", response_model=RecordOut)
def hold(
    record_id: str,
    request: Request,
    user: dict = Depends(require("custody:write")),
) -> dict:
    """Close the open loan for a folder that came back with a discrepancy.

    The folder stays at the desk, flagged for audit, until the folios are
    reconciled and it is either shelved or archived.
    """
    with connection() as conn:
        with conn:
            record = fetch_record(conn, record_id)
            if not record:
                raise HTTPException(status_code=404, detail="No such record.")
            if not record["holder"]:
                raise HTTPException(status_code=409, detail="This folder is not out on loan.")
            stamp = now_iso()
            conn.execute(
                """
                UPDATE custody
                   SET returned_at = ?, condition = 'Discrepancy',
                       notes = COALESCE(notes, '') || ' Held at desk for audit.'
                 WHERE record_id = ? AND kind = 'issue' AND returned_at IS NULL
                """,
                (stamp, record_id),
            )
            conn.execute(
                "UPDATE records SET shelf = 'Held at desk · flagged for audit', handled_by = ?, updated_at = ? WHERE id = ?",
                (user["name"], stamp, record_id),
            )
            updated = fetch_record(conn, record_id)
    log_event(user, "Held record for audit", record_id, request)
    return updated


@router.post("/{record_id}/archive", response_model=RecordOut)
def archive(
    record_id: str,
    request: Request,
    user: dict = Depends(require("records:write")),
) -> dict:
    with connection() as conn:
        with conn:
            record = fetch_record(conn, record_id)
            if not record:
                raise HTTPException(status_code=404, detail="No such record.")
            if record["holder"]:
                raise HTTPException(status_code=409, detail="Recall the folder before archiving it.")
            conn.execute(
                "UPDATE records SET status = 'Archived', handled_by = ?, updated_at = ? WHERE id = ?",
                (user["name"], now_iso(), record_id),
            )
            updated = fetch_record(conn, record_id)
    log_event(user, "Archived record", record_id, request)
    return updated


@router.delete("/{record_id}", status_code=204)
def request_removal(
    record_id: str,
    request: Request,
    user: dict = Depends(get_current_user),
) -> None:
    """Deletion is never immediate: the request is logged for the Registrar."""
    log_event(user, "Requested deletion", record_id, request, outcome="Pending approval")
