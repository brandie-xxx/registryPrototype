/**
 * The single door to the MICT EDMS API.
 *
 * · Session token lives in localStorage under `mict-edms.session`.
 * · `/api/*` is same-origin in production (FastAPI serves the UI) and proxied
 *   by Vite to uvicorn on :8000 during development.
 * · Every failure surfaces as an ApiError carrying the message the API
 *   returned, so screens can show it without translating status codes.
 */

import type {
  AccessRequest,
  AccessRequestInvitation,
  AuditEvent,
  Challenge,
  DespatchResult,
  Dispatch,
  FilePlan,
  Overview,
  RegistryRecord,
  RepositoryDocument,
  Session,
  Transaction,
  User,
} from "./types";

const TOKEN_KEY = "mict-edms.session";

export class ApiError extends Error {
  status: number;
  detail?: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export const session = {
  get(): string | null {
    try {
      return window.localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string | null): void {
    try {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* private mode: keep the session in memory only */
    }
  },
};

interface RequestOptions {
  method?: "GET" | "POST" | "DELETE" | "PATCH";
  body?: unknown;
  headers?: Record<string, string>;
  raw?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers = {}, raw = false } = options;
  const token = session.get();
  const finalHeaders: Record<string, string> = { Accept: "application/json", ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: finalHeaders,
      body: payload,
      credentials: "same-origin",
    });
  } catch {
    throw new ApiError(
      "The records service could not be reached. Check your connection and try again.",
      0,
    );
  }

  if (response.status === 401) {
    session.set(null);
    window.dispatchEvent(new CustomEvent("edms:signed-out"));
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const data = (await response.json()) as { detail?: unknown };
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail)) {
        detail = (data.detail as { msg?: string }[])
          .map((item) => item.msg ?? "Invalid value")
          .join("; ");
      }
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) return undefined as T;
  if (raw) return response as unknown as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

function query(params: Record<string, string | number | undefined | null>): string {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  return entries.length
    ? `?${new URLSearchParams(entries.map(([key, value]) => [key, String(value)])).toString()}`
    : "";
}

/* ------------------------------------------------------------------ auth */

export const auth = {
  signIn: (email: string, password: string) =>
    request<Challenge>("/auth/sign-in", { method: "POST", body: { email, password } }),
  verify: (challengeId: string, code: string) =>
    request<Session>("/auth/verify", {
      method: "POST",
      body: { challenge_id: challengeId, code },
    }),
  me: () => request<User>("/auth/me"),
  signOut: () => request<void>("/auth/sign-out", { method: "POST" }),
};

/* -------------------------------------------------------- access requests */

export interface AccessRequestPayload {
  name: string;
  email: string;
  department: string;
  staff_number: string;
  reason?: string;
}

export const accessRequests = {
  /** Public: how an officer who cannot sign in reaches the registry. */
  submit: (payload: AccessRequestPayload) =>
    request<AccessRequest>("/access-requests", { method: "POST", body: payload }),
  /** Registry only: the approvals queue. */
  list: (status: "Pending" | "Approved" | "Declined" | "all" = "Pending") =>
    request<AccessRequest[]>(`/access-requests${query({ status })}`),
  count: () => request<{ pending: number }>("/access-requests/count"),
  approve: (id: string, note = "") =>
    request<AccessRequestInvitation>(`/access-requests/${encodeURIComponent(id)}/approve`, {
      method: "POST",
      body: { note },
    }),
  decline: (id: string, note = "") =>
    request<AccessRequest>(`/access-requests/${encodeURIComponent(id)}/decline`, {
      method: "POST",
      body: { note },
    }),
};

/* --------------------------------------------------------------- records */

export interface IssuePayload {
  entity: string;
  name: string;
  contact?: string;
  due: string;
  sealed?: boolean;
  notes?: string;
}

export interface ReturnPayload {
  condition: "Verified intact" | "Minor wear" | "Discrepancy";
  shelf: string;
  notes?: string;
}

export interface RegisterPayload {
  title: string;
  category: string;
  classification: string;
  shelf: string;
}

export const records = {
  list: (params: { q?: string; status?: string } = {}) =>
    request<RegistryRecord[]>(`/records${query(params)}`),
  get: (id: string) => request<RegistryRecord>(`/records/${encodeURIComponent(id)}`),
  register: (payload: RegisterPayload) =>
    request<RegistryRecord>("/records", { method: "POST", body: payload }),
  issue: (id: string, payload: IssuePayload) =>
    request<Transaction>(`/records/${encodeURIComponent(id)}/issue`, {
      method: "POST",
      body: payload,
    }),
  receive: (id: string, payload: ReturnPayload) =>
    request<Transaction>(`/records/${encodeURIComponent(id)}/return`, {
      method: "POST",
      body: payload,
    }),
  hold: (id: string) =>
    request<RegistryRecord>(`/records/${encodeURIComponent(id)}/hold`, { method: "POST" }),
  archive: (id: string) =>
    request<RegistryRecord>(`/records/${encodeURIComponent(id)}/archive`, { method: "POST" }),
  requestRemoval: (id: string) =>
    request<void>(`/records/${encodeURIComponent(id)}`, { method: "DELETE" }),
  custody: (id: string) =>
    request<Record<string, unknown>[]>(`/records/${encodeURIComponent(id)}/custody`),
};

/* ------------------------------------------------------------ dispatches */

export interface DespatchPayload {
  title: string;
  category: string;
  classification: string;
  priority: "Standard" | "Urgent";
  summary?: string;
  pages?: number | null;
  shelf: string;
  first_step: string;
  second_step?: string | null;
  notes?: string;
}

export const dispatches = {
  list: (params: { office?: string; state?: string } = {}) =>
    request<Dispatch[]>(`/dispatches${query(params)}`),
  despatch: (payload: DespatchPayload) =>
    request<DespatchResult>("/dispatches", { method: "POST", body: payload }),
  read: (id: string) =>
    request<Dispatch>(`/dispatches/${encodeURIComponent(id)}/read`, { method: "POST" }),
  reply: (id: string, text: string) =>
    request<void>(`/dispatches/${encodeURIComponent(id)}/reply`, {
      method: "POST",
      body: { text },
    }),
  unlock: (id: string, pin: string) =>
    request<void>(`/dispatches/${encodeURIComponent(id)}/unlock`, {
      method: "POST",
      headers: { "x-department-pin": pin },
    }),
};

/* ------------------------------------------------------------ repository */

export const repository = {
  plan: () => request<{ tree: FilePlan }>("/repository/plan"),
  documents: (category: string, folder: string) =>
    request<RepositoryDocument[]>(`/repository/documents${query({ category, folder })}`),
  createFolder: (category: string, folder: string) =>
    request<{ category: string; folder: string; count: number }>("/repository/folders", {
      method: "POST",
      body: { category, folder },
    }),
  upload: (formData: FormData) =>
    request<RepositoryDocument>("/repository/documents", { method: "POST", body: formData }),
  download: (id: string) =>
    request<Response>(`/repository/documents/${encodeURIComponent(id)}/download`, { raw: true }),
};

/* ------------------------------------------------------- audit & overview */

export const audit = {
  trail: (params: { q?: string; outcome?: string } = {}) =>
    request<AuditEvent[]>(`/audit${query(params)}`),
  noteExport: () => request<void>("/audit/export", { method: "POST" }),
};

export const overview = () => request<Overview>("/overview");
