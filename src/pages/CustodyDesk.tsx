import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarClock,
  Check,
  CircleCheck,
  Clock3,
  FileCheck2,
  LogIn,
  LogOut,
  MapPin,
  PackageOpen,
  Printer,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ApiError, records } from "../lib/api";
import type { Holder, RegistryRecord } from "../lib/types";
import { useResource } from "../lib/useResource";
import { daysUntil, formatDate, formatDateTime } from "../data/registry";
import { ErrorState, Loading, Spinner } from "../components/States";
import { ScreenHeader } from "../components/CoatOfArms";
import PageFrame from "../components/PageFrame";
import Badge, { StatusBadge } from "../components/Badge";
import Button from "../components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "../components/Card";
import FormSection from "../components/FormSection";
import { Field, SearchInput, Select, TextArea, TextInput } from "../components/Input";
import Timeline from "../components/Timeline";

const SHELVES = [
  "Registry Vault A · Shelf 1",
  "Registry Vault A · Shelf 2",
  "Registry Vault A · Shelf 3",
  "Registry Vault B · Shelf 4",
  "Registry Vault B · Shelf 5",
];

const CONDITIONS: [ReturnCondition, string][] = [
  ["Verified intact", "All folios present, seals unbroken"],
  ["Minor wear", "Folder jacket needs replacing"],
  ["Discrepancy", "Folios missing — flag for audit"],
];

function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

/* -------------------------------------------------------------------------- */

