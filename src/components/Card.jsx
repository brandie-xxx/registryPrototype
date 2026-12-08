import { cx } from "../lib/cx";

/**
 * Card — surface primitive. `as` lets a card be a section, article, form…
 */
export function Card({ as: Tag = "section", className, children, ...props }) {
  return (
    <Tag
      className={cx(
        "rounded-card border border-paper-line bg-white shadow-card",
        className,
      )}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({
  title,
  description,
  icon: Icon,
  actions,
  eyebrow,
  className,
  children,
}) {
  return (
    <header
      className={cx(
        "flex flex-wrap items-start justify-between gap-3 border-b border-paper-line px-5 py-4",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-3">
        {Icon ? (
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-900/[0.04] text-ink-500 ring-1 ring-inset ring-ink-900/[0.06]">
            <Icon className="h-4 w-4" strokeWidth={1.8} />
          </span>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? (
            <p className="mb-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="truncate text-[15px] font-semibold text-ink-900">
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[13px] leading-snug text-ink-500">
              {description}
            </p>
          ) : null}
        </div>
      </div>
      {actions || children ? (
        <div className="flex shrink-0 items-center gap-2">{actions ?? children}</div>
      ) : null}
    </header>
  );
}

export function CardBody({ className, children, ...props }) {
  return (
    <div className={cx("p-5", className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children }) {
  return (
    <footer
      className={cx(
        "flex items-center justify-between gap-3 rounded-b-card border-t border-paper-line bg-paper-raised px-5 py-3",
        className,
      )}
    >
      {children}
    </footer>
  );
}

export default Card;
