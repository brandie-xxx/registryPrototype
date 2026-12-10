import { useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  FileSearch,
  FileText,
  FolderOpen,
  History,
  Lock,
  LogOut,
  MapPin,
  Printer,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ApiError, dispatches as dispatchApi, records as recordsApi } from "../lib/api";
import { useResource } from "../lib/useResource";
import { formatDateTime } from "../data/registry";
import { Spinner } from "../components/States";
import { ScreenHeader } from "../components/CoatOfArms";
import Button from "../components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "../components/Card";
import FormSection from "../components/FormSection";
import {
  Field,
  SearchInput,
  Select,
  TextArea,
  TextInput,
} from "../components/Input";
import Timeline from "../components/Timeline";

const STAGES = [
  { key: "submission", label: "Submission" },
  { key: "routing", label: "Routing" },
  { key: "despatch", label: "Despatch" },
  { key: "receipt", label: "Read receipt" },
];

function Stepper({ current }) {
  const index = STAGES.findIndex((stage) => stage.key === current);
  return (
    <ol className="flex flex-wrap items-center gap-y-2">
      {STAGES.map((stage, i) => {
        const done = i < index;
        const active = i === index;
        return (
          <li key={stage.key} className="flex items-center">
            <span
              className={cx(
                "flex items-center gap-2 text-[12px] font-semibold",
                active ? "text-ink-900" : done ? "text-forest-700" : "text-ink-400",
              )}
              aria-current={active ? "step" : undefined}
            >
              <span
                className={cx(
                  "tabular flex h-5.5 w-5.5 items-center justify-center rounded-full text-[10.5px] ring-1 ring-inset",
                  active
                    ? "bg-ink-900 text-white ring-ink-900"
                    : done
                      ? "bg-forest-50 text-forest-700 ring-forest-600/25"
                      : "bg-white text-ink-400 ring-paper-line-strong",
                )}
              >
                {done ? <Check className="h-3 w-3" strokeWidth={3} /> : i + 1}
              </span>
              {stage.label}
            </span>
            {i < STAGES.length - 1 ? (
              <ChevronRight className="mx-2 h-3.5 w-3.5 text-ink-300" aria-hidden="true" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export default function IntakeWorkspace({ onNavigate }) {
  const [stage, setStage] = useState("submission");
  const [error, setError] = useState("");
  const [registered, setRegistered] = useState(null);

  const [form, setForm] = useState({
    title: "",
    category: "Administrative",
    classification: "Internal",
    priority: "Standard",
    pages: "",
    shelf: "Registry Vault A · Shelf 1",
    correspondent: "",
    notes: "",
    step1: "",
    step2: "",
    notify: true,
  });

  const set = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
  };

  const canRoute = form.title.trim().length > 3 && form.step1;

  const handleAdmin = (event) => {
    event.preventDefault();
    if (!canRoute) {
      setError("Give the record a title and at least one routing destination.");
      return;
    }
    setError("");
    setStage("despatch");
  };

  const [busy, setBusy] = useState(false);
  const { data: recent } = useResource("recent-records", () => recordsApi.list());

  const confirmDespatch = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await dispatchApi.despatch({
        title: form.title.trim(),
        category: form.category,
        classification: form.classification,
        priority: form.priority,
        summary: form.notes,
        pages: form.pages ? Number(form.pages) : null,
        shelf: form.shelf,
        first_step: form.step1,
        second_step: form.step2 || null,
        notes: form.notes,
      });
      setRegistered({
        trackingId: result.record.id,
        dispatchId: result.dispatch.id,
        at: new Date(result.dispatch.issuedAt),
        to: form.step1,
        shelf: form.shelf,
        pages: form.pages,
      });
      setStage("receipt");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "The despatch could not be recorded.",
      );
      setStage("routing");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setStage("submission");
    setRegistered(null);
    setForm({
      title: "",
      category: "Administrative",
      classification: "Internal",
      priority: "Standard",
      pages: "",
      shelf: "Registry Vault A · Shelf 1",
      correspondent: "",
      notes: "",
      step1: "",
      step2: "",
      notify: true,
    });
  };

  return (
    <div className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ScreenHeader
        eyebrow="Records desk"
        title="Intake & routing"
        description="Scan a document, classify it against the file plan, then route it down the approval chain."
        meta={
          <>
            <Stepper current={stage} />
          </>
        }
        actions={
          stage !== "submission" ? (
            <Button variant="secondary" icon={RotateCcw} onClick={reset}>
              Start another intake
            </Button>
          ) : (
            <Button variant="ghost" onClick={() => onNavigate("dashboard")}>
              Back to overview
            </Button>
          )
        }
      />

      <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-5">
          {stage === "submission" ? (
            <Card className="overflow-hidden">
              <CardHeader
                icon={ScanLine}
                title="Digitise a physical file"
                description="Use the plate scanner at the desk, or drop a PDF already prepared by the sending office."
              />
              <CardBody>
                <button
                  type="button"
                  onClick={() => setStage("routing")}
                  className="group flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-paper-line-strong bg-paper-raised px-6 py-12 text-center transition hover:border-forest-500/50 hover:bg-forest-50/40"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink-500 ring-1 ring-inset ring-paper-line-strong transition group-hover:text-forest-700 group-hover:ring-forest-600/25">
                    <ScanLine className="h-5 w-5" strokeWidth={1.7} />
                  </span>
                  <span className="mt-1 text-[14px] font-semibold text-ink-900">
                    Start a scan, or choose a file
                  </span>
                  <span className="text-[12px] text-ink-400">
                    PDF, TIFF or JPEG · up to 50 MB per file
                  </span>
                  <span className="mt-3 rounded-control border border-paper-line-strong bg-white px-3 py-1.5 text-[12px] font-semibold text-ink-700 shadow-card">
                    Open the scanner
                  </span>
                </button>

                <div className="mt-5 flex items-start gap-2.5 rounded-lg bg-info-50 px-3.5 py-3 text-[12px] leading-relaxed text-info-600 ring-1 ring-inset ring-info-500/15">
                  <ShieldCheck className="mt-px h-4 w-4 shrink-0" strokeWidth={2} />
                  <p>
                    Every page is hashed and time-stamped on capture. If a folio is
                    later replaced, the registry receives an alert.
                  </p>
                </div>
              </CardBody>
            </Card>
          ) : null}

          {stage === "routing" ? (
            <Card className="overflow-hidden">
              <CardHeader
                icon={FolderOpen}
                title="Classify the record"
                description="These details become the catalogue entry in the file plan."
                actions={
                  <span className="inline-flex items-center gap-1.5 rounded-control bg-paper-raised px-2.5 py-1 text-[11.5px] font-semibold text-ink-600 ring-1 ring-inset ring-paper-line">
                    <span className="h-1.5 w-1.5 rounded-full bg-forest-500" />
                    {form.pages ? `${form.pages} folios captured` : "Capture ready"}
                  </span>
                }
              />
              <form onSubmit={handleAdmin}>
                <CardBody className="space-y-7">
                  <FormSection
                    step={1}
                    title="Catalogue entry"
                    description="Record how the document should be found later."
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Field
                        label="Document title"
                        htmlFor="intake-title"
                        required
                        className="sm:col-span-2"
                      >
                        <TextInput
                          id="intake-title"
                          value={form.title}
                          onChange={set("title")}
                          placeholder="e.g. Q4 Departmental Hardware Audit Requirements"
                          required
                        />
                      </Field>
                      <Field label="Category" htmlFor="intake-category">
                        <Select id="intake-category" value={form.category} onChange={set("category")}>
                          {["Administrative", "Policy", "Procurement", "Audit", "Technical", "Correspondence"].map(
                            (option) => (
                              <option key={option}>{option}</option>
                            ),
                          )}
                        </Select>
                      </Field>
                      <Field
                        label="Classification"
                        htmlFor="intake-classification"
                        hint="Confidential needs a PIN to open"
                      >
                        <Select
                          id="intake-classification"
                          value={form.classification}
                          onChange={set("classification")}
                        >
                          {[
                            ["Open", "Open — public record"],
                            ["Internal", "Internal — Ministry staff"],
                            ["Restricted", "Restricted — named officers"],
                            ["Confidential", "Confidential — PIN required"],
                          ].map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </Select>
                      </Field>
                      <Field label="Correspondent" htmlFor="intake-from">
                        <TextInput
                          id="intake-from"
                          value={form.correspondent}
                          onChange={set("correspondent")}
                          placeholder="Originating office or officer"
                        />
                      </Field>
                      <Field label="Pages / folios" htmlFor="intake-pages">
                        <TextInput
                          id="intake-pages"
                          inputMode="numeric"
                          value={form.pages}
                          onChange={set("pages")}
                          placeholder="12"
                          className="tabular"
                        />
                      </Field>
                      <Field label="Shelf location" htmlFor="intake-shelf" className="sm:col-span-2">
                        <Select id="intake-shelf" value={form.shelf} onChange={set("shelf")}>
                          {[
                            "Registry Vault A · Shelf 1",
                            "Registry Vault A · Shelf 2",
                            "Registry Vault A · Shelf 3",
                            "Registry Vault B · Shelf 4",
                            "Registry Vault B · Shelf 5",
                          ].map((option) => (
                            <option key={option}>{option}</option>
                          ))}
                        </Select>
                      </Field>
                    </div>
                  </FormSection>

                  <FormSection
                    step={2}
                    title="Routing chain"
                    description="Each step must acknowledge the dispatch before it moves on."
                  >
                    <div className="space-y-2.5">
                      {[
                        ["step1", "1", "First destination", true],
                        ["step2", "2", "Then forward to (optional)", false],
                      ].map(([key, number, label, required]) => (
                        <div key={key} className="flex items-center gap-2.5">
                          <span className="tabular flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink-900/[0.05] text-[11.5px] font-semibold text-ink-600">
                            {number}
                          </span>
                          <Field label={label} htmlFor={`intake-${key}`} required={required} className="flex-1">
                            <Select
                              id={`intake-${key}`}
                              value={form[key]}
                              onChange={set(key)}
                              required={required}
                            >
                              <option value="" disabled>
                                Select a department or office…
                              </option>
                              {[
                                "Central Computing Services (Director)",
                                "Cybersecurity Division",
                                "Permanent Secretary Office",
                                "ICT Infrastructure Development & Management",
                                "ICT Applications Development & Management",
                                "Registry & Records Management",
                              ].map((option) => (
                                <option key={option}>{option}</option>
                              ))}
                            </Select>
                          </Field>
                        </div>
                      ))}
                      <p className="text-[11.5px] text-ink-400">
                        Adding a second step turns this dispatch into an approval chain.
                      </p>
                    </div>

                    <div className="mt-4">
                      <Field label="Priority" htmlFor="intake-priority">
                        <div className="flex flex-wrap gap-2">
                          {[
                            ["Standard", "Standard"],
                            ["Urgent", "Urgent — notify recipient immediately"],
                          ].map(([value, label]) => (
                            <button
                              key={value}
                              type="button"
                              onClick={() => setForm((prev) => ({ ...prev, priority: value }))}
                              aria-pressed={form.priority === value}
                              className={cx(
                                "rounded-control border px-3 py-1.5 text-[12.5px] font-semibold transition",
                                form.priority === value
                                  ? "border-ink-900 bg-ink-900 text-white"
                                  : "border-paper-line-strong bg-white text-ink-600 hover:border-ink-300",
                              )}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </Field>
                    </div>
                  </FormSection>

                  <FormSection step={3} title="Handling notes" description="Visible to every office in the chain.">
                    <TextArea
                      id="intake-notes"
                      value={form.notes}
                      onChange={set("notes")}
                      placeholder="e.g. Contains annexures; return the sealed jacket intact."
                    />
                  </FormSection>

                  {form.classification === "Confidential" ? (
                    <div className="flex items-start gap-2.5 rounded-lg bg-warn-50 px-3.5 py-3 text-[12px] leading-relaxed text-warn-700 ring-1 ring-inset ring-warn-500/20">
                      <Lock className="mt-px h-4 w-4 shrink-0" strokeWidth={2} />
                      <p>
                        <span className="font-semibold">Confidentiality lock is active.</span>{" "}
                        Recipients must enter their departmental PIN before the document
                        decrypts. Only the issuing officer can revoke the lock.
                      </p>
                    </div>
                  ) : null}

                  {error ? (
                    <p role="alert" className="text-[12px] font-medium text-danger-600">
                      {error}
                    </p>
                  ) : null}
                </CardBody>

                <CardFooter className="justify-end">
                  <Button variant="ghost" onClick={reset}>
                    Discard scan
                  </Button>
                  <Button type="submit" variant="primary" iconRight={ArrowRight} disabled={!canRoute}>
                    Review &amp; despatch
                  </Button>
                </CardFooter>
              </form>
            </Card>
          ) : null}

          {stage === "despatch" ? (
            <Card className="overflow-hidden">
              <CardHeader
                icon={BadgeCheck}
                title="Confirm the dispatch"
                description="This is the last moment to change the entry before it is entered in the ledger."
              />
              <CardBody className="space-y-5">
                <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-paper-line bg-paper-line sm:grid-cols-2">
                  {[
                    ["Document", form.title || "—"],
                    ["Category", form.category],
                    ["Classification", form.classification],
                    ["Priority", form.priority],
                    ["First destination", form.step1],
                    ["Forwarded to", form.step2 || "— (single step)"],
                    ["Shelf on return", form.shelf],
                    ["Correspondent", form.correspondent || "—"],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-white px-4 py-3">
                      <dt className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                        {label}
                      </dt>
                      <dd className="mt-1 text-[13px] font-medium text-ink-800">{value}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex items-start gap-2.5 rounded-lg bg-forest-50 px-3.5 py-3 text-[12px] leading-relaxed text-forest-700 ring-1 ring-inset ring-forest-600/15">
                  <ShieldCheck className="mt-px h-4 w-4 shrink-0" strokeWidth={2} />
                  <p>
                    Next step: the registry issues a tracking ID, the physical folder is
                    shelved here, and the receiving office is notified with its read receipt
                    pending.
                  </p>
                </div>
              </CardBody>
              <CardFooter className="justify-end">
                <Button variant="ghost" onClick={() => setStage("routing")}>
                  Back to details
                </Button>
                <Button
                  variant="ink"
                  icon={busy ? Spinner : FileText}
                  onClick={confirmDespatch}
                  disabled={busy}
                >
                  {busy ? "Recording despatch" : "Despatch document"}
                </Button>
              </CardFooter>
            </Card>
          ) : null}

          {stage === "receipt" && registered ? (
            <Card className="overflow-hidden">
              <div className="border-b border-forest-600/15 bg-forest-50 px-6 py-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-600 text-white">
                  <Check className="h-5 w-5" strokeWidth={2.4} />
                </span>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-forest-700">
                  Entered in the ledger
                </p>
                <h2 className="mt-1 font-serif text-[22px] font-semibold text-ink-900">
                  {form.title}
                </h2>
                <p className="mt-1 text-[13px] text-ink-500">
                  Dispatched {formatDateTime(registered.at.toISOString())} · despatch{" "}
                  <span className="tabular font-mono text-[12px]">{registered.dispatchId}</span>
                </p>
              </div>
              <CardBody>
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-paper-line bg-paper-raised px-4 py-3">
                  <div>
                    <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                      Tracking ID
                    </p>
                    <p className="tabular mt-0.5 font-mono text-[15px] font-medium text-ink-900">
                      {registered.trackingId}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" icon={Printer}>
                      Print slip
                    </Button>
                    <Button variant="primary" icon={ArrowRight} onClick={reset}>
                      New intake
                    </Button>
                  </div>
                </div>

                <Timeline
                  className="mt-6"
                  events={[
                    {
                      key: "despatch",
                      tone: "forest",
                      icon: LogOut,
                      meta: "Just now",
                      title: "Dispatched to the first destination",
                      description: `${registered.to} has a pending read receipt.`,
                    },
                    {
                      key: "shelved",
                      tone: "ink",
                      icon: MapPin,
                      meta: "Just now",
                      title: "Physical folder shelved",
                      description: `${registered.shelf} · ${registered.pages || "—"} folios logged.`,
                    },
                  ]}
                />
              </CardBody>
            </Card>
          ) : null}
        </div>

        {/* Side rail ------------------------------------------------------ */}
        <aside className="space-y-5">
          <Card className="overflow-hidden">
            <CardHeader title="Look up an existing record" icon={FileSearch} />
            <CardBody className="space-y-3 pt-4">
              <SearchInput placeholder="Tracking ID or title" aria-label="Look up record" />
              <div className="space-y-1.5">
                {(recent ?? []).slice(0, 3).map((record) => (
                  <div
                    key={record.id}
                    className="flex items-start gap-2.5 rounded-md border border-transparent px-2 py-1.5 hover:border-paper-line hover:bg-paper-raised"
                  >
                    <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300" />
                    <div className="min-w-0">
                      <p className="tabular truncate text-[12px] font-semibold text-ink-800">
                        {record.id}
                      </p>
                      <p className="truncate text-[11.5px] text-ink-400">{record.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader title="Standing rules" icon={History} />
            <CardBody className="space-y-3.5 pt-4 text-[12px] leading-relaxed text-ink-500">
              <p>
                <span className="font-semibold text-ink-800">File plan first.</span> A
                record must carry a category, a shelf and an owner before it can be
                routed.
              </p>
              <p>
                <span className="font-semibold text-ink-800">One folder, one holder.</span>{" "}
                If the issuing office holds the physical folder, issue it to them rather
                than registering a duplicate.
              </p>
              <p>
                <span className="font-semibold text-ink-800">Seal confidential files.</span>{" "}
                Confidential records leave the vault in a sealed jacket with a folio
                count on the slip.
              </p>
            </CardBody>
          </Card>

          <div className="flex items-start gap-2.5 rounded-lg border border-warn-500/25 bg-warn-50 px-3.5 py-3 text-[12px] leading-relaxed text-warn-700">
            <TriangleAlert className="mt-px h-4 w-4 shrink-0" strokeWidth={2} />
            <p>
              Scans are retained on the intake server for 24 hours. File the physical
              original before closing the scanner.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
