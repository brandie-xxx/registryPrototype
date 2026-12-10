import { useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Ellipsis,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Layers,
  Upload,
} from "lucide-react";
import { cx } from "../lib/cx";
import { ApiError, repository } from "../lib/api";
import { useResource } from "../lib/useResource";
import { formatDate } from "../data/registry";
import type { RepositoryDocument } from "../lib/types";
import { ErrorState, Loading, Spinner } from "../components/States";
import { ScreenHeader } from "../components/CoatOfArms";
import PageFrame from "../components/PageFrame";
import PageToolbar from "../components/PageToolbar";
import RowDensity from "../components/RowDensity";
import Button from "../components/Button";
import { Card, CardFooter, CardHeader } from "../components/Card";
import { FilterChip, Menu, MenuItem } from "../components/Controls";
import DataTable from "../components/DataTable";
import {
  Field,
  SearchInput,
  TextInput,
} from "../components/Input";
import Modal from "../components/Modal";

const FILE_LOOK = {
  PDF: {
    icon: FileText,
    tone: "bg-danger-50 text-danger-600 ring-danger-500/15",
  },
  XLSX: {
    icon: FileSpreadsheet,
    tone: "bg-forest-50 text-forest-700 ring-forest-600/15",
  },
};

function FileIcon({ type }: { type: string }) {
  const look = (FILE_LOOK as Record<string, (typeof FILE_LOOK)["PDF"] | undefined>)[type] ?? FILE_LOOK.PDF;
  const Icon = look.icon;
  return (
    <span
      className={cx(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 ring-inset",
        look.tone,
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={1.8} />
    </span>
  );
}

export default function DocumentRepository({ readOnly }: { readOnly?: boolean }) {
  const planRes = useResource("file-plan", () => repository.plan());
  const tree = planRes.data?.tree ?? {};
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [active, setActive] = useState<{ category: string; folder: string } | null>(null);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [modal, setModal] = useState<"folder" | "upload" | null>(null);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [fileError, setFileError] = useState("");

  const categoriesList = Object.keys(tree);
  const firstCategory = categoriesList[0] as string | undefined;
  const current: { category: string; folder: string } | null =
    active && tree[active.category]
      ? active
      : firstCategory
        ? {
            category: firstCategory,
            folder: Object.keys(tree[firstCategory] ?? {})[0] as string,
          }
        : null;

  const isExpanded = (category: string): boolean =>
    expanded[category] ?? category === current?.category;

  const docsRes = useResource(
    current ? `${current.category}|${current.folder}` : "none",
    () =>
      current
        ? repository.documents(current.category, current.folder)
        : Promise.resolve([]),
    { enabled: Boolean(current) },
  );
  const files = docsRes.data ?? [];
  const folders = current ? Object.keys(tree[current.category] ?? {}) : [];

  const totalDocuments = Object.values(tree).reduce(
    (total, category) => total + Object.values(category).reduce((sum, n) => sum + n, 0),
    0,
  );

  const visible = files.filter((doc) => {
    const matchesQuery =
      !query ||
      doc.title.toLowerCase().includes(query.toLowerCase()) ||
      doc.id.toLowerCase().includes(query.toLowerCase());
    const matchesType = typeFilter === "all" || doc.type === typeFilter;
    return matchesQuery && matchesType;
  });

  const toggleCategory = (category: string) =>
    setExpanded((prev) => ({ ...prev, [category]: !isExpanded(category) }));

  const openModal = (kind: "folder" | "upload") => {
    setDraft("");
    setFile(null);
    setActionError("");
    setFileError("");
    setModal(kind);
  };

  const refreshAll = () => {
    planRes.reload();
    docsRes.reload();
  };

  const submitNewFolder = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = draft.trim();
    if (!name || !current) return;
    setBusy(true);
    setActionError("");
    try {
      await repository.createFolder(current.category, name);
      setExpanded((prev) => ({ ...prev, [current.category]: true }));
      setActive({ category: current.category, folder: name });
      setModal(null);
      refreshAll();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "The folder could not be created.");
    } finally {
      setBusy(false);
    }
  };

  const submitUpload = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title || !current) return;
    setBusy(true);
    setActionError("");
    try {
      const data = new FormData();
      data.append("category", current.category);
      data.append("folder", current.folder);
      data.append("title", title);
      data.append("kind", file && /\.xlsx$/i.test(file.name) ? "XLSX" : "PDF");
      if (file) data.append("file", file);
      await repository.upload(data);
      setModal(null);
      refreshAll();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "The document could not be uploaded.");
    } finally {
      setBusy(false);
    }
  };

  const download = async (doc: RepositoryDocument) => {
    setFileError("");
    try {
      const response = await repository.download(doc.id);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = doc.title;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setFileError(err instanceof ApiError ? err.message : "The document could not be downloaded.");
    }
  };

  if (planRes.loading && !planRes.data) {
    return (
      <PageFrame>
        <Loading rows={5} label="Loading the file plan" />
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      <ScreenHeader
        eyebrow="Records desk"
        title="Document repository"
        description="The digital mirror of the physical file plan. Every folder here maps to a shelf in the vaults."
        meta={
          <>
            <span className="tabular text-[11.5px] font-medium text-fg-muted">
              {Object.keys(tree).length} categories
            </span>
            <span className="text-fg-subtle/80">·</span>
            <span className="tabular text-[11.5px] font-medium text-fg-muted">
              {totalDocuments} digital documents
            </span>
          </>
        }
        actions={
          !readOnly ? (
            <>
              <Button variant="secondary" icon={FolderPlus} onClick={() => openModal("folder")}>
                New folder
              </Button>
              <Button variant="primary" icon={Upload} onClick={() => openModal("upload")}>
                Upload document
              </Button>
            </>
          ) : null
        }
      />

      {planRes.error ? <ErrorState message={planRes.error} onRetry={planRes.reload} /> : null}
      {docsRes.error ? <ErrorState message={docsRes.error} onRetry={docsRes.reload} /> : null}
      {fileError ? (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-danger-50 px-3.5 py-2.5 text-[12.5px] font-medium text-danger-700 ring-1 ring-inset ring-danger-500/20"
        >
          {fileError}
        </p>
      ) : null}

      <PageToolbar
        left={
          <>
            <FolderOpen className="h-4 w-4 text-forest-600" strokeWidth={1.9} />
            <span className="min-w-0">
              <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-fg-subtle">
                {current?.category}
              </span>
              <span className="block truncate text-[13px] font-semibold text-fg">
                {current?.folder}
              </span>
            </span>
            <span className="tabular ml-1 hidden rounded-full bg-surface-hover px-2 py-0.5 text-[11px] text-fg-muted sm:inline">
              {visible.length} of {files.length}
            </span>
          </>
        }
        right={
          <>
            <SearchInput
              className="w-full sm:w-56"
              placeholder={`Search in ${current?.folder}`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Search documents"
            />
            <div className="flex items-center gap-1">
              {[
                { value: "all", label: "All" },
                { value: "PDF", label: "PDF" },
                { value: "XLSX", label: "Sheets" },
              ].map((option) => (
                <FilterChip
                  key={option.value}
                  active={typeFilter === option.value}
                  onClick={() => setTypeFilter(option.value)}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
            <RowDensity />
          </>
        }
      />

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[248px_minmax(0,1fr)]">
        {/* File plan ---------------------------------------------------- */}
        <aside>
          <Card className="overflow-hidden lg:sticky lg:top-20">
            <CardHeader
              icon={Layers}
              title="File plan"
              description="By originating office"
              className="px-4 py-3 [&_h2]:text-[14px]"
            />
            <nav aria-label="File plan" className="max-h-[62vh] overflow-y-auto p-2">
              {Object.keys(tree).map((category) => {
                const open = isExpanded(category);
                return (
                  <div key={category} className="mb-0.5">
                    <button
                      type="button"
                      onClick={() => toggleCategory(category)}
                      aria-expanded={open}
                      className="group flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[12.5px] font-semibold text-fg transition hover:bg-surface-raised"
                    >
                      {open ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      )}
                      <span className="truncate">{category}</span>
                      <span className="tabular ml-auto text-[10.5px] font-medium text-fg-subtle/80">
                        {Object.keys(tree[category]).length} folders
                      </span>
                    </button>
                    {open ? (
                      <ul className="ml-[15px] mt-0.5 space-y-0.5 border-l border-line pl-2">
                        {Object.keys(tree[category]).map((folder) => {
                          const isActive =
                            current?.category === category && current?.folder === folder;
                          return (
                            <li key={folder}>
                              <button
                                type="button"
                                onClick={() => setActive({ category, folder })}
                                aria-current={isActive ? "true" : undefined}
                                className={cx(
                                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition",
                                  isActive
                                    ? "bg-surface-hover font-semibold text-fg"
                                    : "text-fg-muted hover:bg-surface-raised hover:text-fg",
                                )}
                              >
                                {isActive ? (
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-forest-600" strokeWidth={1.9} />
                                ) : (
                                  <Folder className="h-3.5 w-3.5 shrink-0 text-fg-subtle/80" strokeWidth={1.9} />
                                )}
                                <span className="truncate">{folder}</span>
                                <span className="tabular ml-auto text-[10.5px] text-fg-subtle/80">
                                  {tree[category][folder]}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : null}
                  </div>
                );
              })}
            </nav>
            {!readOnly ? (
              <CardFooter className="justify-center">
                <Button variant="ghost" size="sm" icon={FolderPlus} onClick={() => openModal("folder")}>
                  Add folder to {current?.category.split(" ")[0]}…
                </Button>
              </CardFooter>
            ) : null}
          </Card>
        </aside>

        {/* Document list ------------------------------------------------ */}
        <section className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <DataTable
              caption={`Documents in ${current?.folder}`}
              rows={visible}
              getRowKey={(row) => row.id}
              columns={[
                {
                  key: "title",
                  header: "Document",
                  render: (row) => (
                    <div className="flex items-center gap-3">
                      <FileIcon type={row.type} />
                      <div className="min-w-0">
                        <p className="truncate font-medium text-fg">{row.title}</p>
                        <p className="tabular mt-0.5 font-mono text-[11px] text-fg-subtle">
                          {row.id} · {row.type}
                        </p>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "owner",
                  header: "Originating office",
                  className: "hidden md:table-cell",
                  render: (row) => (
                    <span className="text-[12.5px] text-fg-muted">{row.owner}</span>
                  ),
                },
                {
                  key: "date",
                  header: "Filed",
                  render: (row) => (
                    <span className="tabular whitespace-nowrap text-[12.5px] text-fg-muted">
                      {formatDate(row.date)}
                    </span>
                  ),
                },
                {
                  key: "size",
                  align: "right",
                  header: "Size",
                  render: (row) => (
                    <span className="tabular whitespace-nowrap text-[12px] text-fg-subtle">
                      {row.size}
                    </span>
                  ),
                },
                {
                  key: "actions",
                  header: "",
                  align: "right",
                  render: (row) => (
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Download ${row.title}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          download(row);
                        }}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Menu
                        trigger={
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-fg-subtle transition hover:bg-surface-hover hover:text-fg">
                            <Ellipsis className="h-4 w-4" />
                          </span>
                        }
                      >
                        <MenuItem icon={FileText}>View details</MenuItem>
                        <MenuItem icon={Download} onClick={() => download(row)}>
                          Download copy
                        </MenuItem>
                      </Menu>
                    </div>
                  ),
                },
              ]}
              empty={
                <div className="mx-auto max-w-xs">
                  <FolderOpen className="mx-auto h-7 w-7 text-fg-subtle/60" strokeWidth={1.6} />
                  <p className="mt-2 text-[13px] font-semibold text-fg-muted">
                    {files.length === 0 ? "This folder is empty" : "No documents match"}
                  </p>
                  <p className="mt-1 text-[12px] text-fg-subtle">
                    {files.length === 0
                      ? "Upload a scanned document or move one here from another folder."
                      : "Try a different search term or clear the type filter."}
                  </p>
                </div>
              }
            />
            <CardFooter>
              <p className="tabular text-[11.5px] text-fg-subtle">
                {visible.length} of {files.length} documents
              </p>
              <p className="text-[11.5px] text-fg-subtle">
                Retention: permanent · Advisory from National Archives
              </p>
            </CardFooter>
          </Card>

          {folders.length > 1 ? (
            <div
              className={
                folders.length > 2
                  ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
                  : "grid grid-cols-1 gap-4"
              }
            >
            {folders
              .filter((folder) => folder !== current?.folder)
              .slice(0, 2)
              .map((folder) => (
                <button
                  key={`${current?.category}-${folder}`}
                  type="button"
                  onClick={() =>
                    setActive({ category: current?.category ?? "", folder })
                  }
                  className="group rounded-card border border-line bg-surface p-4 text-left shadow-card transition hover:border-fg-subtle/50 hover:shadow-raised"
                >
                  <div className="flex items-center justify-between">
                    <Folder className="h-4.5 w-4.5 text-gold-500" strokeWidth={1.8} />
                    <ChevronRight className="h-4 w-4 text-fg-subtle/60 transition group-hover:translate-x-0.5 group-hover:text-fg-muted" />
                  </div>
                  <p className="mt-3 text-[13px] font-semibold text-fg">{folder}</p>
                  <p className="mt-0.5 text-[11.5px] text-fg-subtle">
                    {tree[current?.category ?? ""]?.[folder] ?? 0}{" "}
                    {(tree[current?.category ?? ""]?.[folder] ?? 0) === 1 ? "document" : "documents"} ·{" "}
                    {current?.category}
                  </p>
                </button>
              ))}
            </div>
          ) : null}
        </section>
      </div>

      {/* Modals --------------------------------------------------------- */}
      {modal === "folder" ? (
        <Modal
          title={`New folder in ${current?.category}`}
          description="Folders mirror the physical part-files kept on the shelf."
          icon={FolderPlus}
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => submitNewFolder(new Event("submit") as unknown as React.FormEvent<HTMLFormElement>)}
                icon={busy ? Spinner : undefined}
                disabled={busy || !draft.trim()}
              >
                {busy ? "Creating" : "Create folder"}
              </Button>
            </>
          }
        >
          <form onSubmit={submitNewFolder}>
            <Field label="Folder name" htmlFor="folder-name" required hint="Shown exactly as typed">
              <TextInput
                id="folder-name"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="e.g. 2027 Audit Working Papers"
                required
                autoFocus
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {modal === "upload" ? (
        <Modal
          title={`Upload to ${current?.folder}`}
          description="The file is hashed on arrival and added to the audit trail."
          icon={Upload}
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => submitUpload(new Event("submit") as unknown as React.FormEvent<HTMLFormElement>)}
                icon={busy ? Spinner : undefined}
                disabled={busy || !draft.trim()}
              >
                {busy ? "Uploading" : "Upload document"}
              </Button>
            </>
          }
        >
          <form onSubmit={submitUpload} className="space-y-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-line-strong bg-surface-raised px-4 py-8 text-center transition hover:border-forest-500/50 hover:bg-forest-50/40">
              <Upload className="h-6 w-6 text-fg-subtle/80" strokeWidth={1.6} />
              <span className="mt-2 text-[13px] font-semibold text-fg">
                {file ? file.name : "Choose a file, or catalogue it without one"}
              </span>
              <span className="text-[11.5px] text-fg-subtle">
                PDF, DOCX or XLSX · up to 25 MB
              </span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx"
                className="sr-only"
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </label>
            {actionError ? (
              <p role="alert" className="text-[12px] font-medium text-danger-600">
                {actionError}
              </p>
            ) : null}
            <Field label="Document title" htmlFor="upload-title" required>
              <TextInput
                id="upload-title"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="e.g. Q1 Risk Assessment"
                required
                autoFocus
              />
            </Field>
          </form>
        </Modal>
      ) : null}
    </PageFrame>
  );
}
