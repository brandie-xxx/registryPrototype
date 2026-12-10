"""Row mappers shared by several routers."""

from __future__ import annotations

import secrets
from datetime import UTC, datetime
from sqlite3 import Row

from .db import now_iso


def _today() -> str:
    return datetime.now(UTC).date().isoformat()


def record_out(row: Row) -> dict:
    """Shape a records row the way the custody screens expect.

    The holder comes from the record's newest open loan, so returns that were
    recorded in the same second as the issue are still reflected correctly.
    """
    holder = None
    if row["holder_name"] and row["status"] != "Available":
        holder = {
            "name": row["holder_name"],
            "entity": row["holder_entity"] or "",
            "contact": row["holder_contact"] or "",
            "issuedAt": (row["holder_issued_at"] or "")[:10] or None,
            "dueAt": row["holder_due_at"],
        }
    return {
        "id": row["id"],
        "title": row["title"],
        "category": row["category"],
        "classification": row["classification"],
        "status": row["status"],
        "shelf": row["shelf"],
        "handledBy": row["handled_by"],
        "pages": row["pages"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
        "holder": holder,
        "dispatchedToday": (row["updated_at"] or "")[:10] == _today(),
    }


RECORD_SELECT = """
SELECT r.*,
       c.holder_name,
       c.holder_entity,
       c.holder_contact,
       c.due_at  AS holder_due_at,
       c.created_at AS holder_issued_at
FROM records r
LEFT JOIN custody c
       ON c.id = (
            SELECT latest.id
              FROM custody latest
             WHERE latest.record_id = r.id
               AND latest.kind = 'issue'
               AND latest.returned_at IS NULL
             ORDER BY latest.created_at DESC
             LIMIT 1
       )
"""


def fetch_record(conn, record_id: str) -> dict | None:
    row = conn.execute(f"{RECORD_SELECT} WHERE r.id = ?", (record_id,)).fetchone()
    return record_out(row) if row else None


def fetch_records(conn, where: str = "", params: tuple = ()) -> list[dict]:
    clause = f" WHERE {where}" if where else ""
    rows = conn.execute(
        f"{RECORD_SELECT}{clause} ORDER BY r.updated_at DESC, r.id DESC", params
    ).fetchall()
    return [record_out(row) for row in rows]


def dispatch_out(row: Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "category": row["category"],
        "classification": row["classification"],
        "priority": row["priority"],
        "summary": row["summary"],
        "to": row["to_office"],
        "fromOffice": row["from_office"],
        "secondStep": row["second_step"],
        "state": row["state"],
        "issuedAt": row["issued_at"],
        "dueAt": row["due_at"],
        "readAt": row["read_at"],
        "readBy": row["read_by"],
    }


def human_size(size: int) -> str:
    if size >= 1024 * 1024:
        return f"{size / (1024 * 1024):.1f} MB"
    return f"{max(size // 1024, 1)} KB"


def document_out(row: Row) -> dict:
    return {
        "id": row["id"],
        "title": row["title"],
        "date": (row["created_at"] or "")[:10],
        "size": human_size(row["size_bytes"]),
        "type": row["kind"],
        "owner": row["owner"],
        "category": row["category"],
        "folder": row["folder"],
    }


def reference(prefix: str = "TX") -> str:
    return f"{prefix}-{secrets.randbelow(900000) + 100000}"


def stamp() -> str:
    return now_iso()
