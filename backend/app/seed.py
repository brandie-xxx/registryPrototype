"""Start-up data.

On first run the database is created and seeded with the same register,
dispatches and audit entries that the prototype screens used to hard-code.
Seeding is idempotent, so restarts never duplicate rows.
"""

from __future__ import annotations

from .db import connection, now_iso
from .security import hash_password

# Shared prototype password for every seeded account.
PROTOTYPE_PASSWORD = "demo123"
TWO_FACTOR_PIN = "1234"

USERS = [
    (
        "u-registry-01",
        "t.moyo@mict.gov.zw",
        "T. F. Moyo",
        "Registry Administrator",
        "registry",
        "Registry & Records Management",
        "TF",
        1,
    ),
    (
        "u-desk-01",
        "e.kanyemba@mict.gov.zw",
        "E. Kanyemba",
        "IT Director",
        "department",
        # Directory name; kept in step with the seed's dispatch addresses and
        # with DEPARTMENT_OFFICE in the React app.
        "Central Computing Services (Director)",
        "EK",
        1,
    ),
    (
        "u-audit-01",
        "r.nyandoro@mict.gov.zw",
        "R. Nyandoro",
        "Internal Audit Officer",
        "audit",
        "Finance & Administration",
        "RN",
        0,
    ),
]

RECORDS = [
    ("ICT-REG-2026-8901", "National Broadband Expansion Tender", "Procurement", "Internal", "Available", "Registry Vault B · Shelf 4", "T. F. Moyo", 148, "2026-04-11T09:00:00+02:00", "2026-12-02T08:15:00+02:00"),
    ("ICT-REG-2026-8902", "Q3 Telecom Licensing Audit", "Audit", "Restricted", "On loan", "Out of registry", "T. F. Moyo", 96, "2026-07-08T10:20:00+02:00", "2026-11-24T14:30:00+02:00"),
    ("ICT-REG-2026-8903", "Cybersecurity Policy Framework v2", "Policy", "Confidential", "Overdue", "Out of registry", "T. F. Moyo", 64, "2026-05-19T11:40:00+02:00", "2026-11-02T09:00:00+02:00"),
    ("ICT-REG-2026-8899", "Rural Connectivity Sites — Inspection Report", "Technical", "Internal", "On loan", "Out of registry", "T. F. Moyo", 52, "2026-09-30T08:30:00+02:00", "2026-11-28T16:10:00+02:00"),
    ("ICT-REG-2026-8904", "Data Centre Maintenance Log — 2025", "Technical", "Internal", "Available", "Registry Vault A · Shelf 1", "K. Mutasa", 212, "2025-01-15T09:00:00+02:00", "2026-11-30T16:45:00+02:00"),
    ("ICT-REG-2026-8905", "SADC Satellite Communications Workshop — Records", "Correspondence", "Open", "Available", "Registry Vault A · Shelf 2", "K. Mutasa", 38, "2025-02-14T13:00:00+02:00", "2026-11-26T10:05:00+02:00"),
]

# (id, record_id, holder_name, holder_entity, holder_contact, due_at, issued_at, reference)
OPEN_CUSTODY = [
    ("c-8902", "ICT-REG-2026-8902", "Dr. A. Ndlovu", "Ministry of Health and Child Care", "andlovu@health.gov.zw", "2026-12-12", "2026-11-24T14:30:00+02:00", "TX-241189"),
    ("c-8903", "ICT-REG-2026-8903", "Dir. S. Chigumba", "Ministry of Finance, Economic Development & Investment Promotion", "schigumba@finance.gov.zw", "2026-11-19", "2026-11-02T09:00:00+02:00", "TX-118203"),
    ("c-8899", "ICT-REG-2026-8899", "P. Chademana", "ICT Infrastructure Development & Management", "p.chademana@mict.gov.zw", "2026-12-10", "2026-11-28T16:10:00+02:00", "TX-339041"),
]

DISPATCHES = [
    ("MICT-EDMS-104882", None, "Cybersecurity Risk Assessment — Q4 2026", "Technical", "Confidential", "Urgent", "The quarterly risk assessment is ready for departmental review. Please append the Computing Services response to the risk register before the close of business on Friday.", "Central Computing Services (Director)", "Central Registry", None, "Unread", "2026-12-08T09:41:00+02:00", "2026-12-12", None, None),
    ("MICT-EDMS-883921", "ICT-REG-2026-8902", "Q3 Departmental Hardware Audit Requirements", "Administrative", "Internal", "Standard", "Asset registers for the third quarter have been consolidated. Confirm the serial numbers held at the data centre and return the signed schedule to the registry.", "Central Computing Services (Director)", "Central Registry", None, "Read", "2026-12-06T12:15:00+02:00", "2026-12-12", "2026-12-06T13:02:00+02:00", "E. Kanyemba"),
    ("MICT-EDMS-772104", None, "Draft Data Protection Training Calendar", "Policy", "Internal", "Standard", "The draft training calendar for the 2027 session is attached. Departments are invited to nominate two facilitators by 20 December 2026.", "Central Computing Services (Director)", "ICT Security Unit", None, "Read", "2026-12-05T15:20:00+02:00", "2026-12-20", "2026-12-05T16:48:00+02:00", "E. Kanyemba"),
]

