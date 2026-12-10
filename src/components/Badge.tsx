import { cx } from "../lib/cx";

/* Tone families resolve through theme-aware tokens: the `-50`, `-100` and
   `-600/-700` steps are redefined in dark mode (src/index.css). */
export type BadgeTone = "success" | "danger" | "warning" | "info" | "neutral" | "gold" | "outline";

const treatments: Record<BadgeTone, { chip: string; dot: string }> = {
  success: { chip: "bg-forest-50 text-forest-700 ring-forest-600/25", dot: "bg-forest-600" },
  danger: { chip: "bg-danger-50 text-danger-700 ring-danger-500/25", dot: "bg-danger-500" },
  warning: { chip: "bg-warn-50 text-warn-700 ring-warn-500/30", dot: "bg-warn-500" },
  info: { chip: "bg-info-50 text-info-600 ring-info-500/25", dot: "bg-info-500" },
  neutral: { chip: "bg-surface-hover text-fg-muted ring-line-strong", dot: "bg-fg-subtle" },
  gold: { chip: "bg-gold-100 text-warn-700 ring-gold-500/35", dot: "bg-gold-400" },
  outline: { chip: "bg-surface text-fg-muted ring-line-strong", dot: "bg-fg-subtle" },
};

export interface BadgeProps {
  tone?: BadgeTone;
  dot?: boolean;
  size?: "sm" | "md";
  className?: string;
  children?: React.ReactNode;
}

export default function Badge({
  tone = "neutral",
  dot = true,
  className,
  children,
  size = "sm",
}: BadgeProps) {
  const treatment = treatments[tone] ?? treatments.neutral;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full font-semibold ring-1 ring-inset",
        size === "sm" ? "px-1.5 py-px text-[11px]" : "px-2 py-0.5 text-[11.5px]",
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

const recordStatusTone: Record<string, BadgeTone> = {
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

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge tone={recordStatusTone[status] ?? "neutral"} className={className}>
      {status}
    </Badge>
  );
}
