import {
  FilePlus2,
  FolderTree,
  Inbox,
  LayoutDashboard,
  PackageOpen,
  ScrollText,
  Upload,
  UserPlus,
} from "lucide-react";
import type { LucideIcon, LucideProps } from "lucide-react";
import type { Role } from "./types";

export interface NavSection {
  key: string;
  title: string;
  icon: LucideIcon;
  label?: string;
  badge?: number;
}

// Navigation is role-driven: the registry sees the full desk, departments see
// only their mailbox, and internal audit gets a read-only slice of the console.
const REGISTRY_SECTIONS: NavSection[] = [
  { key: "dashboard", title: "Overview", icon: LayoutDashboard },
  { label: "Records desk", key: "intake", title: "Intake & routing", icon: Upload },
  { key: "custody", title: "Custody desk", icon: PackageOpen },
  { key: "repository", title: "Document repository", icon: FolderTree },
  { key: "manage", title: "Record register", icon: FilePlus2 },
  { key: "requests", title: "Access requests", icon: UserPlus },
  { label: "Governance", key: "logs", title: "Audit trail", icon: ScrollText },
];

const DEPARTMENT_SECTIONS: NavSection[] = [
  { key: "inbox", title: "Secure inbox", icon: Inbox, badge: 1 },
];

const AUDIT_SECTIONS: NavSection[] = [
  { key: "dashboard", title: "Overview", icon: LayoutDashboard },
  { key: "logs", title: "Audit trail", icon: ScrollText },
  { key: "repository", title: "Document repository", icon: FolderTree },
];

export const SECTION_TITLES: Record<string, string> = {
  dashboard: "Overview",
  intake: "Intake & routing",
  custody: "Custody desk",
  repository: "Document repository",
  manage: "Record register",
  requests: "Access requests",
  logs: "Audit trail",
  inbox: "Secure inbox",
};

export function sectionsFor(role: Role): NavSection[] {
  if (role === "department") return DEPARTMENT_SECTIONS;
  if (role === "audit") return AUDIT_SECTIONS;
  return REGISTRY_SECTIONS;
}

export function defaultTabFor(role: Role): string {
  return role === "department" ? "inbox" : "dashboard";
}

/** Anything that can render as an icon: a Lucide component or a wrapper. */
export type IconType = LucideIcon | ((props: LucideProps) => React.ReactNode) | React.ComponentType<LucideProps>;
