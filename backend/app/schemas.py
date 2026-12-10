"""Request and response shapes for the API.

The field names match what the React screens render, so the frontend swaps a
prototype data import for an API call without reshaping anything.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Role = Literal["registry", "department", "audit"]


# ---------------------------------------------------------------- auth


class SignInRequest(BaseModel):
    # Kept as a plain string so the API does not need email-validator; the
    # account is looked up by lower-cased address regardless.
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1)


class Challenge(BaseModel):
    challenge_id: str
    email: str
    expires_in: int
    demo_code: str | None = None


class VerifyRequest(BaseModel):
    challenge_id: str
    code: str = Field(min_length=6, max_length=6)


class UserOut(BaseModel):
    id: str
    name: str
    title: str
    role: Role
    department: str
    email: str
    initials: str
    online: bool


class SessionOut(BaseModel):
    token: str
    expires_in: int
    user: UserOut


class AccessRequestIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=254)
    department: str = Field(min_length=2, max_length=160)
    staff_number: str = Field(min_length=1, max_length=40)
    reason: str = Field(default="", max_length=1000)


class AccessRequestOut(BaseModel):
    id: str
    reference: str
    name: str
    email: str
    department: str
    staffNumber: str
    reason: str
    status: Literal["Pending", "Approved", "Declined"]
    createdAt: str
    decidedAt: str | None = None
    decidedBy: str | None = None
    note: str | None = None
    userId: str | None = None


class AccountInvitation(BaseModel):
    """Returned once when the registry approves a request."""

    request: AccessRequestOut
    accountCreated: bool
    signInAs: str


# ---------------------------------------------------------------- custody


class Holder(BaseModel):
    name: str = ""
    entity: str = ""
    contact: str = ""
    issuedAt: str | None = None
    dueAt: str | None = None


class RecordOut(BaseModel):
    id: str
    title: str
    category: str
    classification: str
    status: str
    shelf: str
    handledBy: str
    pages: int
    createdAt: str
    updatedAt: str
    holder: Holder | None = None
    dispatchedToday: bool = False


class IssueRequest(BaseModel):
    entity: str = Field(min_length=2)
    name: str = Field(min_length=2)
    contact: str = ""
    due: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    sealed: bool = True
    notes: str = ""


class ReturnRequest(BaseModel):
    condition: Literal["Verified intact", "Minor wear", "Discrepancy"]
    shelf: str = Field(min_length=3)
    notes: str = ""


class TransactionOut(BaseModel):
    reference: str
    kind: Literal["issue", "return", "register"]
    at: str
    record: RecordOut


# ---------------------------------------------------------------- register


class RegisterRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    category: str = "Policy"
    classification: Literal["Open", "Internal", "Restricted", "Confidential"] = "Internal"
    shelf: str = "Registry Vault A · Shelf 1"


# ---------------------------------------------------------------- intake


class DispatchRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    category: str = "Administrative"
    classification: Literal["Open", "Internal", "Restricted", "Confidential"] = "Internal"
    priority: Literal["Standard", "Urgent"] = "Standard"
    summary: str = ""
    pages: int | None = None
    shelf: str = "Registry Vault A · Shelf 1"
    first_step: str = Field(min_length=2)
    second_step: str | None = None
    notes: str = ""


class RecordRef(BaseModel):
    id: str
    title: str


class DispatchOut(BaseModel):
    id: str
    title: str
    category: str
    classification: str
    priority: str
    summary: str
    to: str
    fromOffice: str
    secondStep: str | None = None
    state: str
    issuedAt: str
    dueAt: str | None = None
    readAt: str | None = None
    readBy: str | None = None


class DespatchResult(BaseModel):
    dispatch: DispatchOut
    record: RecordOut


# ---------------------------------------------------------------- repository


class DocumentOut(BaseModel):
    id: str
    title: str
    date: str
    size: str
    type: str
    owner: str
    category: str
    folder: str


class FolderCreate(BaseModel):
    category: str = Field(min_length=2)
    folder: str = Field(min_length=2, max_length=80)


class DocumentCreate(BaseModel):
    category: str = Field(min_length=2)
    folder: str = Field(min_length=2)
    title: str = Field(min_length=2, max_length=200)
    kind: Literal["PDF", "XLSX", "DOCX"] = "PDF"


# ---------------------------------------------------------------- audit


class AuditOut(BaseModel):
    at: str
    user: str
    role: str
    action: str
    target: str
    ip: str
    outcome: str


# ---------------------------------------------------------------- overview


class Tally(BaseModel):
    issued: int
    received: int
    dispatched: int


class OverviewOut(BaseModel):
    totals: dict[str, int]
    custody: list[RecordOut]
    unread: int
    awaitingReceipt: int
    overdue: int
    activity: list[dict]
    tally: Tally
