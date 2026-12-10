// ---------------------------------------------------------------------------
// Registry domain data
//
// Everything the prototype renders lives here so screens stay presentational.
// Names, IDs and dates are fixed (no Math.random at module scope) so that UI
// diffs between branches stay stable.
// ---------------------------------------------------------------------------

export const ministry = {
  shortName: "Ministry of ICT, Postal & Courier Services",
  legalName:
    "Ministry of Information Communication Technology, Postal and Courier Services",
  initials: "MoICTPCS",
  systemName: "MICT-EDMS",
  systemLongName: "Electronic Document & Records Management System",
  motto: "Unity · Freedom · Work",
  vision:
    "A connected knowledge-based society with secure information systems by 2030.",
  address: "76 Samora Machel Avenue, Harare, Zimbabwe",
  phone: "+263 242 763 019",
  email: "communications@mict.gov.zw",
  website: "https://ictministry.gov.zw",
};

export const departments = [
  "Central Computing Services",
  "Cybersecurity Division",
  "Office of the Permanent Secretary",
  "Registry & Records Management",
  "Finance & Administration",
  "Human Resources",
];

export const distributionList = [
  "Central Computing Services (Director)",
  "Cybersecurity Division",
  "Permanent Secretary Office",
  "ICT Infrastructure Development & Management",
  "ICT Applications Development & Management",
  "Registry & Records Management",
];

// ---------------------------------------------------------------------------
// Staff directory
// ---------------------------------------------------------------------------

export const staff = [
  {
    id: "u-registry-01",
    initials: "TF",
    name: "T. F. Moyo",
    title: "Registry Administrator",
    role: "registry",
    department: "Registry & Records Management",
    email: "t.moyo@mict.gov.zw",
    online: true,
  },
  {
    id: "u-desk-01",
    initials: "EK",
    name: "E. Kanyemba",
    title: "IT Director",
    role: "department",
    department: "Central Computing Services",
    email: "e.kanyemba@mict.gov.zw",
    online: true,
  },
  {
    id: "u-audit-01",
    initials: "RN",
    name: "R. Nyandoro",
    title: "Internal Audit Officer",
    role: "audit",
    department: "Finance & Administration",
    email: "r.nyandoro@mict.gov.zw",
    online: false,
  },
];

export const currentRegistryUser = staff[0];
export const currentDepartmentUser = staff[1];
export const currentAuditUser = staff[2];

// ---------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------

export const records = [
  {
    id: "ICT-REG-2026-8901",
    title: "National Broadband Expansion Tender",
    category: "Procurement",
    classification: "Internal",
    status: "Available",
    shelf: "Registry Vault B · Shelf 4",
    handledBy: "T. F. Moyo",
    updatedAt: "2026-12-02T08:15:00+02:00",
    createdAt: "2026-04-11T09:00:00+02:00",
    pages: 148,
    holder: null,
  },
  {
    id: "ICT-REG-2026-8902",
    title: "Q3 Telecom Licensing Audit",
    category: "Audit",
    classification: "Restricted",
    status: "On loan",
    shelf: "Out of registry",
    handledBy: "T. F. Moyo",
    dispatchedToday: true,
    updatedAt: "2026-11-24T14:30:00+02:00",
    createdAt: "2026-07-08T10:20:00+02:00",
    pages: 96,
    holder: {
      name: "Dr. A. Ndlovu",
      entity: "Ministry of Health and Child Care",
      contact: "andlovu@health.gov.zw",
      issuedAt: "2026-11-24",
      dueAt: "2026-12-12",
    },
  },
  {
    id: "ICT-REG-2026-8903",
    title: "Cybersecurity Policy Framework v2",
    category: "Policy",
    classification: "Confidential",
    status: "Overdue",
    shelf: "Out of registry",
    handledBy: "T. F. Moyo",
    updatedAt: "2026-11-02T09:00:00+02:00",
    createdAt: "2026-05-19T11:40:00+02:00",
    pages: 64,
    holder: {
      name: "Dir. S. Chigumba",
      entity: "Ministry of Finance, Economic Development & Investment Promotion",
      contact: "schigumba@finance.gov.zw",
      issuedAt: "2026-11-02",
      dueAt: "2026-11-19",
    },
  },
  {
    id: "ICT-REG-2026-8899",
    title: "Rural Connectivity Sites — Inspection Report",
    category: "Technical",
    classification: "Internal",
    status: "On loan",
    shelf: "Out of registry",
    handledBy: "T. F. Moyo",
    updatedAt: "2026-11-28T16:10:00+02:00",
    createdAt: "2026-09-30T08:30:00+02:00",
    pages: 52,
    holder: {
      name: "P. Chademana",
      entity: "ICT Infrastructure Development & Management",
      contact: "p.chademana@mict.gov.zw",
      issuedAt: "2026-11-28",
      dueAt: "2026-12-10",
    },
  },
  {
    id: "ICT-REG-2026-8904",
    title: "Data Centre Maintenance Log — 2025",
    category: "Technical",
    classification: "Internal",
    status: "Available",
    shelf: "Registry Vault A · Shelf 1",
    handledBy: "K. Mutasa",
    updatedAt: "2026-11-30T16:45:00+02:00",
    createdAt: "2025-01-15T09:00:00+02:00",
    pages: 212,
    holder: null,
  },
  {
    id: "ICT-REG-2026-8905",
    title: "SADC Satellite Communications Workshop — Records",
    category: "Correspondence",
    classification: "Open",
    status: "Available",
    shelf: "Registry Vault A · Shelf 2",
    handledBy: "K. Mutasa",
    updatedAt: "2026-11-26T10:05:00+02:00",
    createdAt: "2025-02-14T13:00:00+02:00",
    pages: 38,
    holder: null,
  },
];

