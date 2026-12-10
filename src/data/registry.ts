// ---------------------------------------------------------------------------
// Constants and formatters for the React app.
//
// Registry data itself now comes from the Python API (src/lib/api.js). What is
// left here is presentation-only: Ministry details, option lists and the
// formatting helpers that keep dates and numbers consistent everywhere.
// ---------------------------------------------------------------------------

export const ministry = {
  shortName: "Ministry of ICT, Postal & Courier Services",
  legalName:
    "Ministry of Information Communication Technology, Postal and Courier Services",
  systemName: "MICT-EDMS",
  systemLongName: "Electronic Document & Records Management System",
  vision:
    "A connected knowledge-based society with secure information systems by 2030.",
  address: "76 Samora Machel Avenue, Harare, Zimbabwe",
  phone: "+263 242 763 019",
  email: "communications@mict.gov.zw",
  website: "https://ictministry.gov.zw",
};

/**
 * The department profile the inbox is demonstrated for. Must match the
 * department in backend/app/seed.py so routed mail lands in a real mailbox.
 */
export const DEPARTMENT_OFFICE = "Central Computing Services (Director)";

export const distributionList: string[] = [
  "Central Computing Services (Director)",
  "Cybersecurity Division",
  "Permanent Secretary Office",
  "ICT Infrastructure Development & Management",
  "ICT Applications Development & Management",
  "Registry & Records Management",
];

export const shelves: string[] = [
  "Registry Vault A · Shelf 1",
  "Registry Vault A · Shelf 2",
  "Registry Vault A · Shelf 3",
  "Registry Vault B · Shelf 4",
  "Registry Vault B · Shelf 5",
];

export const categories: string[] = [
  "Administrative",
  "Policy",
  "Procurement",
  "Audit",
  "Technical",
  "Correspondence",
];

export const returnConditions: [string, string][] = [
  ["Verified intact", "All folios present, seals unbroken"],
  ["Minor wear", "Folder jacket needs replacing"],
  ["Discrepancy", "Folios missing — flag for audit"],
];

// ---------------------------------------------------------------- format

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

export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFmt.format(date);
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return dateTimeFmt.format(date);
}

export function formatRelative(value: string | null | undefined, now: Date = new Date()): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const minutes = Math.round((now.getTime() - date.getTime()) / 60000);
  if (Math.abs(minutes) < 1) return "just now";
  if (Math.abs(minutes) < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return `${hours} hr${Math.abs(hours) === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  return `${days} day${Math.abs(days) === 1 ? "" : "s"} ago`;
}

export function daysUntil(value: string | null | undefined, now: Date = new Date()): number | null {
  if (!value) return null;
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - now.getTime()) / 86400000);
}

export function initialsOf(name = ""): string {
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

export function firstNameOf(name = ""): string {
  return (
    name
      .replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "")
      .split(/\s+/)
      .filter((part) => part.replace(/\./g, "").length > 1)[0] ?? name
  );
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function inDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}
