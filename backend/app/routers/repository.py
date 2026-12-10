"""The document repository: file plan, listing and uploads."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Form, HTTPException, Request, UploadFile, status

from ..config import get_settings
from ..db import connection, new_id, now_iso
from ..deps import log_event, require
from ..mappers import document_out
from ..schemas import DocumentCreate, DocumentOut, FolderCreate

router = APIRouter(prefix="/api/repository", tags=["repository"])

# The file plan: category -> folders. New categories/folders are stored in the
# document table, so this only lists the seeded structure.
FILE_PLAN = {
    "Ministry Administration": ["Internal Circulars", "HR Records"],
    "Finance & Procurement": ["2026 Budgets", "Tender Documents"],
    "Technical Projects": ["Broadband Expansion", "Cybersecurity"],
}


@router.get("/plan")
def file_plan(user: dict = Depends(require("repository:read"))) -> dict:
    with connection() as conn:
        rows = conn.execute(
            "SELECT category, folder, COUNT(*) AS n FROM repository_documents GROUP BY category, folder"
        ).fetchall()
    counts = {(row["category"], row["folder"]): row["n"] for row in rows}
    tree: dict[str, dict[str, int]] = {category: {} for category in FILE_PLAN}
    for category, folders in FILE_PLAN.items():
        for folder in folders:
            tree[category][folder] = counts.get((category, folder), 0)
    # Folders created at runtime that aren't in the seed plan.
    for (category, folder), n in counts.items():
        tree.setdefault(category, {}).setdefault(folder, n)
    return {"tree": tree}


@router.get("/documents", response_model=list[DocumentOut])
def list_documents(
    category: str,
    folder: str,
    user: dict = Depends(require("repository:read")),
) -> list[dict]:
    with connection() as conn:
        rows = conn.execute(
            """
            SELECT * FROM repository_documents
             WHERE category = ? AND folder = ?
             ORDER BY created_at DESC
            """,
            (category, folder),
        ).fetchall()
    return [document_out(row) for row in rows]


@router.post("/folders", status_code=201)
def create_folder(
    payload: FolderCreate,
    request: Request,
    user: dict = Depends(require("repository:write")),
) -> dict:
    log_event(user, "Created folder", f"{payload.category} / {payload.folder}", request)
    return {"category": payload.category, "folder": payload.folder, "count": 0}


@router.post("/documents", response_model=DocumentOut, status_code=201)
def create_document(
    request: Request,
    category: Annotated[str, Form(min_length=2)],
    folder: Annotated[str, Form(min_length=2)],
    title: Annotated[str, Form(min_length=2, max_length=200)],
    kind: Annotated[str, Form()] = "PDF",
    file: UploadFile | None = None,
    user: dict = Depends(require("repository:write")),
) -> dict:
    """Catalogue a document. A digital copy is optional: seeded entries and
    physical-only files are catalogued without a file."""
    if kind not in {"PDF", "XLSX", "DOCX"}:
        raise HTTPException(status_code=422, detail="Unsupported document type.")

    settings = get_settings()
    stored_name = None
    size = 0

    if file is not None:
        data = file.file.read(settings.max_upload_bytes + 1)
        if len(data) > settings.max_upload_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="The file is larger than the 25 MB limit.",
            )
        extension = (file.filename or "upload").rsplit(".", 1)[-1][:8].lower()
        stored_name = f"{new_id()}.{extension}"
        (settings.upload_dir / stored_name).write_bytes(data)
        size = len(data)

    payload = DocumentCreate(category=category, folder=folder, title=title, kind=kind)

    doc_id = f"DOC-{new_id()[:6].upper()}"
    with connection() as conn:
        with conn:
            conn.execute(
                """
                INSERT INTO repository_documents (id, category, folder, title, kind, size_bytes, owner, stored_name, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    doc_id,
                    payload.category,
                    payload.folder,
                    payload.title.strip(),
                    payload.kind,
                    size,
                    user["department"],
                    stored_name,
                    now_iso(),
                ),
            )
            row = conn.execute(
                "SELECT * FROM repository_documents WHERE id = ?", (doc_id,)
            ).fetchone()
    log_event(user, "Uploaded document", doc_id, request)
    return document_out(row)


@router.get("/documents/{doc_id}/download")
def download(doc_id: str, user: dict = Depends(require("repository:read"))):
    from fastapi.responses import FileResponse

    settings = get_settings()
    with connection() as conn:
        row = conn.execute(
            "SELECT * FROM repository_documents WHERE id = ?", (doc_id,)
        ).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="No such document.")
    if not row["stored_name"] or not (settings.upload_dir / row["stored_name"]).exists():
        raise HTTPException(
            status_code=404,
            detail="This document was catalogued from the physical file; no digital copy is held.",
        )
    return FileResponse(settings.upload_dir / row["stored_name"], filename=row["title"])