DOCUMENTS = [
    ("DOC-8821", "Ministry Administration", "Internal Circulars", "Leave Policy — Revised 2026", "PDF", 1258291, "Human Resources", "2026-10-01T09:00:00+02:00"),
    ("DOC-8810", "Ministry Administration", "Internal Circulars", "Staff Directory — Q4 2026", "XLSX", 460800, "Human Resources", "2026-09-28T11:30:00+02:00"),
    ("DOC-7732", "Ministry Administration", "HR Records", "Performance Review Guidelines", "PDF", 2202009, "Human Resources", "2026-09-15T14:00:00+02:00"),
    ("DOC-9943", "Finance & Procurement", "2026 Budgets", "Q1 Approved ICT Budget", "PDF", 3565158, "Finance & Administration", "2026-08-10T10:00:00+02:00"),
    ("DOC-9944", "Finance & Procurement", "2026 Budgets", "Hardware Allocation Schedule", "XLSX", 1153433, "Finance & Administration", "2026-08-12T10:00:00+02:00"),
    ("DOC-5521", "Technical Projects", "Broadband Expansion", "Fibre Optic Route Maps — Eastern Region", "PDF", 15204352, "ICT Infrastructure", "2026-09-30T15:30:00+02:00"),
]

AUDIT = [
    ("2026-12-08T14:05:22+02:00", "T. F. Moyo", "Registry Administrator", "Signed in", "Registry terminal", "192.168.1.45", "Success"),
    ("2026-12-08T13:42:11+02:00", "Dr. A. Ndlovu", "Ministry of Health", "Opened dispatch", "ICT-REG-2026-8902", "10.0.0.12", "Success"),
    ("2026-12-08T13:30:05+02:00", "T. F. Moyo", "Registry Administrator", "Uploaded document", "ICT-REG-2026-8902", "192.168.1.18", "Success"),
    ("2026-12-08T11:15:00+02:00", "Unrecognised", "—", "Sign-in attempt", "Registry terminal", "45.22.19.102", "Blocked"),
    ("2026-12-08T09:22:41+02:00", "Registry system", "Automation", "Escalated overdue record", "ICT-REG-2026-8903", "internal", "Success"),
    ("2026-12-07T17:04:12+02:00", "R. Nyandoro", "Internal Audit", "Exported chain of custody", "ICT-REG-2026-8898", "192.168.1.62", "Success"),
]


def seed() -> None:
    """Insert prototype data if the database has no users yet."""
    with connection() as conn:
        existing = conn.execute("SELECT COUNT(*) AS n FROM users").fetchone()["n"]
        if existing:
            return

        created = now_iso()
        password = hash_password(PROTOTYPE_PASSWORD)
        conn.executemany(
            """
            INSERT INTO users (id, email, name, title, role, department, initials, online, password_hash, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            [(*user, password, created) for user in USERS],
        )

        conn.executemany(
            """
            INSERT INTO records (id, title, category, classification, status, shelf, handled_by, pages, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            RECORDS,
        )

        conn.executemany(
            """
            INSERT INTO custody (id, record_id, kind, holder_name, holder_entity, holder_contact, due_at, created_at, reference, actor)
            VALUES (?, ?, 'issue', ?, ?, ?, ?, ?, ?, 'T. F. Moyo')
            """,
            OPEN_CUSTODY,
        )

        conn.executemany(
            """
            INSERT INTO dispatches (id, record_id, title, category, classification, priority, summary, to_office, from_office, second_step, state, issued_at, due_at, read_at, read_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            DISPATCHES,
        )

        conn.executemany(
            """
            INSERT INTO repository_documents (id, category, folder, title, kind, size_bytes, owner, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            DOCUMENTS,
        )

        conn.executemany(
            """
            INSERT INTO audit_events (id, at, actor, role, action, target, origin, outcome)
            VALUES (lower(hex(randomblob(8))), ?, ?, ?, ?, ?, ?, ?)
            """,
            AUDIT,
        )
