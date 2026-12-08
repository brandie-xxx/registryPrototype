import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  Download,
  Inbox,
  Lock,
  Mail,
  MailOpen,
  Paperclip,
  PenLine,
  Reply,
  Search,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { cx } from "../lib/cx";
import {
  formatDate,
  formatDateTime,
  formatRelative,
  inbox as seedInbox,
  ministry,
} from "../data/registry";
import { ScreenHeader } from "../components/CoatOfArms";
import Badge, { StatusBadge } from "../components/Badge";
import Button from "../components/Button";
import { Card, CardBody, CardHeader } from "../components/Card";
import { FilterChip } from "../components/Controls";
import { Field, TextArea } from "../components/Input";
import Modal from "../components/Modal";

const PIN = "1234";

export default function DepartmentInbox({ user }) {
  const [items, setItems] = useState(seedInbox);
  const [selectedId, setSelectedId] = useState(seedInbox[0].id);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [pinTarget, setPinTarget] = useState(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [toast, setToast] = useState("");
  const [replyOpen, setReplyOpen] = useState(false);
  const [reply, setReply] = useState("");
  const [unlocked, setUnlocked] = useState(() => new Set());
  const toastTimer = useRef(null);

  const selected = items.find((item) => item.id === selectedId) ?? null;
  const unread = items.filter((item) => item.status === "Unread").length;

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const visible = useMemo(
    () =>
      items.filter((item) => {
        const matchesQuery =
          !query ||
          item.title.toLowerCase().includes(query.toLowerCase()) ||
          item.id.toLowerCase().includes(query.toLowerCase());
        const matchesFilter =
          filter === "all" ||
          (filter === "unread" && item.status === "Unread") ||
          (filter === "urgent" && item.priority === "Urgent");
        return matchesQuery && matchesFilter;
      }),
    [items, query, filter],
  );

  const openItem = (item) => {
    if (item.classification === "Confidential" && !unlocked.has(item.id)) {
      setPinTarget(item);
      setPin("");
      setPinError("");
      return;
    }
    reveal(item);
  };

  const reveal = (item) => {
    setSelectedId(item.id);
    if (item.status === "Unread") {
      const readAt = new Date().toISOString();
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, status: "Read", readAt } : entry,
        ),
      );
      setToast(`Read receipt transmitted back to Central Registry at ${formatDateTime(readAt)}.`);
      window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToast(""), 6000);
    }
  };

  const submitPin = (event) => {
    event.preventDefault();
    if (pin !== PIN) {
      setPinError("That PIN is not recognised for this department.");
      return;
    }
    setUnlocked((prev) => new Set(prev).add(pinTarget.id));
    const target = pinTarget;
    setPinTarget(null);
    reveal(target);
  };

  const sendReply = (event) => {
    event.preventDefault();
    if (!reply.trim()) return;
    setReply("");
    setReplyOpen(false);
    setToast(`Reply sent to Central Registry and attached to ${selected?.id}.`);
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <ScreenHeader
        eyebrow={user?.department ?? "Departmental mail"}
        title="Secure inbox"
        description="Records routed to your office. Opening a dispatch sends a read receipt back to the registry."
        meta={
          <>
            <Badge tone={unread ? "danger" : "success"} size="sm">
              {unread ? `${unread} unread` : "All acknowledged"}
            </Badge>
            <span className="text-[11.5px] font-medium text-ink-500">
              {items.length} dispatches in this mailbox
            </span>
          </>
        }
        actions={
          <Button variant="secondary" icon={Download}>
            Export mailbox
          </Button>
        }
      />

      {toast ? (
        <div
          role="status"
          className="mt-5 flex items-center gap-2.5 rounded-lg border border-forest-600/20 bg-forest-50 px-4 py-2.5 text-[12.5px] font-medium text-forest-700"
        >
          <CheckCheck className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          {toast}
        </div>
      ) : null}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* Mailbox list ---------------------------------------------------- */}
        <Card className="flex max-h-[calc(100vh-12rem)] min-h-[520px] flex-col overflow-hidden">
          <CardHeader title="Mailbox" icon={Inbox} className="py-3.5" />
          <div className="space-y-2.5 border-b border-paper-line px-4 py-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400"
                strokeWidth={1.9}
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search dispatches"
                aria-label="Search dispatches"
                className="h-8.5 w-full rounded-control border border-paper-line-strong bg-white pl-8 pr-2.5 text-[12.5px] text-ink-900 transition placeholder:text-ink-300 hover:border-ink-300 focus:border-forest-500 focus:outline-none focus:ring-[3px] focus:ring-forest-500/15 [&::-webkit-search-cancel-button]:appearance-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { value: "all", label: "All", count: items.length },
                { value: "unread", label: "Unread", count: unread },
                {
                  value: "urgent",
                  label: "Urgent",
                  count: items.filter((i) => i.priority === "Urgent").length,
                },
              ].map((option) => (
                <FilterChip
                  key={option.value}
                  active={filter === option.value}
                  onClick={() => setFilter(option.value)}
                  count={option.count}
                >
                  {option.label}
                </FilterChip>
              ))}
            </div>
          </div>

          <ul className="flex-1 overflow-y-auto">
            {visible.map((item) => {
              const active = item.id === selectedId;
              const unreadItem = item.status === "Unread";
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => openItem(item)}
                    className={cx(
                      "relative flex w-full gap-3 border-b border-paper-line/70 px-4 py-3.5 text-left transition last:border-0",
                      active ? "bg-forest-50/60" : "hover:bg-paper-raised",
                    )}
                    aria-current={active ? "true" : undefined}
                  >
                    <span
                      aria-hidden="true"
                      className={cx(
                        "absolute inset-y-0 left-0 w-[3px]",
                        active ? "bg-forest-600" : unreadItem ? "bg-transparent" : "bg-transparent",
                      )}
                    />
                    <span
                      className={cx(
                        "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ring-1 ring-inset",
                        item.classification === "Confidential"
                          ? "bg-danger-50 text-danger-600 ring-danger-500/20"
                          : unreadItem
                            ? "bg-info-50 text-info-600 ring-info-500/20"
                            : "bg-white text-ink-400 ring-paper-line",
                      )}
                    >
                      {item.classification === "Confidential" ? (
                        <Lock className="h-3.5 w-3.5" strokeWidth={2} />
                      ) : unreadItem ? (
                        <Mail className="h-3.5 w-3.5" strokeWidth={2} />
                      ) : (
                        <MailOpen className="h-3.5 w-3.5" strokeWidth={1.8} />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="tabular font-mono text-[10.5px] font-medium text-ink-400">
                          {item.id}
                        </span>
                        {item.priority === "Urgent" && unreadItem ? (
                          <Badge tone="danger" dot={false} size="sm">
                            Urgent
                          </Badge>
                        ) : null}
                      </span>
                      <span
                        className={cx(
                          "mt-1 block truncate text-[13px]",
                          unreadItem ? "font-semibold text-ink-900" : "font-medium text-ink-700",
                        )}
                      >
                        {item.title}
                      </span>
                      <span className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-400">
                        {item.from} · {formatRelative(item.dispatchedAt)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
            {visible.length === 0 ? (
              <li className="px-5 py-14 text-center">
                <Search className="mx-auto h-6 w-6 text-ink-200" strokeWidth={1.6} />
                <p className="mt-2 text-[12.5px] font-semibold text-ink-700">No dispatches match</p>
                <p className="mt-1 text-[11.5px] text-ink-400">Try another search or filter.</p>
              </li>
            ) : null}
          </ul>
        </Card>

        {/* Reader ----------------------------------------------------------- */}
        <section className="min-w-0">
          {selected ? (
            <Card className="overflow-hidden">
              {selected.priority === "Urgent" ? (
                <div className="flex items-center justify-center gap-2 bg-danger-600 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-white">
                  <TriangleAlert className="h-3.5 w-3.5" strokeWidth={2.2} />
                  Priority action requested
                </div>
              ) : null}

              <div className="border-b border-paper-line px-5 py-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                      {selected.category} · {selected.id}
                    </p>
                    <h2 className="mt-1 font-serif text-[20px] font-semibold leading-snug text-ink-900">
                      {selected.title}
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <StatusBadge status={selected.status} />
                      <StatusBadge status={selected.classification} />
                      <span className="text-[11.5px] text-ink-400">
                        Routed by {selected.from} · {formatDateTime(selected.dispatchedAt)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button variant="secondary" icon={Reply} onClick={() => setReplyOpen(true)}>
                      Reply
                    </Button>
                    <Button variant="ink" icon={Download}>
                      Download
                    </Button>
                  </div>
                </div>
              </div>

              <div className="bg-ink-900/[0.035] px-5 py-6">
                {/* Document sheet */}
                <article className="mx-auto max-w-[620px] rounded-sm border border-paper-line-strong bg-white px-9 py-8 shadow-raised">
                  <header className="border-b-2 border-ink-900 pb-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-ink-400">
                          Government of Zimbabwe
                        </p>
                        <h3 className="mt-1 font-serif text-[15px] font-semibold leading-snug text-ink-900">
                          {ministry.shortName}
                        </h3>
                        <p className="mt-0.5 text-[10.5px] text-ink-400">
                          {ministry.systemLongName}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-[9px] font-semibold uppercase tracking-[0.14em] text-ink-400">
                          File ref
                        </p>
                        <p className="tabular font-mono text-[11px] text-ink-700">{selected.id}</p>
                        <p className="mt-1 text-[10px] text-ink-400">{formatDate(selected.dispatchedAt)}</p>
                      </div>
                    </div>
                  </header>

                  <dl className="mt-5 grid grid-cols-[88px_1fr] gap-y-2 text-[12px]">
                    <dt className="font-semibold uppercase tracking-wider text-ink-400">To</dt>
                    <dd className="font-medium text-ink-800">{user?.department ?? "Central Computing Services"}</dd>
                    <dt className="font-semibold uppercase tracking-wider text-ink-400">From</dt>
                    <dd className="font-medium text-ink-800">{selected.from}</dd>
                    <dt className="font-semibold uppercase tracking-wider text-ink-400">Subject</dt>
                    <dd className="font-medium text-ink-800">{selected.title}</dd>
                    <dt className="font-semibold uppercase tracking-wider text-ink-400">Ref</dt>
                    <dd className="tabular font-mono text-[11.5px] text-ink-700">{selected.id}</dd>
                  </dl>

                  <div className="mt-5 border-t border-paper-line pt-4 font-serif text-[13px] leading-[1.75] text-ink-800">
                    <p>{selected.summary}</p>
                    <p className="mt-3">
                      Kindly acknowledge receipt through the system and append the
                      departmental response before the end of the week.
                    </p>
                  </div>

                  <div className="mt-7 flex items-end justify-between border-t border-paper-line pt-4">
                    <div>
                      <p className="text-[10.5px] text-ink-400">Issued by</p>
                      <p className="font-serif text-[13px] italic text-ink-800">T. F. Moyo</p>
                      <p className="text-[10.5px] text-ink-400">Registry Administrator</p>
                    </div>
                    <div className="rounded border border-forest-600/30 px-2.5 py-1 text-center">
                      <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-forest-700">
                        Digital copy · unalterable
                      </p>
                      <p className="tabular mt-0.5 font-mono text-[9.5px] text-forest-700/70">
                        SHA-256 7F2C…A91D
                      </p>
                    </div>
                  </div>

                  <p className="mt-5 flex items-center gap-1.5 text-[10.5px] text-ink-400">
                    <Paperclip className="h-3 w-3" />
                    Attachment: annexure-{selected.id.slice(-6)}.pdf · 1.8 MB
                  </p>
                </article>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-paper-line bg-paper-raised px-5 py-3">
                <p className="flex items-center gap-1.5 text-[11.5px] text-ink-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-forest-600" strokeWidth={2} />
                  {selected.readAt
                    ? `Read receipt logged ${formatDateTime(selected.readAt)}`
                    : "Read receipt pending — open this dispatch to acknowledge"}
                </p>
                <p className="text-[11.5px] text-ink-400">
                  Retained on your desk for 30 working days
                </p>
              </div>
            </Card>
          ) : (
            <Card className="flex min-h-[520px] items-center justify-center">
              <div className="max-w-sm px-6 text-center">
                <Inbox className="mx-auto h-8 w-8 text-ink-200" strokeWidth={1.5} />
                <p className="mt-3 text-[14px] font-semibold text-ink-800">No dispatch selected</p>
                <p className="mt-1 text-[12.5px] text-ink-400">
                  Choose a document from the mailbox to read it and send a receipt.
                </p>
              </div>
            </Card>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card>
              <CardBody className="flex items-start gap-3 pt-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-info-50 text-info-600 ring-1 ring-inset ring-info-500/20">
                  <Mail className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold text-ink-800">Receipts are automatic</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-ink-400">
                    Opening an unread dispatch acknowledges it on behalf of the whole
                    office — a colleague will not be asked again.
                  </p>
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="flex items-start gap-3 pt-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-warn-50 text-warn-700 ring-1 ring-inset ring-warn-500/20">
                  <PenLine className="h-4 w-4" strokeWidth={1.9} />
                </span>
                <div>
                  <p className="text-[12.5px] font-semibold text-ink-800">Replies are attached</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-ink-400">
                    Anything you reply with is filed against the original record, so the
                    registry sees it in the chain of custody.
                  </p>
                </div>
              </CardBody>
            </Card>
          </div>
        </section>
      </div>

      {/* PIN modal -------------------------------------------------------- */}
      {pinTarget ? (
        <Modal
          size="sm"
          tone="danger"
          icon={Lock}
          eyebrow="Confidential dispatch"
          title="Enter your departmental PIN"
          description="This record is encrypted. The PIN decrypts it for this session only."
          onClose={() => setPinTarget(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setPinTarget(null)}>
                Cancel
              </Button>
              <Button variant="ink" onClick={submitPin}>
                Decrypt and open
              </Button>
            </>
          }
        >
          <form onSubmit={submitPin}>
            <Field
              label="Six-digit PIN"
              htmlFor="dept-pin"
              error={pinError}
              hint="Prototype PIN: 1234"
            >
              <input
                id="dept-pin"
                inputMode="numeric"
                value={pin}
                onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
                maxLength={6}
                className="tabular h-12 w-full rounded-control border border-paper-line-strong bg-white text-center font-mono text-[20px] tracking-[0.45em] text-ink-900 transition focus:border-danger-500 focus:outline-none focus:ring-[3px] focus:ring-danger-500/15"
                autoFocus
                required
              />
            </Field>
          </form>
        </Modal>
      ) : null}

      {/* Reply modal ------------------------------------------------------ */}
      {replyOpen && selected ? (
        <Modal
          icon={Reply}
          eyebrow="Reply to dispatch"
          title={selected.title}
          description={`Your reply is attached to ${selected.id} and logged in the audit trail.`}
          onClose={() => setReplyOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setReplyOpen(false)}>
                Discard
              </Button>
              <Button variant="primary" icon={Check} onClick={sendReply}>
                Send reply
              </Button>
            </>
          }
        >
          <form onSubmit={sendReply}>
            <Field
              label="Departmental response"
              htmlFor="dept-reply"
              hint={`From ${user?.name ?? "your account"}`}
            >
              <TextArea
                id="dept-reply"
                rows={5}
                value={reply}
                onChange={(event) => setReply(event.target.value)}
                placeholder="Confirm the action taken and any attachments…"
                autoFocus
              />
            </Field>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
