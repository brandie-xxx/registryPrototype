import { useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  FileClock,
  MapPin,
  PackageOpen,
  ScanLine,
  Send,
  ShieldCheck,
  Stamp,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { OverviewActivity, User } from "../lib/types";
import { cx } from "../lib/cx";
import { overview as fetchOverview } from "../lib/api";
import { useResource } from "../lib/useResource";
import {
  daysUntil,
  firstNameOf,
  formatDate,
  formatDateTime,
  formatRelative,
  initialsOf,
} from "../data/registry";
import { ErrorState, Loading } from "../components/States";
import PageFrame from "../components/PageFrame";
import Avatar from "../components/Avatar";
import Badge, { StatusBadge } from "../components/Badge";
import Button from "../components/Button";
import {
  Card,
  CardBody,
  CardFooter,
  CardHeader,
} from "../components/Card";
import { SegmentedControl } from "../components/Controls";
import DataTable from "../components/DataTable";

/* --------------------------------------------------------------------------
   Small building blocks
   -------------------------------------------------------------------------- */

type MetricTone = "forest" | "ink" | "warn" | "danger";

interface MetricProps {
  label: string;
  value: string | number;
  delta?: { value: string; positive: boolean };
  tone?: MetricTone;
  note: React.ReactNode;
  icon?: LucideIcon;
}

function Metric({ label, value, delta, tone = "ink", note, icon: Icon }: MetricProps) {
  const tones = {
    forest: "text-forest-700 bg-forest-50 ring-forest-600/15",
    ink: "text-fg-muted bg-surface-hover ring-line",
    warn: "text-warn-700 bg-warn-50 ring-warn-500/20",
    danger: "text-danger-700 bg-danger-50 ring-danger-500/20",
  };
  return (
    <div className="group relative flex h-full flex-col justify-between gap-4 px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
          {label}
        </p>
        {Icon ? (
          <span
            className={cx(
              "flex h-7 w-7 items-center justify-center rounded-md ring-1 ring-inset",
              tones[tone] ?? tones.ink,
            )}
          >
            <Icon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
        ) : null}
      </div>
      <div>
        <p className="tabular text-[28px] font-semibold leading-none tracking-tight text-fg">
          {typeof value === "number" ? value.toLocaleString("en-GB") : value}
        </p>
        <p className="mt-2 flex items-center gap-1.5 text-[11.5px] leading-tight text-fg-subtle">
          {delta ? (
            <span
              className={cx(
                "inline-flex items-center gap-0.5 font-semibold",
                delta.positive ? "text-forest-600" : "text-danger-600",
              )}
            >
              {delta.positive ? "▲" : "▼"} {delta.value}
            </span>
          ) : null}
          {note}
        </p>
      </div>
    </div>
  );
}

interface QueueItem {
  key: string;
  count: number;
  label: string;
  detail: string;
  tone: "danger" | "warning" | "neutral";
  filter?: string;
  destination?: string;
}

function QueueRow({ item, onSelect }: { item: QueueItem; onSelect: (item: QueueItem) => void }) {
  const tones = {
    danger: "text-danger-600 bg-danger-50 ring-danger-500/20",
    warning: "text-warn-700 bg-warn-50 ring-warn-500/25",
    neutral: "text-fg-muted bg-surface-hover ring-line",
  };
  const icons = {
    danger: CircleAlert,
    warning: Clock3,
    neutral: FileClock,
  };
  const Icon = icons[item.tone];
  return (
    <button
      type="button"
      onClick={() => onSelect(item)}
      className="group flex w-full items-center gap-3.5 px-5 py-3.5 text-left transition hover:bg-surface-raised"
    >
      <span
        className={cx(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
          tones[item.tone],
        )}
      >
        <Icon className="h-4 w-4" strokeWidth={1.9} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="tabular text-[19px] font-semibold leading-none text-fg">
            {item.count}
          </span>
          <span className="truncate text-[13px] font-semibold text-fg">
            {item.label}
          </span>
        </span>
        <span className="mt-1 line-clamp-2 block text-[11.5px] leading-snug text-fg-subtle">
          {item.detail}
        </span>
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-fg-subtle/80 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg-muted" />
    </button>
  );
}

const ACTIVITY_LOOK = {
  issue: { icon: Send, tone: "bg-info-50 text-info-600 ring-info-500/20" },
  receipt: { icon: CheckCircle2, tone: "bg-forest-50 text-forest-700 ring-forest-600/20" },
  overdue: { icon: Clock3, tone: "bg-danger-50 text-danger-600 ring-danger-500/20" },
  return: { icon: Stamp, tone: "bg-gold-100 text-warn-700 ring-gold-500/25" },
};

function activityLook(action = ""): "overdue" | "receipt" | "return" | "issue" {
  if (/sign-in attempt|failed|rejected/i.test(action)) return "overdue";
  if (/open|read|signed in/i.test(action)) return "receipt";
  if (/return|receive|signed out/i.test(action)) return "return";
  return "issue";
}

function ActivityRow({ event }: { event: OverviewActivity }) {
  const kind = activityLook(event.action);
  const look = ACTIVITY_LOOK[kind];
  const Icon = look.icon;
  return (
    <li className="flex gap-3 px-5 py-3.5">
      <span
        className={cx(
          "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ring-1 ring-inset",
          look.tone,
        )}
      >
        <Icon className="h-3.5 w-3.5" strokeWidth={2.1} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug text-fg">
          <span className="font-semibold text-fg">{event.actor}</span>
          <span className="mx-1 text-fg-subtle">·</span>
          <span className="font-medium text-fg">{event.action}</span>
          {event.target &&
          !/signed (in|out)|attempt/i.test(event.action) &&
          event.target !== event.action ? (
            <span className="tabular font-medium text-fg-muted"> · {event.target}</span>
          ) : null}
        </p>
        <p className="mt-0.5 truncate text-[11.5px] text-fg-subtle">{formatRelative(event.at)}</p>
      </div>
    </li>
  );
}

const EMPTY_TOTALS = { total: 0, available: 0, onLoan: 0, overdue: 0, shelves: 0 };

/* --------------------------------------------------------------------------
   Screen
   -------------------------------------------------------------------------- */

interface DashboardProps {
  user: User;
  onNavigate: (key: string) => void;
  readOnly?: boolean;
}

export default function Dashboard({ user, onNavigate, readOnly }: DashboardProps) {
  const [routeFilter, setRouteFilter] = useState("all");
  const { data, loading, error, reload } = useResource("overview", fetchOverview);

  const clock = new Date();
  const greeting =
    clock.getHours() < 12 ? "Good morning" : clock.getHours() < 17 ? "Good afternoon" : "Good evening";
  const firstName = firstNameOf(user.name);

  const totals = data?.totals ?? EMPTY_TOTALS;
  const custody = data?.custody ?? [];
  const activity = data?.activity ?? [];
  const tally = data?.tally ?? { issued: 0, received: 0, dispatched: 0 };
  const unread = data?.unread ?? 0;
  const awaiting = data?.awaitingReceipt ?? 0;
  const overdue = data?.overdue ?? 0;

  const activeRoutes = custody.filter((record) => {
    if (routeFilter === "unread") return record.status === "Overdue";
    if (routeFilter === "dispatched") return record.status === "On loan";
    return true;
  });

  const queues = [
    {
      key: "unread",
      count: unread,
      label: "Unread dispatches",
      detail: "Not yet acknowledged by the receiving office.",
      tone: "danger" as const,
      filter: "unread",
    },
    {
      key: "pending",
      count: awaiting,
      label: "Awaiting receipt",
      detail: "Delivered and within the acknowledgement window.",
      tone: "warning" as const,
      filter: "dispatched",
    },
    {
      key: "drafts",
      count: overdue,
      label: "Overdue returns",
      detail: "Past their due date at the desk.",
      tone: "neutral" as const,
      destination: "custody",
    },
  ];

  const handleQueue = (item: QueueItem) => {
    if (item.filter) {
      setRouteFilter(item.filter);
      return;
    }
    if (item.destination) onNavigate(item.destination);
  };

  if (loading) {
    return (
      <PageFrame>
        <Loading rows={6} label="Loading the registry overview" />
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      {error ? <ErrorState message={error} onRetry={reload} /> : null}

      {/* ---------------------------------------------------------------- */}
      {/* Station strip                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="reveal relative overflow-hidden rounded-card border border-line-strong bg-ink-950 text-white shadow-raised">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(85% 140% at 100% 0%, rgba(31,106,48,0.55) 0%, transparent 55%), radial-gradient(60% 120% at 0% 100%, rgba(191,151,28,0.14) 0%, transparent 60%)",
          }}
        />
        <div
          aria-hidden="true"
          className="texture-hatch pointer-events-none absolute inset-y-0 right-0 w-1/3 opacity-[0.07]"
        />

        <div className="relative flex flex-col gap-7 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full rounded-full bg-forest-400 opacity-70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-forest-300" />
              </span>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/55">
                Registry station · open ·{" "}
                <span className="tabular text-white/80">{formatDateTime(clock.toISOString())}</span>
              </p>
            </div>
            <h1 className="mt-3 font-serif text-[27px] font-semibold leading-tight text-white sm:text-[31px]">
              {greeting}, {firstName}.
            </h1>
            <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-white/55">
              {readOnly
                ? "You are viewing the register in oversight mode. Issuing, receiving and amendments stay with the registry desk."
                : `${unread} dispatch${unread === 1 ? " is" : "es are"} unread and ${overdue} folder${overdue === 1 ? " is" : "s are"} past their return date. Clear the desk before close of business.`}
            </p>

            {!readOnly ? (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                <Button
                  variant="gold"
                  onClick={() => onNavigate("intake")}
                  icon={ScanLine}
                >
                  Start intake
                </Button>
                <Button
                  variant="ink"
                  className="border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                  onClick={() => onNavigate("custody")}
                  icon={PackageOpen}
                >
                  Open custody desk
                </Button>
              </div>
            ) : null}
          </div>

          {/* Signature: today's tally in a ledger strip */}
          <div className="w-full shrink-0 lg:w-[320px]">
            <div className="rounded-lg border border-white/10 bg-white/[0.04] backdrop-blur-sm">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/45">
                  Today at the desk
                </p>
                <span className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 bg-white/10">
                  <ShieldCheck className="h-3 w-3 text-gold-300" strokeWidth={2} />
                </span>
              </div>
              <dl className="grid grid-cols-3 divide-x divide-white/10">
                {[
                  ["Issued", tally.issued],
                  ["Received", tally.received],
                  ["Dispatched", tally.dispatched],
                ].map(([label, value]) => (
                  <div key={label} className="px-4 py-3.5">
                    <dt className="text-[10.5px] font-medium uppercase tracking-wider text-white/40">
                      {label}
                    </dt>
                    <dd className="tabular mt-1 text-[21px] font-semibold leading-none">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Metrics                                                            */}
      {/* ---------------------------------------------------------------- */}
      <section className="reveal reveal-1 mt-5 overflow-hidden rounded-card border border-line bg-surface shadow-card">
        <div className="grid grid-cols-2 divide-x divide-y divide-paper-line lg:grid-cols-4 lg:divide-y-0">
          <Metric
            label="Folders indexed"
            value={totals.total}
            note="Active catalogue entries"
            tone="ink"
            icon={ShieldCheck}
          />
          <Metric
            label="On the shelf"
            value={totals.available}
            note={`${totals.shelves} shelf locations in use`}
            tone="forest"
            icon={CheckCircle2}
          />
          <Metric
            label="In active custody"
            value={totals.onLoan}
            note="Issued to officers & ministries"
            tone="ink"
            icon={Send}
          />
          <Metric
            label="Overdue returns"
            value={totals.overdue}
            note="Escalated to the registrar"
            tone="danger"
            icon={CalendarClock}
          />
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Main grid                                                          */}
      {/* ---------------------------------------------------------------- */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          {/* Dispatch register */}
          <Card className="reveal reveal-2 min-w-0 overflow-hidden">
            <CardHeader
              title="Registered dispatches"
              description="Every record that has left the registry."
              actions={
                <SegmentedControl
                  label="Filter dispatches"
                  value={routeFilter}
                  onChange={setRouteFilter}
                  options={[
                    { value: "all", label: "All", count: custody.length },
                    { value: "dispatched", label: "On loan", count: custody.filter((r) => r.status === "On loan").length },
                    { value: "unread", label: "Overdue", count: custody.filter((r) => r.status === "Overdue").length },
                  ]}
                />
              }
            />
            <DataTable
              caption="Registered dispatches"
              rows={activeRoutes}
              getRowKey={(row) => row.id}
              minWidth={520}
              columns={[
                {
                  key: "record",
                  header: "Record",
                  render: (row) => (
                    <div className="min-w-0 whitespace-nowrap">
                      <p className="tabular font-semibold text-fg">
                        {row.id}
                        <span className="ml-2 inline-flex align-middle sm:hidden">
                          <StatusBadge status={row.status} />
                        </span>
                      </p>
                      <p className="mt-0.5 max-w-[230px] truncate text-[12px] text-fg-subtle">
                        {row.title}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "to",
                  header: "Routed to",
                  // The widest column takes the leftover space so the status
                  // column and the return date are never pushed out of view.
                  className: "hidden sm:table-cell",
                  render: (row) => (
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar initials={initialsOf(row.holder?.name ?? "")} name={row.holder?.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate text-[12.5px] font-medium text-fg">
                          {row.holder?.entity}
                        </p>
                        <p className="truncate text-[11.5px] text-fg-subtle">{row.holder?.name}</p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "state",
                  header: "Status",
                  render: (row) => <StatusBadge status={row.status} />,
                },
                {
                  key: "due",
                  header: "Return due",
                  align: "right",
                  className: "hidden lg:table-cell",
                  render: (row) => {
                    const days = row.holder?.dueAt ? daysUntil(row.holder.dueAt) : null;
                    const late = days !== null && days < 0;
                    return (
                      <div className="whitespace-nowrap">
                        <p className={cx("tabular text-[13px] font-semibold", late ? "text-danger-600" : "text-fg")}>
                          {formatDate(row.holder?.dueAt)}
                        </p>
                        <p className={cx("text-[11px]", late ? "text-danger-500" : "text-fg-subtle")}>
                          {late ? `${Math.abs(days)} days overdue` : "Return expected"}
                        </p>
                      </div>
                    );
                  },
                },
              ]}
              empty={
                <div className="mx-auto max-w-xs">
                  <CheckCircle2 className="mx-auto h-6 w-6 text-forest-600" strokeWidth={1.7} />
                  <p className="mt-2 text-[13px] font-semibold text-fg">
                    Nothing in this queue
                  </p>
                  <p className="mt-1 text-[12px] text-fg-subtle">
                    Dispatches will appear here as they are issued.
                  </p>
                </div>
              }
            />
            <CardFooter className="justify-between">
              <p className="text-[11.5px] text-fg-subtle">
                Showing {activeRoutes.length} of {custody.length} folders in custody
              </p>
              <Button
                variant="ghost"
                size="sm"
                iconRight={ArrowRight}
                onClick={() => onNavigate("custody")}
              >
                View the full register
              </Button>
            </CardFooter>
          </Card>

          {/* Needs attention + activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="reveal reveal-3 overflow-hidden">
              <CardHeader
                title="Needs attention"
                description="Grouped by what the desk must do next."
                actions={
                  <Badge tone="danger" size="sm">
                    {queues.reduce((sum, q) => sum + q.count, 0)} open
                  </Badge>
                }
                className="items-start"
              />
              <div className="divide-y divide-paper-line">
                {queues.map((item) => (
                  <QueueRow key={item.key} item={item} onSelect={handleQueue} />
                ))}
              </div>
            </Card>

            <Card className="reveal reveal-4 overflow-hidden">
              <CardHeader
                title="Audit trail"
                description="Latest custody events, newest first."
                className="items-start"
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={Download}
                    aria-label="Open the full audit trail"
                    onClick={() => onNavigate("logs")}
                  >
                    Export
                  </Button>
                }
              />
              <ul className="divide-y divide-paper-line">
                {activity.slice(0, 5).map((event, index) => (
                  <ActivityRow key={`${event.at}-${index}`} event={event} />
                ))}
              </ul>
              <CardFooter>
                <p className="flex items-center gap-1.5 text-[11.5px] text-fg-subtle">
                  <MapPin className="h-3 w-3" /> Harare · Registry terminal 3
                </p>
                <Button
                  variant="ghost"
                  size="sm"
                  iconRight={ArrowRight}
                  onClick={() => onNavigate("logs")}
                >
                  Full trail
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>

        {/* Side rail ----------------------------------------------------- */}
        <aside className="min-w-0 space-y-5">
          <Card className="reveal reveal-2 overflow-hidden">
            <div className="texture-hatch relative border-b border-line bg-surface-raised px-5 py-4">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-fg-subtle">
                Standing notice
              </p>
              <p className="mt-1.5 font-serif text-[16px] font-semibold leading-snug text-fg">
                Returns past their due date must be escalated within 48 hours.
              </p>
            </div>
            <CardBody className="space-y-3 pt-4">
              {[
                ["Verify folio count on every return", "A missing folio is a discrepancy, not a delay."],
                ["Scan, never retype, tracking IDs", "Manual entry caused 62% of last quarter's misrouting."],
                ["Seal confidential folders before issue", "Confidential records leave only in a sealed jacket."],
              ].map(([title, copy]) => (
                <div key={title} className="flex gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-forest-600" strokeWidth={2} />
                  <div>
                    <p className="text-[12.5px] font-semibold text-fg">{title}</p>
                    <p className="text-[11.5px] leading-snug text-fg-subtle">{copy}</p>
                  </div>
                </div>
              ))}
            </CardBody>
          </Card>

          <Card className="reveal reveal-3 overflow-hidden">
            <CardHeader title="Custody by holder" description="Where the register's folders currently sit." />
            <CardBody className="space-y-3.5 pt-4">
              {[
                { name: "Registry vaults", value: 18210, total: 18452, tone: "bg-forest-600" },
                { name: "Ministry departments", value: 168, total: 18452, tone: "bg-gold-400" },
                { name: "External ministries", value: 56, total: 18452, tone: "bg-info-500" },
                { name: "Unaccounted", value: 18, total: 18452, tone: "bg-danger-500" },
              ].map((row) => (
                <div key={row.name}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-medium text-fg-muted">{row.name}</p>
                    <p className="tabular text-[12px] font-semibold text-fg">
                      {row.value.toLocaleString("en-GB")}
                      <span className="ml-1.5 font-normal text-fg-subtle">
                        {((row.value / row.total) * 100).toFixed(1)}%
                      </span>
                    </p>
                  </div>
                  {/* Holdings are dominated by the vault, so counts are shown
                      separately from a proportional bar that stays legible. */}
                  <div className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className={cx("h-full rounded-full", row.tone)}
                      style={{ width: `${Math.max(4, (row.value / row.total) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </CardBody>
            <CardFooter>
              <p className="text-[11.5px] text-fg-subtle">Reconciled 08 Dec 2026, 07:00</p>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </PageFrame>
  );
}
