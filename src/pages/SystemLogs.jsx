import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  Fingerprint,
  Lock,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { audit } from "../lib/api";
import { useResource } from "../lib/useResource";
import { formatDate, formatDateTime } from "../data/registry";
import { ErrorState, Loading } from "../components/States";
import { ScreenHeader } from "../components/CoatOfArms";
import Badge from "../components/Badge";
import Button from "../components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "../components/Card";
import { FilterChip } from "../components/Controls";
import DataTable from "../components/DataTable";
import { SearchInput } from "../components/Input";

function downloadLog(entries) {
  const header = ["Timestamp", "User", "Role", "Action", "Object", "Origin", "Outcome"];
  const rows = entries.map((entry) =>
    [entry.at, entry.user, entry.role, entry.action, entry.target, entry.ip, entry.outcome]
      .map((value) => `"${String(value).replace(/"/g, '""')}"`)
      .join(","),
  );
  const blob = new Blob([[header.join(","), ...rows].join("\n")], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `mict-edms-audit-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

const actionTone = (action) => {
  if (/sign-in attempt/i.test(action)) return "danger";
  if (/open|read/i.test(action)) return "success";
  if (/upload/i.test(action)) return "info";
  if (/export/i.test(action)) return "gold";
  return "neutral";
};

export default function SystemLogs({ user }) {
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");

  // Filtering happens server-side; the key decides when to refetch.
  const { data, loading, error, reload } = useResource(
    `${query}|${outcome}`,
    () => audit.trail({ q: query, outcome: outcome === "all" ? "" : outcome }),
  );
  const auditLog = useMemo(() => data ?? [], [data]);
  const visible = auditLog;

  const blocked = auditLog.filter((entry) => entry.outcome === "Blocked").length;

  const exportCsv = async () => {
    downloadLog(visible);
    try {
      await audit.noteExport();
    } catch {
      /* the download already happened */
    }
  };

  if (loading && !data) {
    return (
      <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Loading rows={6} label="Loading the audit trail" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      <ScreenHeader
        eyebrow="Governance"
        title="Audit trail"
        description="Every sign-in, dispatch, read receipt and amendment, in the order it happened. Entries are append-only."
        meta={
          <>
            <Badge tone="neutral" size="sm">
              <Lock className="h-3 w-3" strokeWidth={2.2} /> Immutable
            </Badge>
            <Badge tone="success" size="sm">
              <ShieldCheck className="h-3 w-3" strokeWidth={2.2} /> Signed by the MinSec PKI
            </Badge>
            {blocked ? (
              <Badge tone="danger" size="sm">
                {blocked} blocked attempt
              </Badge>
            ) : null}
          </>
        }
        actions={
          <>
            <Button variant="secondary" icon={Fingerprint} onClick={() => window.print()}>
              Print record
            </Button>
            <Button
              variant="ink"
              icon={Download}
              onClick={exportCsv}
            >
              Export CSV
            </Button>
          </>
        }
      />

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: "Uptime",
            value: "99.98%",
            note: "12 months trailing",
            icon: ShieldCheck,
            tone: "text-forest-700 bg-forest-50 ring-forest-600/15",
          },
          {
            title: "Events today",
            value: String(auditLog.length),
            note: `${blocked} blocked`,
            icon: CheckCircle2,
            tone: "text-info-600 bg-info-50 ring-info-500/15",
          },
          {
            title: "Retention",
            value: "7 years",
            note: "WORM storage",
            icon: ScrollText,
            tone: "text-warn-700 bg-warn-50 ring-warn-500/20",
          },
        ].map(({ title, value, note, icon: Icon, tone }) => (
          <Card key={title} className="flex items-center gap-3.5 px-5 py-4">
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset ${tone}`}>
              <Icon className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                {title}
              </p>
              <p className="tabular text-[19px] font-semibold leading-tight text-ink-900">{value}</p>
            </div>
            <p className="ml-auto text-right text-[11px] text-ink-400">{note}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-5 overflow-hidden">
        <CardHeader
          icon={ShieldAlert}
          title="Event log"
          description={`${visible.length} recorded event${visible.length === 1 ? "" : "s"} in this view`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {["all", "success", "blocked"].map((option) => (
                <FilterChip
                  key={option}
                  active={outcome === option}
                  onClick={() => setOutcome(option)}
                >
                  {option === "all" ? "All" : option === "success" ? "Successful" : "Blocked"}
                </FilterChip>
              ))}
              <SearchInput
                className="w-full sm:w-52"
                placeholder="Search events"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search audit events"
              />
            </div>
          }
        />
        <DataTable
          caption="Audit event log"
          rows={visible}
          getRowKey={(row) => row.at + row.action}
          columns={[
            {
              key: "at",
              header: "When",
              render: (row) => (
                <div className="whitespace-nowrap">
                  <p className="tabular text-[12.5px] font-semibold text-ink-800">
                    {formatDateTime(row.at).split(",")[1]}
                  </p>
                  <p className="text-[11px] text-ink-400">{formatDate(row.at)}</p>
                </div>
              ),
            },
            {
              key: "user",
              header: "Who",
              render: (row) => (
                <div>
                  <p className="text-[12.5px] font-medium text-ink-900">{row.user}</p>
                  <p className="text-[11px] text-ink-400">{row.role}</p>
                </div>
              ),
            },
            {
              key: "action",
              header: "Event",
              render: (row) => (
                <Badge tone={actionTone(row.action)}>{row.action}</Badge>
              ),
            },
            {
              key: "target",
              header: "Object",
              className: "hidden md:table-cell",
              render: (row) => (
                <span className="tabular font-mono text-[11.5px] text-ink-600">{row.target}</span>
              ),
            },
            {
              key: "ip",
              header: "Origin",
              align: "right",
              className: "hidden lg:table-cell",
              render: (row) => (
                <span className="tabular font-mono text-[11.5px] text-ink-500">{row.ip}</span>
              ),
            },
            {
              key: "outcome",
              header: "Outcome",
              align: "right",
              render: (row) => (
                <Badge tone={row.outcome === "Blocked" ? "danger" : "success"} dot={false}>
                  {row.outcome}
                </Badge>
              ),
            },
          ]}
          empty={
            <p className="text-[13px] text-ink-400">No events match the current filter.</p>
          }
        />
        <CardFooter>
          <p className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            Entries cannot be edited or removed by any user, including administrators.
          </p>
          <p className="tabular text-[11.5px] text-ink-400">
            Session: {user?.name ?? "—"}
          </p>
        </CardFooter>
      </Card>

      <Card className="mt-5">
        <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-warn-50 text-warn-700 ring-1 ring-inset ring-warn-500/20">
            <ShieldAlert className="h-4 w-4" strokeWidth={1.9} />
          </span>
          <div className="text-[12.5px] leading-relaxed text-ink-600">
            <p className="font-semibold text-ink-900">Handling a blocked attempt</p>
            <p className="mt-1">
              Do not contact the address directly. Forward the event reference to the
              ICT Security Unit at{" "}
              <a className="font-medium text-forest-700 underline-offset-2 hover:underline" href="mailto:security@mict.gov.zw">
                security@mict.gov.zw
              </a>{" "}
              and log a case. Repeated failures from the same origin are escalated
              automatically after the third attempt.
            </p>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
