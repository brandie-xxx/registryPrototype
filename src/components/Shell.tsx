import { useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu as MenuIcon,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ministry } from "../data/registry";
import type { NavSection } from "../lib/navigation";
import type { User } from "../lib/types";
import { CoatOfArms } from "./CoatOfArms";
import Avatar from "./Avatar";
import { Menu, MenuItem } from "./Controls";
import Button from "./Button";
import ThemeToggle from "./ThemeToggle";

const ROLE_LABEL: Record<User["role"], string> = {
  registry: "Registry administration",
  department: "Departmental user",
  audit: "Internal audit",
};

const RAIL_KEY = "mict-edms.rail";

function initialsOf(name: string): string {
  return name
    .replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "")
    .split(/\s+/)
    .filter((part) => part.replace(/\./g, "").length > 1)
    .slice(0, 2)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase();
}

interface NavLinkProps {
  section: NavSection;
  active: string;
  compact: boolean;
  onNavigate: (key: string) => void;
  onPick?: () => void;
}

/** One navigation entry, shared by the rail and the mobile drawer. */
function NavLink({ section, active, compact, onNavigate, onPick }: NavLinkProps) {
  const Icon = section.icon;
  const isActive = section.key === active;
  return (
    <button
      type="button"
      onClick={() => {
        onNavigate(section.key);
        onPick?.();
      }}
      aria-current={isActive ? "page" : undefined}
      aria-label={compact ? section.title : undefined}
      title={compact ? section.title : undefined}
      className={cx(
        "group relative flex w-full items-center gap-2.5 rounded-control py-[7px] text-left text-[12.5px] font-medium transition",
        compact ? "justify-center" : "px-2.5",
        isActive
          ? "bg-white/[0.09] text-white"
          : "text-white/55 hover:bg-white/[0.05] hover:text-white/90",
      )}
    >
      <span
        aria-hidden="true"
        className={cx(
          "absolute left-0 top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full bg-gold-300 transition-opacity",
          isActive ? "opacity-100" : "opacity-0",
        )}
      />
      <Icon
        className={cx(
          "h-4 w-4 shrink-0",
          isActive ? "text-gold-300" : "text-white/40 group-hover:text-white/70",
        )}
        strokeWidth={1.85}
      />
      {compact ? null : <span className="flex-1 truncate">{section.title}</span>}
      {!compact && typeof section.badge === "number" && section.badge > 0 ? (
        <span className="tabular rounded-full bg-gold-300 px-1.5 text-[10px] font-bold leading-4 text-ink-950">
          {section.badge}
        </span>
      ) : null}
    </button>
  );
}

export interface ShellProps {
  user: User;
  sections: NavSection[];
  active: string;
  onNavigate: (key: string) => void;
  onSignOut: () => void;
  breadcrumb: string[];
  children: React.ReactNode;
}

/**
 * Shell — the signed-in chrome.
 *
 * A rail that can collapse to an icon strip, a compact top bar carrying the
 * breadcrumb, the theme switch and the account menu. Pages render inside
 * <PageFrame>, so every screen measures the same.
 */
