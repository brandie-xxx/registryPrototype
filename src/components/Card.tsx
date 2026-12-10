import { cx } from "../lib/cx";

type IconProps = React.ComponentType<{ className?: string; strokeWidth?: number }>;

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  /** Rendered element: section (default), article, form, div… */
  as?: React.ElementType;
}

/**
 * Card — surface primitive. `as` lets a card be a section, article or form.
 * Surfaces and borders are semantic tokens so cards follow the theme; the
 * softer `rounded-lg` (14 px) radius is shared with every panel in the app.
 */
export function Card({ as: Tag = "section", className, children, ...props }: CardProps) {
  return (
    <Tag className={cx("rounded-lg border border-line bg-surface shadow-card", className)} {...props}>
      {children}
    </Tag>
  );
}

export interface CardHeaderProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  icon?: IconProps;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

export function CardHeader({
  title,
  description,
  icon: Icon,
  actions,
  eyebrow,
  className,
  children,
}: CardHeaderProps) {
  return (
    <header
      className={cx(
        "flex flex-wrap items-start justify-between gap-x-3 gap-y-2 border-b border-line px-4 py-3",
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon ? (
          <span className="mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-surface-hover text-fg-muted ring-1 ring-inset ring-line">
            <Icon className="h-3.5 w-3.5" strokeWidth={1.85} />
          </span>
        ) : null}
        <div className="min-w-0">
          {eyebrow ? (
            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-[0.13em] text-fg-subtle">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="truncate text-[14px] font-semibold leading-tight text-fg">{title}</h2>
          {description ? (
            <p className="mt-0.5 text-[12px] leading-snug text-fg-muted">{description}</p>
          ) : null}
        </div>
      </div>
      {actions || children ? (
        <div className="flex shrink-0 items-center gap-1.5">{actions ?? children}</div>
      ) : null}
    </header>
  );
}

export function CardBody({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("p-4", className)} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <footer
      className={cx(
        "flex items-center justify-between gap-3 rounded-b-lg border-t border-line bg-surface-raised px-4 py-2.5",
        className,
      )}
    >
      {children}
    </footer>
  );
}

export default Card;
