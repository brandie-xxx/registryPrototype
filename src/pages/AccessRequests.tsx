import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  CircleCheck,
  CircleX,
  Clock3,
  Hash,
  Mail,
  UserPlus,
} from "lucide-react";
import { ApiError, accessRequests as api } from "../lib/api";
import type { AccessRequest } from "../lib/types";
import { formatDateTime, formatRelative } from "../data/registry";
import { useResource } from "../lib/useResource";
import { ScreenHeader } from "../components/CoatOfArms";
import PageFrame from "../components/PageFrame";
import PageToolbar from "../components/PageToolbar";
import Badge from "../components/Badge";
import Button from "../components/Button";
import { Card, CardBody, CardFooter, CardHeader } from "../components/Card";
import { FilterChip } from "../components/Controls";
import { ErrorState, Loading, Spinner } from "../components/States";
import { Field, TextArea } from "../components/Input";
import Modal from "../components/Modal";
import MotionIcon from "../components/MotionIcon";

type Tab = "Pending" | "Approved" | "Declined";
const TABS: Tab[] = ["Pending", "Approved", "Declined"];

const STATUS_TONE = { Pending: "warning", Approved: "success", Declined: "neutral" } as const;

function initial(name: string): string {
  return name.replace(/^(Dr\.|Dir\.|Hon\.|Mr\.|Mrs\.|Ms\.)\s*/i, "").trim().slice(0, 1).toUpperCase();
}

/**
 * Access requests — the registry's approvals queue.
 *
 * Approving issues a departmental account (the applicant can sign in with the
 * shared prototype password) and records the decision in the audit trail.
 */
