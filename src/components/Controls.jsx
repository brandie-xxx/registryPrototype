import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import { cx } from "../lib/cx";

export function SegmentedControl({ options, value, onChange, label, className }) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        "inline-flex items-center gap-0.5 rounded-lg border border-paper-line-strong bg-paper-raised p-0.5",
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cx(
              "inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] font-semibold transition",
              active
                ? "bg-white text-ink-900 shadow-sm ring-1 ring-inset ring-paper-line-strong"
                : "text-ink-500 hover:text-ink-800",
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={2} /> : null}
            {option.label}
            {typeof option.count === "number" ? (
              <span className="tabular text-[11px] font-medium text-ink-400">
                {option.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export function FilterChip({ active, children, onClick, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-semibold transition",
        active
          ? "border-ink-900 bg-ink-900 text-paper-raised"
          : "border-paper-line-strong bg-white text-ink-600 hover:border-ink-300 hover:text-ink-900",
      )}
    >
      {children}
      {typeof count === "number" ? (
        <span
          className={cx(
            "tabular rounded-full px-1.5 text-[10.5px]",
            active ? "bg-white/15" : "bg-ink-900/[0.06]",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

/**
 * Menubutton — disclosure list used for account / row actions.
 */
export function Menu({ trigger, align = "right", children, className }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cx("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest-500"
      >
        {trigger}
      </button>
      {open ? (
        <>
          <button
            type="button"
            aria-label="Close menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
            tabIndex={-1}
          />
          <div
            role="menu"
            onClick={() => setOpen(false)}
            className={cx(
              "slip absolute z-50 mt-2 min-w-52 overflow-hidden rounded-lg border border-paper-line-strong bg-white py-1 shadow-overlay",
              align === "right" ? "right-0" : "left-0",
            )}
          >
            {children}
          </div>
        </>
      ) : null}
    </div>
  );
}

export function MenuItem({ icon: Icon, children, danger, ...props }) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cx(
        "flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] font-medium transition",
        danger
          ? "text-danger-600 hover:bg-danger-50"
          : "text-ink-700 hover:bg-paper-raised hover:text-ink-900",
      )}
      {...props}
    >
      {Icon ? <Icon className="h-4 w-4 text-ink-400" strokeWidth={1.8} /> : null}
      {children}
    </button>
  );
}

export { ChevronDown, Check };
