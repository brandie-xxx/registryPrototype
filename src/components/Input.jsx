import { useId } from "react";
import { cx } from "../lib/cx";

const fieldBase =
  "w-full rounded-control border bg-white text-[13.5px] text-ink-900 shadow-[inset_0_1px_1px_rgba(27,36,48,0.04)] transition placeholder:text-ink-300 focus:outline-none focus:ring-[3px] disabled:cursor-not-allowed disabled:bg-paper disabled:text-ink-400";

const variants = {
  default:
    "border-paper-line-strong hover:border-ink-300 focus:border-forest-500 focus:ring-forest-500/15",
  invalid:
    "border-danger-500/60 hover:border-danger-500 focus:border-danger-500 focus:ring-danger-500/15",
};

export function Field({
  label,
  hint,
  error,
  required,
  htmlFor,
  children,
  className,
}) {
  return (
    <div className={cx("min-w-0 space-y-1.5", className)}>
      {label ? (
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor={htmlFor}
            className="text-[12.5px] font-semibold text-ink-700"
          >
            {label}
            {required ? (
              <span className="ml-0.5 text-danger-500" aria-hidden="true">
                *
              </span>
            ) : null}
          </label>
          {hint ? (
            <span className="text-right text-[11.5px] font-normal leading-tight text-ink-400">
              {hint}
            </span>
          ) : null}
        </div>
      ) : null}
      {children}
      {error ? (
        <p className="text-[12px] font-medium text-danger-600">{error}</p>
      ) : null}
    </div>
  );
}

export function TextInput({ className, invalid, ...props }) {
  return (
    <input
      className={cx(
        fieldBase,
        variants[invalid ? "invalid" : "default"],
        "h-9.5 px-3",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function TextArea({ className, invalid, rows = 3, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cx(
        fieldBase,
        variants[invalid ? "invalid" : "default"],
        "resize-y px-3 py-2 leading-relaxed",
        className,
      )}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
}

export function Select({ className, invalid, children, ...props }) {
  return (
    <div className="relative">
      <select
        className={cx(
          fieldBase,
          variants[invalid ? "invalid" : "default"],
          "h-9.5 cursor-pointer appearance-none pr-9 pl-3",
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
        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <path d="m6 8 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

export function Checkbox({ label, description, className, id, ...props }) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <label
      htmlFor={inputId}
      className={cx(
        "flex cursor-pointer items-start gap-2.5 rounded-control py-1",
        className,
      )}
    >
      <input
        id={inputId}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-paper-line-strong accent-forest-600"
        {...props}
      />
      <span className="text-[13px] leading-snug text-ink-700">
        <span className="font-medium">{label}</span>
        {description ? (
          <span className="mt-0.5 block text-[12px] text-ink-500">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

export function SearchInput({ className, ...props }) {
  return (
    <div className={cx("relative", className)}>
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
      >
        <circle cx="9" cy="9" r="5.5" />
        <path d="m13.2 13.2 3 3" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        className={cx(
          fieldBase,
          variants.default,
          "h-9 pl-9 pr-3 [&::-webkit-search-cancel-button]:appearance-none",
        )}
        {...props}
      />
    </div>
  );
}
