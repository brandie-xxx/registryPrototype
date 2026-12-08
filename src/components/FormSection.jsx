import { cx } from "../lib/cx";

/**
 * FormSection — numbered section used inside long intake / transaction forms.
 */
export default function FormSection({
  step,
  title,
  description,
  icon: Icon,
  actions,
  children,
  className,
}) {
  return (
    <fieldset className={cx("min-w-0", className)}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-paper-line pb-2.5">
        <div className="flex items-center gap-2.5">
          {step ? (
            <span className="tabular flex h-6 w-6 items-center justify-center rounded-full bg-forest-600/10 text-[11.5px] font-semibold text-forest-700 ring-1 ring-inset ring-forest-600/20">
              {step}
            </span>
          ) : Icon ? (
            <Icon className="h-4 w-4 text-ink-400" strokeWidth={1.8} />
          ) : null}
          <div>
            <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-ink-800">
              {title}
            </h3>
            {description ? (
              <p className="mt-0.5 text-[12.5px] text-ink-500">{description}</p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </fieldset>
  );
}
