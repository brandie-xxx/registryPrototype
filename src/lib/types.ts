/**
 * The API's data shapes, one place.
 *
 * These mirror the Pydantic models in backend/app/schemas.py, so a backend
 * change surfaces here as a compile error rather than a runtime surprise.
 * Field names match the JSON exactly (the API uses camelCase for display
 * fields: `recordId`, `issuedAt`, `readAt`, …).
 */

export type Role = "registry" | "department" | "audit";

export type AccessRequestStatus = "Pending" | "Approved" | "Declined";

export interface AccessRequest {
  id: string;
  reference: string;
  name: string;
  email: string;
  department: string;
  staffNumber: string;
  reason: string;
  status: AccessRequestStatus;
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  note: string | null;
  userId: string | null;
}

export interface AccessRequestInvitation {
  request: AccessRequest;
  accountCreated: boolean;
  signInAs: string;
}

export interface User {
  id: string;
  name: string;
  title: string;
  role: Role;
  department: string;
  email: string;
  initials: string;
  online: boolean;
}

export interface Session {
  token: string;
  expires_in: number;
  user: User;
}

export interface Challenge {
  challenge_id: string;
  email: string;
  expires_in: number;
  /** Present while EDMS_SHOW_DEMO_CODE is on (the prototype). */
  demo_code: string | null;
}

export type RecordStatus = "Available" | "On loan" | "Overdue" | "Archived";
export type Classification = "Open" | "Internal" | "Restricted" | "Confidential";

export interface Holder {
  name: string;
  entity: string;
  contact: string;
  issuedAt: string | null;
  dueAt: string | null;
}

export interface RegistryRecord {
  id: string;
  title: string;
  category: string;
  classification: Classification;
  status: RecordStatus;
  shelf: string;
  handledBy: string;
  pages: number;
  createdAt: string;
  updatedAt: string;
  holder: Holder | null;
  dispatchedToday: boolean;
}

export interface Transaction {
  reference: string;
  kind: "issue" | "return" | "register";
  at: string;
  record: RegistryRecord;
}

/** Seeded dispatches start as "Unread"; a read receipt moves them to "Read". */
export type DispatchState = "Unread" | "Read";

export interface Dispatch {
  id: string;
  title: string;
  category: string;
  classification: Classification;
  priority: "Standard" | "Urgent";
  summary: string;
  to: string;
  from: string;
  secondStep: string | null;
  state: DispatchState;
  issuedAt: string;
  dueAt: string | null;
  readAt: string | null;
  readBy: string | null;
}

export interface DespatchResult {
  dispatch: Dispatch;
  record: RegistryRecord;
}

export interface RepositoryDocument {
  id: string;
  title: string;
  date: string;
  size: string;
  type: "PDF" | "XLSX" | "DOCX";
  owner: string;
  category: string;
  folder: string;
}

export type FilePlan = Record<string, Record<string, number>>;

export interface AuditEvent {
  at: string;
  user: string;
  role: string;
  action: string;
  target: string;
  ip: string;
  outcome: "Success" | "Blocked" | "Pending approval" | string;
}

export interface OverviewActivity {
  actor: string;
  action: string;
  target: string;
  at: string;
  outcome: string;
}

export interface Overview {
  totals: {
    total: number;
    available: number;
    onLoan: number;
    overdue: number;
    shelves: number;
  };
  custody: RegistryRecord[];
  unread: number;
  awaitingReceipt: number;
  overdue: number;
  activity: OverviewActivity[];
  tally: { issued: number; received: number; dispatched: number };
}
