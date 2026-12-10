import { useState } from "react";
import {
  ChevronDown,
  CircleHelp,
  Landmark,
  LogOut,
  Menu as MenuIcon,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ministry } from "../data/registry";
import { CoatOfArms } from "./CoatOfArms";
import Avatar from "./Avatar";
import { Menu, MenuItem } from "./Controls";
import Button from "./Button";

const ROLE_LABEL = {
  registry: "Registry administration",
  department: "Departmental user",
  audit: "Internal audit",
};

export default function Shell({
  user,
  sections,
  active,
  onNavigate,
  onSignOut,
  breadcrumb,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const parts = user.name.replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "").split(/\s+/);
  const initials = parts
    .filter((part) => part.replace(/\./g, "").length > 1)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const renderNav = (onPick) =>
    sections.map((section) => {
      const Icon = section.icon;
      const isActive = section.key === active;
      return (
        <div key={section.key}>
          {section.label ? (
            <p className="mb-1.5 mt-5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/35 first:mt-0">
              {section.label}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => {
              onNavigate(section.key);
              onPick?.();
            }}
            aria-current={isActive ? "page" : undefined}
            className={cx(
              "group relative flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium transition",
              isActive
                ? "bg-white/[0.08] text-white"
                : "text-white/60 hover:bg-white/[0.04] hover:text-white/90",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-gold-300 transition-opacity",
                isActive ? "opacity-100" : "opacity-0",
              )}
            />
            <Icon
              className={cx(
                "h-4 w-4 shrink-0",
                isActive ? "text-gold-300" : "text-white/45 group-hover:text-white/70",
              )}
              strokeWidth={1.8}
            />
            <span className="flex-1 truncate">{section.title}</span>
            {typeof section.badge === "number" && section.badge > 0 ? (
              <span className="tabular rounded-full bg-gold-300 px-1.5 py-px text-[10.5px] font-bold text-ink-950">
                {section.badge}
              </span>
            ) : null}
          </button>
        </div>
      );
    });

  const sidebarBody = (onPick) => (
    <>
      <div className="flex items-center gap-3 border-b border-white/[0.08] px-5 py-5">
        <CoatOfArms size={40} className="ring-2 ring-white/25" />
        <div className="min-w-0 leading-tight">
          <p className="whitespace-nowrap text-[8.5px] font-semibold uppercase tracking-[0.12em] text-gold-300">
            Government of Zimbabwe
          </p>
          <p className="mt-0.5 text-[13px] font-semibold text-white">MICT&nbsp;EDMS</p>
          <p className="text-[10.5px] text-white/45">Records &amp; custody</p>
        </div>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-2.5 py-4">
        {renderNav(onPick)}
      </nav>

      <div className="border-t border-white/[0.08] px-3 py-3">
        <div className="flex items-center gap-2.5 rounded-md px-1.5 py-1.5">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-forest-400" />
          </span>
          <div className="min-w-0 text-[11px] leading-tight">
            <p className="font-medium text-white/70">All systems operational</p>
            <p className="tabular text-white/35">{ministry.systemName} · v4.2</p>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="flex min-h-screen bg-paper">
      {/* Desktop rail */}
      <aside className="no-print sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col bg-ink-950 lg:flex">
        {sidebarBody()}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-ink-950/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="slip absolute inset-y-0 left-0 flex w-72 flex-col bg-ink-950 shadow-overlay">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-white/60 hover:bg-white/10 hover:text-white"
              aria-label="Close menu"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarBody(() => setMobileOpen(false))}
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="no-print sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-paper-line bg-paper/90 px-4 backdrop-blur-md sm:px-6">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
          >
            <MenuIcon className="h-4.5 w-4.5" />
          </Button>

          <div className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-ink-400">
            <Landmark className="hidden h-3.5 w-3.5 shrink-0 sm:block" strokeWidth={1.8} />
            {breadcrumb.map((crumb, index) => (
              <span key={crumb} className="flex items-center gap-1.5">
                {index > 0 ? <span className="text-ink-300">/</span> : null}
                <span
                  className={cx(
                    "truncate",
                    index === breadcrumb.length - 1
                      ? "font-semibold text-ink-800"
                      : "hidden sm:inline",
                  )}
                >
                  {crumb}
                </span>
              </span>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <Button
              variant="ghost"
              size="sm"
              className="hidden text-ink-500 md:inline-flex"
              aria-label="Help and guidance"
            >
              <CircleHelp className="h-4 w-4" />
              <span className="hidden xl:inline">Help</span>
            </Button>

            <span className="mx-1 hidden h-5 w-px bg-paper-line-strong sm:block" />

            <Menu
              trigger={
                <span className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 transition hover:bg-ink-900/[0.05]">
                  <Avatar initials={initials} name={user.name} size="md" tone="ink" status="online" />
                  <span className="hidden text-left leading-tight sm:block">
                    <span className="block text-[12.5px] font-semibold text-ink-900">
                      {user.name}
                    </span>
                    <span className="block text-[10.5px] text-ink-400">
                      {ROLE_LABEL[user.role]}
                    </span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 text-ink-400" />
                </span>
              }
            >
              <div className="border-b border-paper-line px-3 pb-2.5 pt-1.5">
                <p className="text-[13px] font-semibold text-ink-900">{user.name}</p>
                <p className="text-[11.5px] text-ink-500">{user.department}</p>
                <p className="mt-0.5 text-[11px] text-ink-400">{user.email}</p>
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
      </div>
    </div>
  );
}