// ---------------------------------------------------------------------------
// Derived statistics
// ---------------------------------------------------------------------------

export const registryStats = {
  totalFolders: 18452,
  availableInRegistry: 18210,
  currentlyCheckedOut: 242,
  overdue: 14,
  registeredThisMonth: 164,
  shelvesMapped: 48,
};

export const queues = [
  {
    key: "unread",
    count: 4,
    label: "Unread dispatches",
    detail: "Not yet acknowledged by the receiving office.",
    tone: "danger",
    destination: "dashboard",
    filter: "Unread",
  },
  {
    key: "pending",
    count: 7,
    label: "Awaiting receipt",
    detail: "Delivered today, still within the window.",
    tone: "warning",
    destination: "dashboard",
    filter: "Dispatched",
  },
  {
    key: "drafts",
    count: 3,
    label: "Intake drafts",
    detail: "Scanned but not yet routed.",
    tone: "neutral",
    destination: "intake",
    filter: null,
  },
];

// ---------------------------------------------------------------------------
// Activity (audit trail feed)
// ---------------------------------------------------------------------------

export const activity = [
  {
    id: "evt-1",
    kind: "issue",
    actor: "T. F. Moyo",
    verb: "issued",
    recordId: "ICT-REG-2026-8902",
    recordTitle: "Q3 Telecom Licensing Audit",
    counterparty: "Ministry of Health and Child Care",
    at: "2026-12-08T14:52:00+02:00",
  },
  {
    id: "evt-2",
    kind: "receipt",
    actor: "E. Kanyemba",
    verb: "opened",
    recordId: "ICT-REG-2026-8850",
    recordTitle: "Quarterly Systems Uptime Report",
    counterparty: "Central Computing Services",
    at: "2026-12-08T10:14:00+02:00",
  },
  {
    id: "evt-3",
    kind: "overdue",
    actor: "Registry system",
    verb: "flagged",
    recordId: "ICT-REG-2026-8903",
    recordTitle: "Cybersecurity Policy Framework v2",
    counterparty: "Overdue by 19 days",
    at: "2026-12-08T09:00:00+02:00",
  },
  {
    id: "evt-4",
    kind: "return",
    actor: "R. Nyandoro",
    verb: "returned",
    recordId: "ICT-REG-2026-8898",
    recordTitle: "Audit Committee Minutes 2026 Q2",
    counterparty: "Finance & Administration",
    at: "2026-12-07T16:38:00+02:00",
  },
];

// Route status is expressed in the language of the courier service so the
// dashboard reads like a dispatch desk rather than a database dump.
export const routes = [
  {
    recordId: "ICT-REG-2026-8902",
    title: "Q3 Telecom Licensing Audit",
    to: "Ministry of Health and Child Care",
    officer: "Dr. A. Ndlovu",
    state: "Dispatched",
    dispatchedAt: "2026-11-24",
    dueAt: "2026-12-12",
    lateness: 0,
  },
  {
    recordId: "ICT-REG-2026-8903",
    title: "Cybersecurity Policy Framework v2",
    to: "Ministry of Finance",
    officer: "Dir. S. Chigumba",
    state: "Unread",
    dispatchedAt: "2026-11-02",
    dueAt: "2026-11-19",
    lateness: 19,
  },
  {
    recordId: "ICT-REG-2026-8899",
    title: "Rural Connectivity Sites — Inspection Report",
    to: "ICT Infrastructure Development",
    officer: "P. Chademana",
    state: "Dispatched",
    dispatchedAt: "2026-11-28",
    dueAt: "2026-12-10",
    lateness: 0,
  },
];

// ---------------------------------------------------------------------------
// Repository
// ---------------------------------------------------------------------------

export const repositoryTree = {
  "Ministry Administration": {
    "Internal Circulars": [
      {
        id: "DOC-8821",
        title: "Leave Policy — Revised 2026",
        date: "2026-10-01",
        size: "1.2 MB",
        type: "PDF",
        owner: "Human Resources",
      },
      {
        id: "DOC-8810",
        title: "Staff Directory — Q4 2026",
        date: "2026-09-28",
        size: "450 KB",
        type: "XLSX",
        owner: "Human Resources",
      },
    ],
    "HR Records": [
      {
        id: "DOC-7732",
        title: "Performance Review Guidelines",
        date: "2026-09-15",
        size: "2.1 MB",
        type: "PDF",
        owner: "Human Resources",
      },
    ],
  },
  "Finance & Procurement": {
    "2026 Budgets": [
      {
        id: "DOC-9943",
        title: "Q1 Approved ICT Budget",
        date: "2026-08-10",
        size: "3.4 MB",
        type: "PDF",
        owner: "Finance & Administration",
      },
      {
        id: "DOC-9944",
        title: "Hardware Allocation Schedule",
        date: "2026-08-12",
        size: "1.1 MB",
        type: "XLSX",
        owner: "Finance & Administration",
      },
    ],
    "Tender Documents": [],
  },
  "Technical Projects": {
    "Broadband Expansion": [
      {
        id: "DOC-5521",
        title: "Fibre Optic Route Maps — Eastern Region",
        date: "2026-09-30",
        size: "14.5 MB",
        type: "PDF",
        owner: "ICT Infrastructure",
      },
    ],
    "Cybersecurity": [],
  },
};

