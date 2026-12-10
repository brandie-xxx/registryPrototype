import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cx } from "../lib/cx";
import Button from "./Button";

/**
 * Modal — an accessible dialog shell.
 *
 * Mount/unmount is controlled by the caller (`{open && <Modal …/>}`).
 * Escape closes, focus is trapped to the first focusable element, and the
 * body scroll is locked while open.
 */
export default function Modal({
  title,
  description,
  icon: Icon,
  eyebrow,
  onClose,
  children,
  footer,
  size = "md",
  tone = "default",
}) {
  const panelRef = useRef(null);
  const headingId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const node = panelRef.current;
    if (node) {
      const focusable = node.querySelector(
        "[data-autofocus], input, select, textarea, button, [href]",
      );
      focusable?.focus();
    }

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose?.();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  const widths = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/55 p-3 backdrop-blur-[2px] fade-in sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose?.();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={description ? descriptionId : undefined}
        className={cx(
          "slip flex max-h-[92vh] w-full flex-col overflow-hidden rounded-xl border bg-white shadow-overlay",
          tone === "danger" ? "border-danger-500/30" : "border-paper-line-strong",
          widths[size],
        )}
      >
        <div
          className={cx(
            "flex items-start justify-between gap-4 border-b px-6 py-5",
            tone === "danger"
              ? "border-danger-500/20 bg-danger-50/60"
              : "border-paper-line bg-paper-raised",
          )}
        >
          <div className="flex min-w-0 items-start gap-3">
            {Icon ? (
              <span
                className={cx(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                  tone === "danger"
                    ? "bg-danger-500/10 text-danger-600 ring-danger-500/20"
                    : "bg-forest-600/10 text-forest-700 ring-forest-600/15",
                )}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
              </span>
            ) : null}
            <div className="min-w-0">
              {eyebrow ? (
                <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
                  {eyebrow}
                </p>
              ) : null}
              <h2
                id={headingId}
                className="text-base font-semibold leading-snug text-ink-900"
              >
                {title}
              </h2>
              {description ? (
                <p
                  id={descriptionId}
                  className="mt-1 text-[13px] leading-snug text-ink-500"
                >
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1.5 -mt-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-paper-line bg-paper-raised px-6 py-4">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
