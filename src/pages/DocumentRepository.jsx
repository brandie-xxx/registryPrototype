import { useMemo, useState } from "react";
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
import { formatDate, repositoryTree as seedTree } from "../data/registry";
import { ScreenHeader } from "../components/CoatOfArms";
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

function FileIcon({ type }) {
  const look = FILE_LOOK[type] ?? FILE_LOOK.PDF;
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

export default function DocumentRepository({ readOnly }) {
  const [tree, setTree] = useState(seedTree);
  const [expanded, setExpanded] = useState(() =>
    Object.fromEntries(Object.keys(seedTree).map((key, index) => [key, index === 0])),
  );
  const [active, setActive] = useState({
    category: "Ministry Administration",
    folder: "Internal Circulars",
  });
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState("");

  const folders = Object.keys(tree[active.category] ?? {});
  const files = tree[active.category]?.[active.folder] ?? [];

  const totalDocuments = useMemo(
    () =>
      Object.values(tree).reduce(
        (total, category) =>
          total + Object.values(category).reduce((sum, list) => sum + list.length, 0),
        0,
      ),
    [tree],
  );

  const visible = files.filter((file) => {
    const matchesQuery =
      !query ||
      file.title.toLowerCase().includes(query.toLowerCase()) ||
      file.id.toLowerCase().includes(query.toLowerCase());
    const matchesType = typeFilter === "all" || file.type === typeFilter;
    return matchesQuery && matchesType;
  });

  const toggleCategory = (category) =>
    setExpanded((prev) => ({ ...prev, [category]: !prev[category] }));

  const openModal = (kind) => {
    setDraft("");
    setModal(kind);
  };

  const submitNewFolder = (event) => {
    event.preventDefault();
    const name = draft.trim();
    if (!name) return;
    setTree((prev) => ({
      ...prev,
      [active.category]: { ...prev[active.category], [name]: [] },
    }));
    setExpanded((prev) => ({ ...prev, [active.category]: true }));
    setActive((prev) => ({ ...prev, folder: name }));
    setModal(null);
  };

  const submitUpload = (event) => {
    event.preventDefault();
    const title = draft.trim();
    if (!title) return;
    const entry = {
      id: `DOC-${Math.floor(1000 + Math.random() * 9000)}`,
      title,
      date: new Date().toISOString().slice(0, 10),
      size: `${(Math.random() * 4 + 1).toFixed(1)} MB`,
      type: "PDF",
      owner: "Registry & Records Management",
    };
    setTree((prev) => ({
      ...prev,
      [active.category]: {
        ...prev[active.category],
        [active.folder]: [entry, ...prev[active.category][active.folder]],
      },
    }));
    setModal(null);
  };

  return (
    <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ScreenHeader
        eyebrow="Records desk"
        title="Document repository"
        description="The digital mirror of the physical file plan. Every folder here maps to a shelf in the vaults."
        meta={
          <>
            <span className="tabular text-[11.5px] font-medium text-ink-500">
              {Object.keys(tree).length} categories
            </span>
            <span className="text-ink-300">·</span>
            <span className="tabular text-[11.5px] font-medium text-ink-500">
              {totalDocuments} digital documents
            </span>
            <span className="text-ink-300">·</span>
            <span className="text-[11.5px] font-medium text-ink-500">
              Mirrors 48 vault shelves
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

      <div className="mt-7 grid grid-cols-1 gap-5 lg:grid-cols-[268px_minmax(0,1fr)]">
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
                const open = expanded[category];
                return (
                  <div key={category} className="mb-0.5">
                    <button
                      type="button"
                      onClick={() => toggleCategory(category)}
                      aria-expanded={open}
                      className="group flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-[12.5px] font-semibold text-ink-800 transition hover:bg-paper-raised"
                    >
                      {open ? (
                        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-400" />
                      )}
                      <span className="truncate">{category}</span>
                      <span className="tabular ml-auto text-[10.5px] font-medium text-ink-300">
                        {Object.keys(tree[category]).length}
                      </span>
                    </button>
                    {open ? (
                      <ul className="ml-[15px] mt-0.5 space-y-0.5 border-l border-paper-line pl-2">
                        {Object.keys(tree[category]).map((folder) => {
                          const isActive =
                            active.category === category && active.folder === folder;
                          return (
                            <li key={folder}>
                              <button
                                type="button"
                                onClick={() => setActive({ category, folder })}
                                aria-current={isActive ? "true" : undefined}
                                className={cx(
                                  "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] transition",
                                  isActive
                                    ? "bg-ink-900/[0.05] font-semibold text-ink-900"
                                    : "text-ink-600 hover:bg-paper-raised hover:text-ink-900",
                                )}
                              >
                                {isActive ? (
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-forest-600" strokeWidth={1.9} />
                                ) : (
                                  <Folder className="h-3.5 w-3.5 shrink-0 text-ink-300" strokeWidth={1.9} />
                                )}
                                <span className="truncate">{folder}</span>
                                <span className="tabular ml-auto text-[10.5px] text-ink-300">
                                  {tree[category][folder].length}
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
                  Add folder to {active.category.split(" ")[0]}…
                </Button>
              </CardFooter>
            ) : null}
          </Card>
        </aside>

        {/* Document list ------------------------------------------------ */}
        <section className="min-w-0 space-y-5">
          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-paper-line px-5 py-4 md:flex-row md:items-center md:justify-between">
              <div className="min-w-0">
                <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11.5px] text-ink-400">
                  <button type="button" className="hover:text-ink-700">
                    Repository
                  </button>
                  <ChevronRight className="h-3 w-3" />
                  <span>{active.category}</span>
                </nav>
                <h2 className="mt-1 flex items-center gap-2 font-serif text-[19px] font-semibold text-ink-900">
                  <FolderOpen className="h-4.5 w-4.5 text-forest-600" strokeWidth={1.8} />
                  {active.folder}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <SearchInput
                  className="w-full sm:w-60"
                  placeholder={`Search in ${active.folder}`}
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  aria-label="Search documents"
                />
                <div className="flex items-center gap-1.5">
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
              </div>
            </div>

            <DataTable
              caption={`Documents in ${active.folder}`}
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
                        <p className="truncate font-medium text-ink-900">{row.title}</p>
                        <p className="tabular mt-0.5 font-mono text-[11px] text-ink-400">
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
                    <span className="text-[12.5px] text-ink-600">{row.owner}</span>
                  ),
                },
                {
                  key: "date",
                  header: "Filed",
                  render: (row) => (
                    <span className="tabular whitespace-nowrap text-[12.5px] text-ink-600">
                      {formatDate(row.date)}
                    </span>
                  ),
                },
                {
                  key: "size",
                  align: "right",
                  header: "Size",
                  render: (row) => (
                    <span className="tabular whitespace-nowrap text-[12px] text-ink-400">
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
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Menu
                        trigger={
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-ink-400 transition hover:bg-ink-900/[0.05] hover:text-ink-800">
                            <Ellipsis className="h-4 w-4" />
                          </span>
                        }
                      >
                        <MenuItem icon={FileText}>View details</MenuItem>
                        <MenuItem icon={Download}>Download copy</MenuItem>
                        {!readOnly ? <MenuItem icon={FolderPlus}>Move to folder…</MenuItem> : null}
                      </Menu>
                    </div>
                  ),
                },
              ]}
              empty={
                <div className="mx-auto max-w-xs">
                  <FolderOpen className="mx-auto h-7 w-7 text-ink-200" strokeWidth={1.6} />
                  <p className="mt-2 text-[13px] font-semibold text-ink-700">
                    {files.length === 0 ? "This folder is empty" : "No documents match"}
                  </p>
                  <p className="mt-1 text-[12px] text-ink-400">
                    {files.length === 0
                      ? "Upload a scanned document or move one here from another folder."
                      : "Try a different search term or clear the type filter."}
                  </p>
                </div>
              }
            />
            <CardFooter>
              <p className="tabular text-[11.5px] text-ink-400">
                {visible.length} of {files.length} documents
              </p>
              <p className="text-[11.5px] text-ink-400">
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
              .filter((folder) => folder !== active.folder)
              .slice(0, 2)
              .map((folder) => (
                <button
                  key={`${active.category}-${folder}`}
                  type="button"
                  onClick={() => setActive((prev) => ({ ...prev, folder }))}
                  className="group rounded-card border border-paper-line bg-white p-4 text-left shadow-card transition hover:border-ink-300 hover:shadow-raised"
                >
                  <div className="flex items-center justify-between">
                    <Folder className="h-4.5 w-4.5 text-gold-500" strokeWidth={1.8} />
                    <ChevronRight className="h-4 w-4 text-ink-200 transition group-hover:translate-x-0.5 group-hover:text-ink-500" />
                  </div>
                  <p className="mt-3 text-[13px] font-semibold text-ink-900">{folder}</p>
                  <p className="mt-0.5 text-[11.5px] text-ink-400">
                    {tree[active.category][folder].length}{" "}
                    {tree[active.category][folder].length === 1 ? "document" : "documents"} ·{" "}
                    {active.category}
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
          title={`New folder in ${active.category}`}
          description="Folders mirror the physical part-files kept on the shelf."
          icon={FolderPlus}
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={submitNewFolder}>
                Create folder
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
          title={`Upload to ${active.folder}`}
          description="The file is hashed on arrival and added to the audit trail."
          icon={Upload}
          onClose={() => setModal(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setModal(null)}>
                Cancel
              </Button>
              <Button variant="primary" onClick={submitUpload}>
                Upload document
              </Button>
            </>
          }
        >
          <form onSubmit={submitUpload} className="space-y-4">
            <div className="flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-paper-line-strong bg-paper-raised px-4 py-8 text-center">
              <Upload className="h-6 w-6 text-ink-300" strokeWidth={1.6} />
              <p className="mt-2 text-[13px] font-semibold text-ink-800">
                Drop your file here
              </p>
              <p className="text-[11.5px] text-ink-400">PDF, DOCX or XLSX · up to 10 MB</p>
            </div>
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
    </div>
  );
}
