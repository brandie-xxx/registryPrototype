"""The immutable audit trail and the overview tallies."""

from __future__ import annotations

from datetime import UTC, datetime

from fastapi import APIRouter, Depends, Query, Request

from ..db import connection
from ..deps import log_event, require
from ..mappers import fetch_records
from ..schemas import AuditOut, OverviewOut

router = APIRouter(prefix="/api", tags=["audit"])


@router.get("/audit", response_model=list[AuditOut])
def trail(
    q: str = Query(default="", max_length=120),
    outcome: str = Query(default=""),
    limit: int = Query(default=200, ge=1, le=1000),
    user: dict = Depends(require("audit:read")),
) -> list[dict]:
    clauses, params = [], []
    if q:
        clauses.append("(lower(actor) LIKE ? OR lower(action) LIKE ? OR lower(target) LIKE ?)")
        needle = f"%{q.lower()}%"
        params += [needle, needle, needle]
    if outcome:
        clauses.append("lower(outcome) = ?")
        params.append(outcome.lower())
    clause = f" WHERE {' AND '.join(clauses)}" if clauses else ""
    with connection() as conn:
        rows = conn.execute(
            f"SELECT * FROM audit_events{clause} ORDER BY at DESC LIMIT ?",
            (*params, limit),
        ).fetchall()
    return [
        {
            "at": row["at"],
            "user": row["actor"],
            "role": row["role"],
            "action": row["action"],
            "target": row["target"],
            "ip": row["origin"],
            "outcome": row["outcome"],
        }
        for row in rows
    ]


@router.get("/overview", response_model=OverviewOut)
def overview(user: dict = Depends(require("records:read"))) -> dict:
    today = datetime.now(UTC).date().isoformat()
    with connection() as conn:
        counts = conn.execute(
            """
            SELECT
              (SELECT COUNT(*) FROM records WHERE status != 'Archived') AS total,
              (SELECT COUNT(*) FROM records WHERE status = 'Available') AS available,
              (SELECT COUNT(*) FROM records WHERE status IN ('On loan', 'Overdue')) AS on_loan,
              (SELECT COUNT(*) FROM records WHERE status = 'Overdue') AS overdue,
              (SELECT COUNT(*) FROM dispatches WHERE state = 'Unread') AS unread,
              (SELECT COUNT(*) FROM dispatches WHERE state = 'Dispatched') AS awaiting
            """
        ).fetchone()
        custody = fetch_records(conn, "c.holder_name IS NOT NULL")
        activity_rows = conn.execute(
            "SELECT * FROM audit_events ORDER BY at DESC LIMIT 5"
        ).fetchall()
        issued_today = conn.execute(
            "SELECT COUNT(*) AS n FROM custody WHERE kind = 'issue' AND substr(created_at, 1, 10) = ?",
            (today,),
        ).fetchone()["n"]
        returned_today = conn.execute(
            "SELECT COUNT(*) AS n FROM custody WHERE kind = 'return' AND substr(created_at, 1, 10) = ?",
            (today,),
        ).fetchone()["n"]
        despatched_today = conn.execute(
            "SELECT COUNT(*) AS n FROM dispatches WHERE substr(issued_at, 1, 10) = ?",
            (today,),
        ).fetchone()["n"]
        shelves = conn.execute(
            "SELECT COUNT(DISTINCT shelf) AS n FROM records WHERE status = 'Available'"
        ).fetchone()["n"]

    return {
        "totals": {
            "total": counts["total"],
            "available": counts["available"],
            "onLoan": counts["on_loan"],
            "overdue": counts["overdue"],
            "shelves": shelves,
        },
        "custody": custody,
        "unread": counts["unread"],
        "awaitingReceipt": counts["awaiting"],
        "overdue": counts["overdue"],
        "activity": [
            {
                "actor": row["actor"],
                "action": row["action"],
                "target": row["target"],
                "at": row["at"],
                "outcome": row["outcome"],
            }
            for row in activity_rows
        ],
        "tally": {
            "issued": issued_today,
            "received": returned_today,
            "dispatched": despatched_today,
        },
    }


@router.post("/audit/export", status_code=204)
def note_export(request: Request, user: dict = Depends(require("audit:read"))) -> None:
    log_event(user, "Exported chain of custody", "Audit trail", request)
