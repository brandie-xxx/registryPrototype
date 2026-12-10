import { cx } from "../lib/cx";

const treatments = {
  success: { chip: "bg-forest-50 text-forest-700 ring-forest-600/20", dot: "bg-forest-600" },
  danger: { chip: "bg-danger-50 text-danger-700 ring-danger-500/25", dot: "bg-danger-500" },
  warning: { chip: "bg-warn-50 text-warn-700 ring-warn-500/30", dot: "bg-warn-500" },
  info: { chip: "bg-info-50 text-info-600 ring-info-500/25", dot: "bg-info-500" },
  neutral: { chip: "bg-ink-900/[0.04] text-ink-600 ring-ink-900/10", dot: "bg-ink-400" },
  gold: { chip: "bg-gold-100 text-warn-700 ring-gold-500/35", dot: "bg-gold-400" },
  outline: { chip: "bg-white text-ink-600 ring-paper-line-strong", dot: "bg-ink-300" },
};

export default function Badge({
  tone = "neutral",
  dot = true,
  className,
  children,
  size = "sm",
}) {
  const treatment = treatments[tone] ?? treatments.neutral;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset",
        size === "sm" ? "px-2 py-0.5 text-[11.5px]" : "px-2.5 py-1 text-xs",
        treatment.chip,
        className,
      )}
    >
      {dot ? (
        <span
          aria-hidden="true"
          className={cx("h-1.5 w-1.5 shrink-0 rounded-full", treatment.dot)}
        />
      ) : null}
      {children}
    </span>
  );
}

const recordStatusTone = {
  Available: "success",
  "On loan": "warning",
  Dispatched: "info",
  Unread: "danger",
  Overdue: "danger",
  Archived: "neutral",
  Confidential: "danger",
  Restricted: "warning",
  Internal: "info",
  Open: "success",
  Read: "success",
  Success: "success",
  Blocked: "danger",
};

export function StatusBadge({ status, className }) {
  return (
    <Badge
      tone={recordStatusTone[status] ?? "neutral"}
      className={className}
    >
      {status}
    </Badge>
  );
}
