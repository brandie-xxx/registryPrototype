import { useId } from "react";
import { cx } from "../lib/cx";

export interface FieldProps {
  label?: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
  children?: React.ReactNode;
  className?: string;
}

/* Fields sit on the theme's surface colour, with an inset hairline that reads
   on both themes. Focus rings use the accent token. */
const fieldBase =
  "w-full rounded-sm border bg-surface text-[13px] text-fg shadow-[inset_0_1px_1px_rgba(0,0,0,0.03)] transition-colors placeholder:text-fg-subtle focus:outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:text-fg-subtle";

const variants = {
  default: "border-line-strong hover:border-fg-subtle/60 focus:border-accent focus:ring-accent/20",
  invalid:
    "border-danger-500/60 hover:border-danger-500 focus:border-danger-500 focus:ring-danger-500/20",
};

export function Field({ label, hint, error, required, htmlFor, children, className }: FieldProps) {
  return (
    <div className={cx("min-w-0 space-y-1", className)}>
      {label ? (
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor={htmlFor} className="text-[12px] font-semibold text-fg-muted">
            {label}
            {required ? (
              <span className="ml-0.5 text-danger-500" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {hint ? (
            <span className="text-right text-[11px] font-normal leading-tight text-fg-subtle">
              {hint}
            </span>
          ) : null}
        </div>
      ) : null}
      {children}
      {error ? <p className="text-[11.5px] font-medium text-danger-600">{error}</p> : null}
    </div>
  );
}

type Invalid = { invalid?: boolean };

export function TextInput({
  className,
  invalid,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & Invalid) {
  return (
    <input
      className={cx(fieldBase, variants[invalid ? "invalid" : "default"], "h-9 px-2.5", className)}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function TextArea({
  className,
  invalid,
  rows = 3,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & Invalid) {
  return (
    <textarea
      rows={rows}
      className={cx(
        fieldBase,
        variants[invalid ? "invalid" : "default"],
        "resize-y px-2.5 py-2 leading-relaxed",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({
  className,
  invalid,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & Invalid) {
  return (
    <div className="relative">
      <select
        className={cx(
          fieldBase,
          variants[invalid ? "invalid" : "default"],
          "h-9 cursor-pointer appearance-none pl-2.5 pr-8",
          className,
        )}
        aria-invalid={invalid || undefined}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Checkbox({
  label,
  description,
  className,
  id,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  label?: React.ReactNode;
  description?: React.ReactNode;
}) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <label
      htmlFor={inputId}
      className={cx("flex cursor-pointer items-start gap-2.5 rounded-sm py-1", className)}
    >
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-line-strong accent-forest-600"
        {...props}
      />
      <span className="text-[12.5px] leading-snug text-fg-muted">
        <span className="font-medium text-fg">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[11.5px] text-fg-subtle">{description}</span>
        ) : null}
      </span>
    </label>
  );
}

export function SearchInput({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cx("relative", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-fg-subtle"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13.2 13.2 3 3" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        className={cx(
          fieldBase,
          variants.default,
          "h-9 pl-8 pr-2.5 [&::-webkit-search-cancel-button]:appearance-none",
        )}
        {...props}
      />
    </div>
  );
}