export default function Shell({
  user,
  sections,
  active,
  onNavigate,
  onSignOut,
  breadcrumb,
  children,
}: ShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem(RAIL_KEY) === "collapsed";
    } catch {
      return false;
    }
  });

  const toggleRail = () => {
    setCollapsed((value) => {
      const next = !value;
      try {
        window.localStorage.setItem(RAIL_KEY, next ? "collapsed" : "expanded");
      } catch {
        /* storage is optional */
      }
      return next;
    });
  };

  const rail = (compact: boolean, onPick?: () => void) => (
    <>
      <div
        className={cx(
          "flex h-[52px] shrink-0 items-center gap-2.5 border-b border-chrome-line",
          compact ? "justify-center px-2" : "px-3.5",
        )}
      >
        <CoatOfArms size="sm" tone="ink" />
        {compact ? null : (
          <div className="min-w-0 leading-tight">
            <p className="whitespace-nowrap text-[8px] font-semibold uppercase tracking-[0.13em] text-gold-300">
              Government of Zimbabwe
            </p>
            <p className="mt-0.5 text-[12.5px] font-semibold text-white">MICT&nbsp;EDMS</p>
          </div>
        )}
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2 py-2.5">
        {sections.map((section) => (
          <div key={section.key}>
            {section.label ? (
              compact ? (
                <div className="mx-auto my-2 h-px w-5 bg-white/10" aria-hidden="true" />
              ) : (
                <p className="mb-1 mt-3 px-2.5 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/35 first:mt-0">
                  {section.label}
                </p>
              )
            ) : null}
            <NavLink
              section={section}
              active={active}
              compact={compact}
              onNavigate={onNavigate}
              onPick={onPick}
            />
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-chrome-line px-2 py-2">
        {compact ? (
          <div className="flex justify-center py-1.5" title="All systems operational">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-forest-400" />
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 px-1.5 py-1">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-50" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-forest-400" />
            </span>
            <div className="min-w-0 text-[10px] leading-tight">
              <p className="font-medium text-white/65">All systems operational</p>
              <p className="tabular text-white/30">{ministry.systemName} · v4.3</p>
            </div>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-surface-sunken">
      <aside
        className={cx(
          "no-print sticky top-0 hidden h-screen shrink-0 flex-col bg-chrome transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-56",
        )}
      >
        {rail(collapsed)}
        <button
          type="button"
          onClick={toggleRail}
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          className="absolute -right-3 top-[64px] hidden h-6 w-6 items-center justify-center rounded-full border border-line bg-surface text-fg-muted shadow-raised transition hover:text-fg lg:flex"
        >
          {collapsed ? (
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
          )}
        </button>
      </aside>

      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink-950/60 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="slip absolute inset-y-0 left-0 flex w-60 flex-col bg-chrome shadow-overlay">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-2.5 top-3 rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {rail(false, () => setMobileOpen(false))}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-line bg-surface/85 px-3 backdrop-blur-md sm:px-4">
          <Button
            variant="ghost"
            size="xs"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <MenuIcon className="h-4 w-4" />
          </Button>

          {/* The coat of arms stays in the top bar, so every page carries the
              system mark even when the rail is collapsed. */}
          <CoatOfArms size="xs" className="hidden shrink-0 sm:inline-grid" />

          <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-fg-subtle">
            {breadcrumb.map((crumb, index) => (
              <span key={crumb} className="flex items-center gap-1.5">
                {index > 0 ? <span className="text-fg-subtle/60">/</span> : null}
                <span
                  className={cx(
                    "truncate",
                    index === breadcrumb.length - 1
                      ? "font-semibold text-fg"
                      : "hidden sm:inline",
                  )}
                >
                  {crumb}
                </span>
              </span>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <ThemeToggle />

            <Button
              variant="ghost"
              size="xs"
              className="hidden text-fg-muted md:inline-flex"
              aria-label="Help and guidance"
            >
              <CircleHelp className="h-4 w-4" />
            </Button>

            <span className="mx-0.5 hidden h-5 w-px bg-line sm:block" />

            <Menu
              trigger={
                <span className="flex items-center gap-2 rounded-control py-0.5 pl-0.5 pr-1.5 transition hover:bg-surface-hover">
                  <Avatar
                    initials={initialsOf(user.name)}
                    name={user.name}
                    size="sm"
                    tone="ink"
                    status="online"
                  />
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-[12px] font-semibold text-fg">{user.name}</span>
                    <span className="block text-[10px] text-fg-subtle">
                      {ROLE_LABEL[user.role]}
                    </span>
                  </span>
                  <ChevronDown className="h-3 w-3 text-fg-subtle" />
                </span>
              }
            >
              <div className="border-b border-line px-3 pb-2 pt-1">
                <p className="text-[12.5px] font-semibold text-fg">{user.name}</p>
                <p className="text-[11px] text-fg-muted">{user.department}</p>
                <p className="mt-0.5 text-[10.5px] text-fg-subtle">{user.email}</p>
              </div>
              <MenuItem icon={Settings}>Account settings</MenuItem>
              <MenuItem icon={ShieldCheck}>Security &amp; sessions</MenuItem>
              <MenuItem icon={LogOut} danger onClick={onSignOut}>
                Sign out
              </MenuItem>
            </Menu>
          </div>
        </header>

        <main className="min-w-0 flex-1">{children}</main>

        <footer className="no-print mt-auto border-t border-line">
          <div className="page-frame flex flex-wrap items-center justify-between gap-2 !py-2.5 text-[10.5px] text-fg-subtle">
            <p>Government of Zimbabwe · {ministry.shortName}</p>
            <p className="hidden sm:block">Authorised use only · every access is logged</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
