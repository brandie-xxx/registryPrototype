import { Loader2, TriangleAlert, RefreshCw } from "lucide-react";
import { cx } from "../lib/cx";
import Button from "./Button";

/** Quiet skeleton used while a view loads. */
export function Loading({ rows = 3, label = "Loading", className }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx("animate-pulse space-y-2.5", className)}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="h-10 rounded-md bg-ink-900/[0.05]"
          style={{ width: `${100 - index * 8}%` }}
        />
      ))}
    </div>
  );
}

/** Inline spinner for buttons and headers. */
export function Spinner({ className }) {
  return <Loader2 className={cx("h-4 w-4 animate-spin", className)} aria-hidden="true" />;
}

/** Error state with a retry. Never says "error code 500" — says what to do. */
export function ErrorState({ message, onRetry, compact }) {
  return (
    <div
      role="alert"
      className={cx(
        "flex items-start gap-3 rounded-lg border border-danger-500/25 bg-danger-50 px-4 py-3 text-danger-700",
        compact ? "" : "mt-5",
      )}
    >
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">This view could not load</p>
        <p className="mt-0.5 text-[12.5px] leading-snug">{message}</p>
      </div>
      {onRetry ? (
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={onRetry}>
          Try again
        </Button>
      ) : null}
    </div>
  );
}