export default function AccessRequests({ onDecided }: { onDecided?: () => void }) {
  const [tab, setTab] = useState<Tab>("Pending");
  const { data, loading, error, reload } = useResource(`requests|${tab}`, () =>
    api.list(tab),
  );
  const requests = data ?? [];

  const [target, setTarget] = useState<{ request: AccessRequest; action: "approve" | "decline" } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [invited, setInvited] = useState<{ email: string; created: boolean } | null>(null);

  const open = (request: AccessRequest, action: "approve" | "decline") => {
    setTarget({ request, action });
    setNote("");
    setActionError("");
  };

  const decide = async () => {
    if (!target) return;
    setBusy(true);
    setActionError("");
    try {
      if (target.action === "approve") {
        const result = await api.approve(target.request.id, note.trim());
        setInvited({ email: result.signInAs, created: result.accountCreated });
      } else {
        await api.decline(target.request.id, note.trim());
      }
      setTarget(null);
      reload();
      onDecided?.();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : "The decision could not be recorded.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) {
    return (
      <PageFrame>
        <Loading rows={5} label="Loading access requests" />
      </PageFrame>
    );
  }

  return (
    <PageFrame>
      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      <ScreenHeader
        eyebrow="Governance"
        title="Access requests"
        description="Officers who need a registry account ask here. Approving issues the account and records the decision."
        meta={
          <span className="tabular text-[11.5px] font-medium text-fg-muted">
            {requests.length} {tab.toLowerCase()} request{requests.length === 1 ? "" : "s"}
          </span>
        }
      />

      <PageToolbar
        left={
          <>
            <UserPlus className="h-4 w-4 text-fg-subtle" strokeWidth={1.9} />
            {TABS.map((option) => (
              <FilterChip key={option} active={tab === option} onClick={() => setTab(option)}>
                {option}
              </FilterChip>
            ))}
          </>
        }
        right={
          <Button variant="ghost" size="sm" onClick={reload}>
            Refresh
          </Button>
        }
      />

      {invited ? (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-forest-600/20 bg-forest-50 px-3.5 py-2.5 text-[12.5px] text-forest-700">
          <CircleCheck className="h-4 w-4 shrink-0" strokeWidth={2.2} />
          <p className="min-w-0 flex-1">
            <span className="font-semibold">
              {invited.created ? "Account issued" : "Existing account linked"}.
            </span>{" "}
            {invited.email} can sign in with the shared prototype password; the one-time code
            appears on the sign-in screen.
          </p>
          <button
            type="button"
            onClick={() => setInvited(null)}
            className="text-[11.5px] font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {requests.length === 0 ? (
        <Card className="mt-4">
          <CardBody className="flex flex-col items-center gap-2 py-12 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-surface-hover text-fg-muted ring-1 ring-inset ring-line">
              <MotionIcon name="check" size={22} />
            </span>
            <p className="text-[13px] font-semibold text-fg">
              No {tab.toLowerCase()} requests
            </p>
            <p className="max-w-xs text-[12px] text-fg-subtle">
              Requests submitted from the sign-in screen appear here for the registry to decide.
            </p>
          </CardBody>
        </Card>
      ) : (
        <ul className="mt-4 grid grid-cols-1 gap-3 xl:grid-cols-2">
          {requests.map((request) => (
            <li key={request.id}>
              <Card as="article" className="flex h-full flex-col">
                <CardHeader
                  title={request.name}
                  description={request.department}
                  actions={<Badge tone={STATUS_TONE[request.status]}>{request.status}</Badge>}
                />
                <CardBody className="flex-1 space-y-2 pt-3">
                  <dl className="grid grid-cols-1 gap-1.5 text-[12px] sm:grid-cols-2">
                    <div className="flex items-center gap-1.5 text-fg-muted">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      <span className="truncate">{request.email}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted">
                      <Hash className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      <span className="tabular">Staff {request.staffNumber}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted">
                      <Clock3 className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      {formatRelative(request.createdAt)}
                    </div>
                    <div className="flex items-center gap-1.5 text-fg-muted">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-fg-subtle" />
                      <span className="tabular font-mono text-[11px]">{request.reference}</span>
                    </div>
                  </dl>
                  {request.reason ? (
                    <p className="rounded-md bg-surface-hover px-2.5 py-2 text-[12px] leading-relaxed text-fg-muted">
                      “{request.reason}”
                    </p>
                  ) : null}
                  {request.decidedAt ? (
                    <p className="text-[11.5px] text-fg-subtle">
                      {request.status} by {request.decidedBy} · {formatDateTime(request.decidedAt)}
                      {request.note ? ` — ${request.note}` : ""}
                    </p>
                  ) : null}
                </CardBody>
                {request.status === "Pending" ? (
                  <CardFooter className="justify-end">
                    <Button
                      variant="danger"
                      size="sm"
                      icon={CircleX}
                      onClick={() => open(request, "decline")}
                    >
                      Decline
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      icon={BadgeCheck}
                      onClick={() => open(request, "approve")}
                    >
                      Approve &amp; issue account
                    </Button>
                  </CardFooter>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {target ? (
        <Modal
          size="sm"
          tone={target.action === "decline" ? "danger" : "default"}
          icon={target.action === "approve" ? BadgeCheck : CircleX}
          eyebrow={`Request ${target.request.reference}`}
          title={
            target.action === "approve"
              ? `Issue an account for ${target.request.name}?`
              : `Decline ${target.request.name}'s request?`
          }
          description={
            target.action === "approve"
              ? `${target.request.email} will be added to a departmental account for ${target.request.department}.`
              : "The request is kept for the record and the applicant is not given an account."
          }
          onClose={() => setTarget(null)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setTarget(null)}>
                Cancel
              </Button>
              <Button
                variant={target.action === "approve" ? "primary" : "ink"}
                onClick={decide}
                disabled={busy}
                icon={busy ? Spinner : target.action === "approve" ? BadgeCheck : CircleX}
              >
                {busy
                  ? "Recording"
                  : target.action === "approve"
                    ? "Approve and issue"
                    : "Decline request"}
              </Button>
            </>
          }
        >
          <Field label="Decision note" htmlFor="decision-note" hint="Shown in the audit trail">
            <TextArea
              id="decision-note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={
                target.action === "approve"
                  ? "e.g. Verified with the Chief Director."
                  : "e.g. Not a Ministry address."
              }
              autoFocus
            />
          </Field>
          {actionError ? (
            <p role="alert" className="mt-3 text-[12px] font-medium text-danger-600">
              {actionError}
            </p>
          ) : null}
        </Modal>
      ) : null}
    </PageFrame>
  );
}

export { initial as requestInitial };