function RecordBanner({ record }: { record: RegistryRecord }) {
  const due = record.holder ? daysUntil(record.holder.dueAt) : null;
  const overdue = record.status === "Overdue" || (due !== null && due < 0);

  return (
    <Card
      className={cx(
        "overflow-hidden",
        overdue ? "border-danger-500/35" : "border-line-strong",
      )}
    >
      <div
        className={cx(
          "flex flex-wrap items-center justify-between gap-3 px-5 py-3.5",
          overdue ? "bg-danger-50" : "bg-surface-raised border-b border-line",
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <PackageOpen
            className={cx("h-4 w-4 shrink-0", overdue ? "text-danger-600" : "text-fg-subtle")}
            strokeWidth={1.9}
          />
          <span className="tabular whitespace-nowrap font-mono text-[13px] font-medium text-fg">
            {record.id}
          </span>
          <StatusBadge status={record.status === "Overdue" ? "Overdue" : record.status} />
        </div>
      </div>

      <CardBody className="pt-4">
        <h2 className="font-serif text-[21px] font-semibold leading-snug text-fg">
          {record.title}
        </h2>

        <dl className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3">
          <div className="bg-surface px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
              Class · category
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-fg">
              {record.classification} · {record.category}
            </dd>
          </div>
          <div className="bg-surface px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
              {record.holder ? "Custody" : "Shelf"}
            </dt>
            <dd className="mt-1 flex items-center gap-1.5 text-[13px] font-medium text-fg">
              {record.holder ? (
                <>
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-fg-subtle/80" />
                  <span className="truncate">{record.holder.entity}</span>
                </>
              ) : (
                <>
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-forest-600" />
                  <span className="truncate">{record.shelf}</span>
                </>
              )}
            </dd>
          </div>
          <div className="bg-surface px-4 py-3">
            <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
              {record.holder ? "Return due" : "Folios"}
            </dt>
            <dd
              className={cx(
                "mt-1 flex items-center gap-1.5 text-[13px] font-medium",
                overdue ? "text-danger-600" : "text-fg",
              )}
            >
              {record.holder ? (
                <>
                  <CalendarClock className="h-3.5 w-3.5 shrink-0" />
                  {formatDate(record.holder.dueAt)}
                  <span className={cx("text-[11.5px] font-normal", overdue ? "text-danger-500" : "text-fg-subtle")}>
                    {overdue && due !== null ? `· ${Math.abs(due)} days late` : "· on time"}
                  </span>
                </>
              ) : (
                `${record.pages} folios logged`
              )}
            </dd>
          </div>
        </dl>

        {record.holder ? (
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-lg bg-surface-raised px-4 py-2.5 text-[12px] text-fg-muted ring-1 ring-inset ring-line">
            <span>
              <span className="text-fg-subtle">Held by </span>
              <span className="font-medium text-fg">{record.holder.name}</span>
            </span>
            <span>
              <span className="text-fg-subtle">Issued </span>
              <span className="font-medium text-fg">{formatDate(record.holder.issuedAt)}</span>
            </span>
            <span className="tabular font-mono text-[11.5px] text-fg-muted">
              {record.holder.contact}
            </span>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */

interface CustodyDeskProps {
  onNavigate: (key: string) => void;
  readOnly?: boolean;
}

type ReturnCondition = "Verified intact" | "Minor wear" | "Discrepancy";

type Receipt = {
  kind: "issue" | "return";
  reference: string;
  at: string;
  lines: [string, string][];
};

export default function CustodyDesk({ onNavigate, readOnly }: CustodyDeskProps) {
  const { data, loading, error, reload } = useResource("custody", () => records.list());
  const files = data ?? [];
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [mode, setMode] = useState<"issue" | "receive" | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  const [issueForm, setIssueForm] = useState({
    entity: "",
    name: "",
    contact: "",
    due: inDays(14),
    sealed: true,
    notes: "Folder intact, folio count verified at the desk.",
  });

  const [returnForm, setReturnForm] = useState<{ condition: ReturnCondition; shelf: string; notes: string }>({
    condition: "Verified intact",
    shelf: SHELVES[0],
    notes: "",
  });

  const active = files.find((file) => file.id === activeId) ?? null;

  const set = <T,>(setter: React.Dispatch<React.SetStateAction<T>>) =>
  (key: keyof T) =>
  (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setter((prev) => ({ ...prev, [key]: event.target.value }));

  const locate = async (value: string) => {
    const term = value.trim();
    if (!term) return;
    setQuery(value);
    setSearching(true);
    setNotFound(false);
    setActionError("");
    try {
      // Exact ID first, then the register's own title search.
      let found = files.find(
        (file) => file.id.toLowerCase() === term.toLowerCase(),
      );
      if (!found) {
        const matches = await records.list({ q: term });
        found =
          matches.find((file) => file.id.toLowerCase() === term.toLowerCase()) ??
          matches[0];
      }
      if (found) {
        setActiveId(found.id);
        setMode(null);
        setReceipt(null);
      } else {
        setActiveId(null);
        setNotFound(true);
      }
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Lookup failed.");
    } finally {
      setSearching(false);
    }
  };

  const resetDesk = () => {
    setQuery("");
    setActiveId(null);
    setMode(null);
    setReceipt(null);
    setNotFound(false);
    setIssueForm({
      entity: "",
      name: "",
      contact: "",
      due: inDays(14),
      sealed: true,
      notes: "Folder intact, folio count verified at the desk.",
    });
    setReturnForm({ condition: CONDITIONS[0][0], shelf: SHELVES[0], notes: "" });
  };

  const confirmIssue = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    setBusy(true);
    setActionError("");
    try {
      const result = await records.issue(active.id, {
        entity: issueForm.entity,
        name: issueForm.name,
        contact: issueForm.contact,
        due: issueForm.due,
        sealed: issueForm.sealed,
        notes: issueForm.notes,
      });
      setReceipt({
        kind: "issue",
        reference: result.reference,
        at: result.at,
        lines: [
          ["Record", `${active.id} — ${active.title}`],
          ["Issued to", `${issueForm.name}, ${issueForm.entity}`],
          ["Return due", formatDate(issueForm.due)],
          ["Handover", issueForm.sealed ? "Sealed jacket · folio count signed" : "Open jacket"],
        ],
      });
      setMode(null);
      reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "The issue could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  const confirmReturn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!active) return;
    const prior: Holder | null = active.holder;
    const discrepancy = returnForm.condition === "Discrepancy";
    setBusy(true);
    setActionError("");
    try {
      const result = await records.receive(active.id, {
        condition: returnForm.condition,
        shelf: returnForm.shelf,
        notes: returnForm.notes,
      });
      setReceipt({
        kind: "return",
        reference: result.reference,
        at: result.at,
        lines: [
          ["Record", `${active.id} — ${active.title}`],
          ["Received from", prior ? `${prior.name}, ${prior.entity}` : "Registry counter"],
          ["Condition", returnForm.condition],
          [discrepancy ? "Held at" : "Shelved at", discrepancy ? "Desk · audit flag" : returnForm.shelf],
          ...(discrepancy
            ? ([
                ["Escalation", "Flagged for audit — folio count does not reconcile"],
              ] as [string, string][])
            : []),
        ],
      });
      setMode(null);
      reload();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "The return could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <PageFrame>
        <Loading rows={5} label="Opening the custody desk" />
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <ScreenHeader
        eyebrow="Records desk"
        title="Custody desk"
        description="Scan a folder to see who holds it, issue it on loan, or record its return to the shelf."
        meta={
          <>
            <Badge tone="neutral" size="sm">
              Counter 1 · open
            </Badge>
            <span className="text-[11.5px] font-medium text-fg-muted">
              {files.filter((file) => file.holder).length} folders in custody ·{" "}
              {files.filter((file) => file.status === "Overdue").length} overdue
            </span>
          </>
        }
        actions={
          <>
            <Button variant="ghost" onClick={() => onNavigate("dashboard")}>
              Back to overview
            </Button>
            {active ? (
              <Button variant="secondary" icon={RotateCcw} onClick={resetDesk}>
                Clear desk
              </Button>
            ) : null}
          </>
        }
      />

      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {actionError ? (
        <p role="alert" className="mt-4 rounded-lg bg-danger-50 px-3.5 py-2.5 text-[12.5px] font-medium text-danger-700 ring-1 ring-inset ring-danger-500/20">
          {actionError}
        </p>
      ) : null}

      {/* Scan / identify -------------------------------------------------- */}
      <Card className="mt-7">
        <CardBody className="py-4">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              locate(query);
            }}
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <Field
              label="Scan the barcode or type the tracking ID"
              htmlFor="desk-query"
              className="flex-1"
            >
              <div className="relative">
                <ScanLine className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-subtle/80" strokeWidth={1.9} />
                <TextInput
                  id="desk-query"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="ICT-REG-2026-8901"
                  className="h-10 pl-9 font-mono text-[13px]"
                  autoFocus
                />
              </div>
            </Field>
            <Button
              type="submit"
              variant="primary"
              size="md"
              icon={searching ? Spinner : ScanLine}
              className="h-10 sm:mb-0"
              disabled={searching}
            >
              {searching ? "Looking up" : "Identify folder"}
            </Button>
          </form>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-fg-subtle">
              At the counter
            </span>
            {files.slice(0, 4).map((file) => (
              <button
                key={file.id}
                type="button"
                onClick={() => locate(file.id)}
                className={cx(
                  "tabular rounded-full border px-2.5 py-1 font-mono text-[11px] font-medium transition",
                  activeId === file.id
                    ? "border-ink-900 bg-fg text-paper-raised"
                    : "border-line-strong bg-surface text-fg-muted hover:border-fg-subtle/50 hover:text-fg",
                )}
              >
                {file.id.slice(-4)}
                <span
                  className={cx(
                    "ml-1.5 font-sans text-[10.5px] font-normal",
                    activeId === file.id ? "text-paper-raised/70" : "text-fg-subtle",
                  )}
                >
                  {file.status}
                </span>
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      {notFound ? (
        <Card className="mt-5 border-danger-500/30">
          <CardBody className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger-50 text-danger-600 ring-1 ring-inset ring-danger-500/20">
              <TriangleAlert className="h-4 w-4" strokeWidth={2} />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-fg">
                No folder matches “{query}”
              </p>
              <p className="mt-0.5 text-[12.5px] text-fg-muted">
                Check the label on the jacket. If the ID is right and nothing appears,
                the folder may not have been registered — send the officer to intake.
              </p>
            </div>
          </CardBody>
        </Card>
      ) : null}

      {active ? (
        <div className="mt-5 space-y-5">
          <RecordBanner record={active} />

          {/* Actions ------------------------------------------------------ */}
          {readOnly ? (
            <p className="rounded-lg border border-line bg-surface px-4 py-3 text-[12.5px] text-fg-muted">
              <span className="font-semibold text-fg">Oversight mode.</span> You can
              inspect custody, but issuing and receiving stay with the registry desk.
            </p>
          ) : !mode && !receipt ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              {active.holder ? (
                <Button
                  variant="ink"
                  size="lg"
                  fullWidth
                  icon={LogIn}
                  iconRight={ArrowRight}
                  onClick={() => setMode("receive")}
                >
                  Receive return
                </Button>
              ) : (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  icon={LogOut}
                  iconRight={ArrowRight}
                  onClick={() => setMode("issue")}
                >
                  Issue on loan
                </Button>
              )}
              <Button
                variant="secondary"
                size="lg"
                icon={FileCheck2}
                onClick={() => onNavigate("manage")}
              >
                Open in register
              </Button>
            </div>
          ) : null}

          {/* Issue -------------------------------------------------------- */}
          {mode === "issue" ? (
            <Card className="overflow-hidden">
              <CardHeader
                icon={LogOut}
                title="Issue the folder on loan"
                description="Record the receiving officer and when the folder is due back."
                actions={
                  <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setMode(null)}>
                    Back
                  </Button>
                }
              />
              <form onSubmit={confirmIssue}>
                <CardBody className="space-y-7">
                  <FormSection
                    step={1}
                    title="Receiving office"
                    description="The officer who signs for the folder is accountable for its return."
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="Ministry or office" htmlFor="issue-entity" required>
                        <TextInput
                          id="issue-entity"
                          value={issueForm.entity}
                          onChange={set(setIssueForm)("entity")}
                          placeholder="e.g. Ministry of Health and Child Care"
                          required
                        />
                      </Field>
                      <Field label="Receiving officer" htmlFor="issue-name" required>
                        <TextInput
                          id="issue-name"
                          value={issueForm.name}
                          onChange={set(setIssueForm)("name")}
                          placeholder="Full name"
                          required
                        />
                      </Field>
                      <Field label="Official email or staff number" htmlFor="issue-contact">
                        <TextInput
                          id="issue-contact"
                          value={issueForm.contact}
                          onChange={set(setIssueForm)("contact")}
                          placeholder="name@mict.gov.zw"
                        />
                      </Field>
                      <Field label="Return due" htmlFor="issue-due" required>
                        <TextInput
                          id="issue-due"
                          type="date"
                          value={issueForm.due}
                          onChange={set(setIssueForm)("due")}
                          className="tabular"
                          required
                        />
                      </Field>
                    </div>
                  </FormSection>

                  <FormSection step={2} title="Handover" description="What leaves the counter with the officer.">
                    <div className="space-y-4">
                      <label className="flex cursor-pointer items-start gap-2.5">
                        <input
                          type="checkbox"
                          checked={issueForm.sealed}
                          onChange={(event) =>
                            setIssueForm((prev) => ({ ...prev, sealed: event.target.checked }))
                          }
                          className="mt-0.5 h-4 w-4 shrink-0 accent-forest-600"
                        />
                        <span className="text-[13px] text-fg-muted">
                          <span className="font-medium">Seal the jacket</span>
                          <span className="mt-0.5 block text-[12px] text-fg-subtle">
                            Required for restricted and confidential folders. The folio
                            count is signed on the slip.
                          </span>
                        </span>
                      </label>
                      <Field label="Notes on handover" htmlFor="issue-notes">
                        <TextArea
                          id="issue-notes"
                          rows={2}
                          value={issueForm.notes}
                          onChange={set(setIssueForm)("notes")}
                        />
                      </Field>
                    </div>
                  </FormSection>
                </CardBody>
                <CardFooter className="justify-end">
                  <Button variant="ghost" onClick={() => setMode(null)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    icon={busy ? Spinner : ShieldCheck}
                    disabled={busy || !issueForm.entity.trim() || !issueForm.name.trim()}
                  >
                    {busy ? "Recording issue" : "Authorise issue"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          ) : null}

          {/* Return ------------------------------------------------------- */}
          {mode === "receive" ? (
            <Card className="overflow-hidden">
              <CardHeader
                icon={LogIn}
                title="Record the return"
                description="Check the folder against the folio count before it goes back on the shelf."
                actions={
                  <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => setMode(null)}>
                    Back
                  </Button>
                }
              />
              <form onSubmit={confirmReturn}>
                <CardBody className="space-y-7">
                  <FormSection step={1} title="Condition on return" description="A discrepancy is escalated, not shelved.">
                    <div className="grid grid-cols-1 gap-2">
                      {CONDITIONS.map(([value, detail]) => (
                        <label
                          key={value}
                          className={cx(
                            "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 transition",
                            returnForm.condition === value
                              ? "border-forest-600/40 bg-forest-50/60"
                              : "border-line hover:border-fg-subtle/50",
                          )}
                        >
                          <input
                            type="radio"
                            name="condition"
                            value={value}
                            checked={returnForm.condition === value}
                            onChange={set(setReturnForm)("condition")}
                            className="mt-0.5 h-4 w-4 accent-forest-600"
                          />
                          <span>
                            <span className="block text-[13px] font-medium text-fg">{value}</span>
                            <span className="block text-[11.5px] text-fg-subtle">{detail}</span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </FormSection>

                  <FormSection step={2} title="Shelving" description="Where the folder is filed once it returns.">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field label="Shelf" htmlFor="return-shelf">
                        <Select
                          id="return-shelf"
                          value={returnForm.shelf}
                          onChange={set(setReturnForm)("shelf")}
                        >
                          {SHELVES.map((shelf) => (
                            <option key={shelf}>{shelf}</option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Notes" htmlFor="return-notes">
                        <TextInput
                          id="return-notes"
                          value={returnForm.notes}
                          onChange={set(setReturnForm)("notes")}
                          placeholder="Optional"
                        />
                      </Field>
                    </div>
                  </FormSection>

                  {returnForm.condition === "Discrepancy" ? (
                    <div className="flex items-start gap-2.5 rounded-lg bg-warn-50 px-3.5 py-3 text-[12px] leading-relaxed text-warn-700 ring-1 ring-inset ring-warn-500/20">
                      <TriangleAlert className="mt-px h-4 w-4 shrink-0" strokeWidth={2} />
                      <p>
                        The folder will be held at the desk and flagged for audit. The
                        issuing officer is notified and the folder stays out of the vault
                        until the folios are reconciled.
                      </p>
                    </div>
                  ) : null}
                </CardBody>
                <CardFooter className="justify-end">
                  <Button variant="ghost" onClick={() => setMode(null)}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="ink" icon={busy ? Spinner : Check} disabled={busy}>
                    {busy ? "Recording return" : "Confirm return"}
                  </Button>
                </CardFooter>
              </form>
            </Card>
          ) : null}

          {/* Receipt ------------------------------------------------------ */}
          {receipt ? (
            <Card className="overflow-hidden">
              <div
                className={cx(
                  "border-b px-6 py-5",
                  receipt.kind === "issue"
                    ? "border-info-500/15 bg-info-50/70"
                    : "border-forest-600/15 bg-forest-50",
                )}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={cx(
                      "flex h-9 w-9 items-center justify-center rounded-full text-white",
                      receipt.kind === "issue" ? "bg-info-500" : "bg-forest-600",
                    )}
                  >
                    <CircleCheck className="h-4.5 w-4.5" strokeWidth={2.4} />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-fg-muted">
                      {receipt.reference} · {formatDateTime(receipt.at)}
                    </p>
                    <h2 className="font-serif text-[20px] font-semibold text-fg">
                      {receipt.kind === "issue" ? "Folder issued" : "Folder returned"}
                    </h2>
                  </div>
                </div>
              </div>
              <CardBody>
                <dl className="divide-y divide-paper-line rounded-lg border border-line">
                  {receipt.lines.map(([label, value]) => (
                    <div key={label} className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5">
                      <dt className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-fg-subtle">
                        {label}
                      </dt>
                      <dd className="text-[13px] font-medium text-fg">{value}</dd>
                    </div>
                  ))}
                </dl>

                <Timeline
                  className="mt-6"
                  events={[
                    {
                      key: "now",
                      tone: "forest",
                      icon: receipt.kind === "issue" ? LogOut : LogIn,
                      meta: "Just now",
                      title:
                        receipt.kind === "issue"
                          ? "Handed over at the counter"
                          : "Shelved after verification",
                      description: "Recorded by T. F. Moyo, Registry Administrator.",
                    },
                    {
                      key: "before",
                      tone: "muted",
                      icon: Clock3,
                      meta: "Before this transaction",
                      title:
                        receipt.kind === "issue"
                          ? `On the shelf at ${active.shelf}`
                          : `In the custody of the receiving office`,
                      description: receipt.kind === "issue" ? "Available for issue." : "Returned today.",
                    },
                  ]}
                />

                <div className="mt-6 flex flex-wrap gap-2">
                  <Button variant="secondary" icon={Printer}>
                    Print slip
                  </Button>
                  <Button variant="primary" icon={ScanLine} onClick={resetDesk}>
                    Scan next folder
                  </Button>
                </div>
              </CardBody>
            </Card>
          ) : null}
        </div>
      ) : !notFound ? (
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Card className="overflow-hidden">
            <CardHeader title="Folders in custody" description="Currently with departments or external ministries." />
            <ul className="divide-y divide-paper-line">
              {files
                .filter((file): file is RegistryRecord & { holder: Holder } => file.holder !== null)
                .map((file) => {
                  const due = daysUntil(file.holder.dueAt);
                  return (
                    <li key={file.id}>
                      <button
                        type="button"
                        onClick={() => locate(file.id)}
                        className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-surface-raised"
                      >
                        <span
                          className={cx(
                            "h-2 w-2 shrink-0 rounded-full",
                            due !== null && due < 0 ? "bg-danger-500" : "bg-warn-500",
                          )}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="tabular block font-mono text-[12px] font-medium text-fg">
                            {file.id}
                          </span>
                          <span className="block truncate text-[12px] text-fg-subtle">
                            {file.title} · {file.holder.entity}
                          </span>
                        </span>
                        <span
                          className={cx(
                            "shrink-0 text-right text-[11.5px] font-medium",
                            due !== null && due < 0 ? "text-danger-600" : "text-fg-muted",
                          )}
                        >
                          {due === null
                            ? "No return date"
                            : due < 0
                              ? `${Math.abs(due)} days late`
                              : `Due ${formatDate(file.holder.dueAt)}`}
                        </span>
                      </button>
                    </li>
                  );
                })}
            </ul>
          </Card>

          <aside className="space-y-5">
            <Card>
              <CardHeader title="On the shelf" description="Available for issue now." />
              <CardBody className="space-y-1.5 pt-4">
                {files
                  .filter((file) => !file.holder)
                  .map((file) => (
                    <button
                      key={file.id}
                      type="button"
                      onClick={() => locate(file.id)}
                      className="flex w-full items-start gap-2.5 rounded-md border border-transparent px-2 py-1.5 text-left hover:border-line hover:bg-surface-raised"
                    >
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
                      <span className="min-w-0">
                        <span className="tabular block font-mono text-[11.5px] font-medium text-fg">
                          {file.id}
                        </span>
                        <span className="block truncate text-[11.5px] text-fg-subtle">{file.shelf}</span>
                      </span>
                    </button>
                  ))}
                <SearchInput
                  className="mt-3"
                  placeholder="Look up any folder"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") locate(query);
                  }}
                  aria-label="Find a folder"
                />
              </CardBody>
            </Card>

            <div className="flex items-start gap-2.5 rounded-lg border border-line bg-surface px-3.5 py-3 text-[12px] leading-relaxed text-fg-muted">
              <ShieldCheck className="mt-px h-4 w-4 shrink-0 text-forest-600" strokeWidth={2} />
              <p>
                Every issue and return is entered in the ledger with the operator, the
                time and the folio count. Corrections are made by a new entry, never an
                edit.
              </p>
            </div>
          </aside>
        </div>
      ) : null}
    </PageFrame>
  );
}
