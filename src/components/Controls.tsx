import { useState } from "react";
import { ChevronDown, Check } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cx } from "../lib/cx";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  count?: number;
  icon?: LucideIcon;
}

export interface SegmentedControlProps<T extends string = string> {
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  label,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cx(
        "inline-flex items-center gap-0.5 rounded-control border border-line bg-surface-sunken p-0.5",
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
              "inline-flex h-[26px] items-center gap-1 rounded-[7px] px-2 text-[12px] font-semibold transition",
              active
                ? "bg-surface text-fg shadow-card ring-1 ring-inset ring-line-strong"
                : "text-fg-subtle hover:text-fg",
            )}
          >
            {Icon ? <Icon className="h-3.5 w-3.5" strokeWidth={2} /> : null}
            {option.label}
            {typeof option.count === "number" ? (
              <span className="tabular text-[11px] font-medium text-fg-subtle">{option.count}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

export interface FilterChipProps {
  active?: boolean;
  children?: React.ReactNode;
  onClick?: () => void;
  count?: number;
}

export function FilterChip({ active, children, onClick, count }: FilterChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-semibold transition",
        active
          ? "border-transparent bg-fg text-fg-inverse"
          : "border-line-strong bg-surface text-fg-muted hover:border-fg-subtle/60 hover:text-fg",
      )}
    >
      {children}
      {typeof count === "number" ? (
        <span
          className={cx(
            "tabular rounded-full px-1 text-[10.5px]",
            active ? "bg-fg-inverse/20" : "bg-surface-hover",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

export interface MenuProps {
  trigger: React.ReactNode;
  align?: "left" | "right";
  children?: React.ReactNode;
  className?: string;
}

/** Disclosure list used for account and row actions. */
export function Menu({ trigger, align = "right", children, className }: MenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cx("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-1.5 rounded-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
              "slip absolute z-50 mt-1.5 min-w-52 overflow-hidden rounded-control border border-line-strong bg-surface py-1 shadow-overlay",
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

export interface MenuItemProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon?: LucideIcon;
  danger?: boolean;
}

export function MenuItem({ icon: Icon, children, danger, ...props }: MenuItemProps) {
  return (
    <button
      type="button"
      role="menuitem"
      className={cx(
        "flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[12.5px] font-medium transition",
        danger
          ? "text-danger-600 hover:bg-danger-50"
          : "text-fg-muted hover:bg-surface-hover hover:text-fg",
      )}
      {...props}
    >
      {Icon ? <Icon className="h-3.5 w-3.5 text-fg-subtle" strokeWidth={1.85} /> : null}
      {children}
    </button>
  );
}

export { ChevronDown, Check };
