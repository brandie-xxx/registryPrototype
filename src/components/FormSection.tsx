import { cx } from "../lib/cx";

/** Numbered section used inside long intake and transaction forms. */
export interface FormSectionProps {
  step?: number | string;
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  actions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export default function FormSection({
  step,
  title,
  description,
  icon: Icon,
  actions,
  children,
  className,
}: FormSectionProps) {
  return (
    <fieldset className={cx("min-w-0", className)}>
      <legend className="sr-only">{title}</legend>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2">
        <div className="flex items-center gap-2">
          {step ? (
            <span className="tabular flex h-5 w-5 items-center justify-center rounded-full bg-forest-50 text-[10.5px] font-semibold text-forest-700 ring-1 ring-inset ring-forest-600/20">
              {step}
            </span>
          ) : Icon ? (
            <Icon className="h-3.5 w-3.5 text-fg-subtle" strokeWidth={1.85} />
          ) : null}
          <div>
            <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.09em] text-fg">
              {title}
            </h3>
            {description ? (
              <p className="mt-0.5 text-[11.5px] text-fg-subtle">{description}</p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </fieldset>
  );
}