// ---------------------------------------------------------------------------
// Governance log
// ---------------------------------------------------------------------------

export const auditLog = [
  {
    at: "2026-12-08T14:05:22+02:00",
    user: "T. F. Moyo",
    role: "Registry Administrator",
    ip: "192.168.1.45",
    action: "Signed in",
    target: "Registry terminal",
    outcome: "Success",
  },
  {
    at: "2026-12-08T13:42:11+02:00",
    user: "Dr. A. Ndlovu",
    role: "Ministry of Health",
    ip: "10.0.0.12",
    action: "Opened dispatch",
    target: "ICT-REG-2026-8902",
    outcome: "Success",
  },
  {
    at: "2026-12-08T13:30:05+02:00",
    user: "T. F. Moyo",
    role: "Registry Administrator",
    ip: "192.168.1.18",
    action: "Uploaded document",
    target: "ICT-REG-2026-8902",
    outcome: "Success",
  },
  {
    at: "2026-12-08T11:15:00+02:00",
    user: "Unrecognised",
    role: "—",
    ip: "45.22.19.102",
    action: "Sign-in attempt",
    target: "Registry terminal",
    outcome: "Blocked",
  },
  {
    at: "2026-12-08T09:22:41+02:00",
    user: "Registry system",
    role: "Automation",
    ip: "internal",
    action: "Escalated overdue record",
    target: "ICT-REG-2026-8903",
    outcome: "Success",
  },
  {
    at: "2026-12-07T17:04:12+02:00",
    user: "R. Nyandoro",
    role: "Internal Audit",
    ip: "192.168.1.62",
    action: "Exported chain of custody",
    target: "ICT-REG-2026-8898",
    outcome: "Success",
  },
];

// ---------------------------------------------------------------------------
// Inbox (department side)
// ---------------------------------------------------------------------------

export const inbox = [
  {
    id: "MICT-EDMS-104882",
    title: "Cybersecurity Risk Assessment — Q4 2026",
    category: "Technical",
    from: "Central Registry",
    dispatchedAt: "2026-12-08T09:41:00+02:00",
    status: "Unread",
    readAt: null,
    priority: "Urgent",
    classification: "Confidential",
    summary:
      "The quarterly risk assessment is ready for departmental review. Please append the Computing Services response to the risk register before the close of business on Friday.",
  },
  {
    id: "MICT-EDMS-883921",
    title: "Q3 Departmental Hardware Audit Requirements",
    category: "Administrative",
    from: "Central Registry",
    dispatchedAt: "2026-12-06T12:15:00+02:00",
    status: "Read",
    readAt: "2026-12-06T13:02:00+02:00",
    priority: "Standard",
    classification: "Internal",
    summary:
      "Asset registers for the third quarter have been consolidated. Confirm the serial numbers held at the data centre and return the signed schedule to the registry.",
  },
  {
    id: "MICT-EDMS-772104",
    title: "Draft Data Protection Training Calendar",
    category: "Policy",
    from: "ICT Security Unit",
    dispatchedAt: "2026-12-05T15:20:00+02:00",
    status: "Read",
    readAt: "2026-12-05T16:48:00+02:00",
    priority: "Standard",
    classification: "Internal",
    summary:
      "The draft training calendar for the 2027 session is attached. Departments are invited to nominate two facilitators by 20 December 2026.",
  },
];

// ---------------------------------------------------------------------------
// Formatting helpers
// ---------------------------------------------------------------------------

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFmt.format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFmt.format(date);
}

const REFERENCE_NOW = new Date("2026-12-08T16:00:00+02:00");

export function formatRelative(value, now = REFERENCE_NOW) {
  if (!value) return "—";
  const date = new Date(value);
  const diff = now.getTime() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours} hr${Math.abs(hours) === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${Math.abs(days) === 1 ? "" : "s"} ago`;
}

export function daysUntil(value, now = REFERENCE_NOW) {
  if (!value) return null;
  const target = new Date(value);
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export function initialsOf(name = "") {
  return name
    .replace(/\(.*?\)/g, "")
    .replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "")
    .split(/\s+/)
    .filter((part) => part.replace(/\./g, "").length > 1)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export function firstNameOf(name = "") {
  return (
    name
      .replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "")
      .split(/\s+/)
      .filter((part) => part.replace(/\./g, "").length > 1)[0] ?? name
  );
}
