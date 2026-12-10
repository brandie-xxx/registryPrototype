import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cx } from "../lib/cx";
import Button from "./Button";

export type ModalSize = "sm" | "md" | "lg";

export interface ModalProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: LucideIcon;
  eyebrow?: React.ReactNode;
  onClose: () => void;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  tone?: "default" | "danger";
}

/**
 * Modal — an accessible dialog shell on the theme's surface.
 *
 * Mount/unmount is controlled by the caller (`{open && <Modal …/>}`).
 * Escape closes, focus moves into the panel and returns on close, and the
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
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const headingId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const node = panelRef.current;
    node
      ?.querySelector<HTMLElement>("[data-autofocus], input, select, textarea, button, [href]")
      ?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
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

  const widths: Record<ModalSize, string> = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

  return (
    <div
      className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-ink-950/60 p-3 backdrop-blur-[2px] sm:items-center sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={headingId}
        aria-describedby={description ? descriptionId : undefined}
        className={cx(
          "slip flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border bg-surface shadow-overlay",
          tone === "danger" ? "border-danger-500/30" : "border-line-strong",
          widths[size],
        )}
      >
        <div
          className={cx(
            "flex items-start justify-between gap-4 border-b px-5 py-4",
            tone === "danger"
              ? "border-danger-500/20 bg-danger-50"
              : "border-line bg-surface-raised",
          )}
        >
          <div className="flex min-w-0 items-start gap-2.5">
            {Icon ? (
              <span
                className={cx(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ring-1 ring-inset",
                  tone === "danger"
                    ? "bg-danger-500/10 text-danger-600 ring-danger-500/20"
                    : "bg-forest-50 text-forest-700 ring-forest-600/20",
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={1.85} />
              </span>
            ) : null}
            <div className="min-w-0">
              {eyebrow ? (
                <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-fg-subtle">
                  {eyebrow}
                </p>
              ) : null}
              <h2 id={headingId} className="text-[15px] font-semibold leading-snug text-fg">
                {title}
              </h2>
              {description ? (
                <p id={descriptionId} className="mt-0.5 text-[12.5px] leading-snug text-fg-muted">
                  {description}
                </p>
              ) : null}
            </div>
          </div>
          <Button
            variant="ghost"
            size="xs"
            onClick={onClose}
            aria-label="Close dialog"
            className="-mr-1 -mt-1"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer ? (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-surface-raised px-5 py-3">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}
