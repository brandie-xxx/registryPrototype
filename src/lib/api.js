/**
 * The single door to the MICT EDMS API.
 *
 * · Session token lives in localStorage under `mict-edms-session`.
 * · `/api/*` is same-origin in production (FastAPI serves the UI) and proxied
 *   by Vite to uvicorn on :8000 during development.
 * · Every failure surfaces as an ApiError with the message the API returned,
 *   so screens can show it without translating status codes.
 */

const TOKEN_KEY = "mict-edms.session";

export class ApiError extends Error {
  constructor(message, status, detail) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }
}

export function getToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode: keep the session in memory only */
  }
}

export const session = {
  get: getToken,
  set: setToken,
};

async function request(path, { method = "GET", body, headers = {}, raw } = {}) {
  const token = getToken();
  const finalHeaders = { Accept: "application/json", ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let payload = body;
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  let response;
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
    setToken(null);
    window.dispatchEvent(new CustomEvent("edms:signed-out"));
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const data = await response.json();
      if (typeof data.detail === "string") detail = data.detail;
      else if (Array.isArray(data.detail)) {
        detail = data.detail.map((item) => item.msg ?? "Invalid value").join("; ");
      }
    } catch {
      /* non-JSON error */
    }
    throw new ApiError(detail, response.status);
  }

  if (response.status === 204) return null;
  if (raw) return response;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  delete: (path, options) => request(path, { ...options, method: "DELETE" }),
  upload: (path, formData) => request(path, { method: "POST", body: formData }),
  download: (path) => request(path, { raw: true }),
};

/* ------------------------------------------------------------------ auth */

export const auth = {
  signIn: (email, password) => api.post("/auth/sign-in", { email, password }),
  verify: (challengeId, code) =>
    api.post("/auth/verify", { challenge_id: challengeId, code }),
  me: () => api.get("/auth/me"),
  signOut: () => api.post("/auth/sign-out"),
};

/* --------------------------------------------------------------- records */

export const records = {
  list: (params = {}) => api.get(`/records${query(params)}`),
  get: (id) => api.get(`/records/${encodeURIComponent(id)}`),
  register: (payload) => api.post("/records", payload),
  issue: (id, payload) => api.post(`/records/${encodeURIComponent(id)}/issue`, payload),
  receive: (id, payload) => api.post(`/records/${encodeURIComponent(id)}/return`, payload),
  hold: (id) => api.post(`/records/${encodeURIComponent(id)}/hold`),
  archive: (id) => api.post(`/records/${encodeURIComponent(id)}/archive`),
  requestRemoval: (id) => api.delete(`/records/${encodeURIComponent(id)}`),
  custody: (id) => api.get(`/records/${encodeURIComponent(id)}/custody`),
};

/* ------------------------------------------------------------ dispatches */

export const dispatches = {
  list: (params = {}) => api.get(`/dispatches${query(params)}`),
  despatch: (payload) => api.post("/dispatches", payload),
  read: (id) => api.post(`/dispatches/${encodeURIComponent(id)}/read`),
  reply: (id, text) =>
    api.post(`/dispatches/${encodeURIComponent(id)}/reply`, { text }),
  unlock: (id, pin) =>
    api.post(`/dispatches/${encodeURIComponent(id)}/unlock`, undefined, {
      headers: { "x-department-pin": pin },
    }),
};

/* ------------------------------------------------------------ repository */

export const repository = {
  plan: () => api.get("/repository/plan"),
  documents: (category, folder) =>
    api.get(`/repository/documents${query({ category, folder })}`),
  createFolder: (category, folder) => api.post("/repository/folders", { category, folder }),
  upload: (formData) => api.upload("/repository/documents", formData),
  download: (id) => api.download(`/repository/documents/${encodeURIComponent(id)}/download`),
};

/* ------------------------------------------------------- audit & overview */

export const audit = {
  trail: (params = {}) => api.get(`/audit${query(params)}`),
  noteExport: () => api.post("/audit/export"),
};

export const overview = () => api.get("/overview");

function query(params) {
  const entries = Object.entries(params).filter(
    ([, value]) => value !== undefined && value !== null && value !== "",
  );
  return entries.length
    ? `?${new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString()}`
    : "";
}
