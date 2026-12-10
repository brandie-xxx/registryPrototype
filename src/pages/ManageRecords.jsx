import { useState } from "react";
import {
  Archive,
  ArchiveRestore,
  BadgeCheck,
  BookMarked,
  CircleCheck,
  Ellipsis,
  FilePlus2,
  FileSearch,
  FileText,
  Lock,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { formatDate, records as seedRecords } from "../data/registry";
import { ScreenHeader } from "../components/CoatOfArms";
import Badge, { StatusBadge } from "../components/Badge";
import Button from "../components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "../components/Card";
import DataTable from "../components/DataTable";
import { Field, SearchInput, Select, TextInput } from "../components/Input";
import Modal from "../components/Modal";
import Timeline from "../components/Timeline";

const SHELVES = [
  "Registry Vault A · Shelf 1",
  "Registry Vault A · Shelf 2",
  "Registry Vault B · Shelf 4",
  "Registry Vault B · Shelf 5",
];

export default function ManageRecords({ onNavigate, readOnly }) {
  const [list, setList] = useState(() =>
    seedRecords.map((record) => ({
      ...record,
      registerStatus:
        record.status === "Overdue"
          ? "Available"
          : record.status === "On loan"
            ? "On loan"
            : "Available",
    })),
  );
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  const [pendingArchive, setPendingArchive] = useState(null);

  const [form, setForm] = useState({
    title: "",
    category: "Policy",
    classification: "Internal",
    shelf: SHELVES[0],
  });

  const set = (key) => (event) =>
    setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const filtered = list.filter((record) => {
    const matchesQuery =
      !query ||
      record.id.toLowerCase().includes(query.toLowerCase()) ||
      record.title.toLowerCase().includes(query.toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "available" && record.registerStatus === "Available") ||
      (statusFilter === "on-loan" && record.registerStatus === "On loan") ||
      (statusFilter === "archived" && record.registerStatus === "Archived");
    return matchesQuery && matchesStatus;
  });

  const handleRegister = (event) => {
    event.preventDefault();
    if (!form.title.trim()) return;
    const nextId = `MICT-EDMS-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const entry = {
      id: nextId,
      title: form.title.trim(),
      category: form.category,
      classification: form.classification,
      status: "Available",
      registerStatus: "Available",
      shelf: form.shelf,
      handledBy: "T. F. Moyo",
      updatedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      pages: 0,
      holder: null,
    };
    setList((prev) => [entry, ...prev]);
    setForm((prev) => ({ ...prev, title: "" }));
    setNotice(`${nextId} has been registered and shelved at ${form.shelf}.`);
  };

  const archive = () => {
    setList((prev) =>
      prev.map((record) =>
        record.id === pendingArchive
          ? { ...record, registerStatus: "Archived", status: "Archived" }
          : record,
      ),
    );
    setNotice(`${pendingArchive} has been moved to the closed registry.`);
    setPendingArchive(null);
  };

  const counts = {
    total: list.length,
    available: list.filter((r) => r.registerStatus === "Available").length,
    loan: list.filter((r) => r.registerStatus === "On loan").length,
    archived: list.filter((r) => r.registerStatus === "Archived").length,
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ScreenHeader
        eyebrow="Records desk"
        title="Record register"
        description="The authoritative catalogue of every part-file and volume held by the Ministry."
        meta={
          <>
            <Badge tone="neutral" size="sm">
              <Lock className="h-3 w-3" strokeWidth={2.2} /> Immutable ledger
            </Badge>
            <span className="tabular text-[11.5px] font-medium text-ink-500">
              {counts.total} entries · {counts.available} on the shelf
            </span>
          </>
        }
        actions={
          <Button variant="ghost" onClick={() => onNavigate("dashboard")}>
            Back to overview
          </Button>
        }
      />

      {notice ? (
        <div
          role="status"
          className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-forest-600/20 bg-forest-50 px-4 py-2.5 text-[12.5px] font-medium text-forest-700"
        >
          <span className="flex items-center gap-2">
            <CircleCheck className="h-4 w-4" strokeWidth={2.2} />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-[11.5px] font-semibold text-forest-700/70 hover:text-forest-800"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        {/* Register form ------------------------------------------------- */}
        {!readOnly ? (
          <Card className="self-start overflow-hidden lg:sticky lg:top-20">
            <CardHeader
              icon={FilePlus2}
              title="Register a file"
              description="Add a new physical folder to the register."
            />
            <form onSubmit={handleRegister}>
              <CardBody className="space-y-4">
                <Field label="Document title" htmlFor="reg-title" required>
                  <TextInput
                    id="reg-title"
                    value={form.title}
                    onChange={set("title")}
                    placeholder="e.g. Spectrum Licensing Review"
                    required
                  />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Category" htmlFor="reg-category">
                    <Select id="reg-category" value={form.category} onChange={set("category")}>
                      {["Policy", "Procurement", "Audit", "Technical", "Administrative", "Correspondence"].map(
                        (option) => (
                          <option key={option}>{option}</option>
                        ),
                      )}
                    </Select>
                  </Field>
                  <Field label="Classification" htmlFor="reg-classification">
                    <Select
                      id="reg-classification"
                      value={form.classification}
                      onChange={set("classification")}
                    >
                      {["Open", "Internal", "Restricted", "Confidential"].map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="Shelf" htmlFor="reg-shelf">
                  <Select id="reg-shelf" value={form.shelf} onChange={set("shelf")}>
                    {SHELVES.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </Select>
                </Field>

                <div className="rounded-lg bg-paper-raised px-3 py-2.5 ring-1 ring-inset ring-paper-line">
                  <p className="tabular text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                    Assigned on save
                  </p>
                  <p className="mt-1 truncate font-mono text-[12.5px] text-ink-700">
                    MICT-EDMS-2026-••••
                  </p>
                </div>
              </CardBody>
              <CardFooter>
                <Button type="submit" variant="primary" fullWidth icon={BadgeCheck}>
                  Commit to register
                </Button>
              </CardFooter>
            </form>
          </Card>
        ) : null}

        {/* Ledger -------------------------------------------------------- */}
        <Card className="min-w-0 overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-paper-line px-5 py-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gold-100 text-warn-700 ring-1 ring-inset ring-gold-500/25">
                <BookMarked className="h-4 w-4" strokeWidth={1.8} />
              </span>
              <div>
                <h2 className="text-[15px] font-semibold text-ink-900">Immutable register</h2>
                <p className="text-[12px] text-ink-400">
                  {counts.available} available · {counts.loan} on loan · {counts.archived} archived
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput
                className="w-full sm:w-56"
                placeholder="Search register"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search register"
              />
              <Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter by status"
                className="w-full sm:w-40"
              >
                <option value="all">All statuses</option>
                <option value="available">Available</option>
                <option value="on-loan">On loan</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
          </div>

          <DataTable
            caption="Immutable register"
            rows={filtered}
            getRowKey={(row) => row.id}
            onRowClick={setSelected}
            rowClassName={(row) => (row.registerStatus === "Archived" ? "opacity-60" : "")}
            columns={[
              {
                key: "record",
                header: "Tracking ID / title",
                className: "min-w-[200px]",
                render: (row) => (
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-white text-ink-400 ring-1 ring-inset ring-paper-line">
                      <FileText className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="tabular whitespace-nowrap font-semibold text-ink-900">{row.id}</p>
                      <p className="mt-0.5 max-w-[320px] truncate text-[12px] text-ink-400">
                        {row.title}
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                key: "classification",
                header: "Class",
                className: "hidden md:table-cell",
                render: (row) => <StatusBadge status={row.classification} />,
              },
              {
                key: "shelf",
                header: "Shelf",
                className: "hidden 2xl:table-cell",
                render: (row) => (
                  <span className="flex items-center gap-1.5 whitespace-nowrap text-[12px] text-ink-500">
                    <MapPin className="h-3 w-3 text-ink-300" />
                    {row.shelf}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.registerStatus} />,
              },
              {
                key: "actions",
                header: "",
                align: "right",
                render: (row) => (
                  <div
                    className="flex items-center justify-end gap-1.5"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {!readOnly && row.registerStatus === "Available" ? (
                      <>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={Archive}
                          onClick={() => {
                    setSelected(null);
                    setPendingArchive(row.id);
                  }}
                          aria-label={`Archive ${row.id}`}
                        >
                          <span className="hidden xl:inline">Archive</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelected(row)}
                          aria-label={`Open ${row.id}`}
                          className="text-ink-400"
                        >
                          <Ellipsis className="h-4 w-4" />
                        </Button>
                      </>
                    ) : row.registerStatus === "Archived" ? (
                      <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink-400">
                        <ArchiveRestore className="h-3.5 w-3.5" /> Closed
                      </span>
                    ) : null}
                  </div>
                ),
              },
            ]}
            empty={
              <div className="mx-auto max-w-xs">
                <FileSearch className="mx-auto h-7 w-7 text-ink-200" strokeWidth={1.6} />
                <p className="mt-2 text-[13px] font-semibold text-ink-700">No records match</p>
                <p className="mt-1 text-[12px] text-ink-400">
                  Check the tracking ID or clear the status filter.
                </p>
              </div>
            }
          />
          <CardFooter>
            <p className="tabular text-[11.5px] text-ink-400">
              Showing {filtered.length} of {list.length}
            </p>
            <p className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Entries are append-only
            </p>
          </CardFooter>
        </Card>
      </div>

      {/* Lifecycle modal ------------------------------------------------- */}
      {selected ? (
        <Modal
          size="lg"
          onClose={() => setSelected(null)}
          eyebrow="Record profile"
          title={selected.id}
          description={selected.title}
          icon={ShieldCheck}
          footer={
            <>
              <Button variant="ghost" onClick={() => setSelected(null)}>
                Close
              </Button>
              <Button variant="secondary" icon={Archive}>
                Export chain of custody
              </Button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-paper-line bg-paper-line sm:grid-cols-3">
            {[
              ["Status", selected.status],
              ["Classification", selected.classification],
              ["Category", selected.category],
              ["Shelf", selected.shelf],
              ["Handled by", selected.handledBy],
              ["Last movement", formatDate(selected.updatedAt)],
            ].map(([label, value]) => (
              <div key={label} className="bg-white px-3.5 py-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                  {label}
                </p>
                <p className="mt-0.5 truncate text-[12.5px] font-medium text-ink-800">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <Timeline
              events={[
                {
                  key: "now",
                  tone: "forest",
                  icon: CircleCheck,
                  meta: "Current",
                  title: `${selected.status} — ${selected.shelf}`,
                  description: selected.holder
                    ? `Held by ${selected.holder.entity} (${selected.holder.name}).`
                    : "On the shelf and available for issue.",
                },
                {
                  key: "prev",
                  tone: "ink",
                  icon: Archive,
                  meta: formatDate(selected.updatedAt),
                  title: "Last movement recorded",
                  description: `Recorded by ${selected.handledBy}.`,
                },
                {
                  key: "origin",
                  tone: "muted",
                  icon: FilePlus2,
                  meta: formatDate(selected.createdAt),
                  title: "Record created",
                  description: "Physical folder logged into the registry.",
                },
              ]}
            />
          </div>
        </Modal>
      ) : null}

      {/* Archive confirmation -------------------------------------------- */}
      {pendingArchive ? (
        <Modal
          tone="danger"
          size="sm"
          icon={Archive}
          eyebrow="Archive record"
          title="Move this file to the closed registry?"
          description={`${pendingArchive} will be removed from the active shelf. The ledger entry remains.`}
          onClose={() => setPendingArchive(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPendingArchive(null)}>
                Keep on shelf
              </Button>
              <Button variant="ink" onClick={archive}>
                Archive record
              </Button>
            </>
          }
        >
          <ul className="space-y-2 text-[12.5px] leading-relaxed text-ink-600">
            <li className="flex gap-2">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              The folder moves to Vault C for closed files.
            </li>
            <li className="flex gap-2">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              The audit trail is preserved and remains searchable.
            </li>
            <li className="flex gap-2">
              <CircleCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-forest-600" />
              Disposal still needs the Registrar&rsquo;s countersignature.
            </li>
          </ul>
        </Modal>
      ) : null}
    </div>
  );
}
