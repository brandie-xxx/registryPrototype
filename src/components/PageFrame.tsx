import { cx } from "../lib/cx";

/**
 * PageFrame — the single page frame for the whole application.
 *
 * Every screen renders inside it, so widths, gutters and vertical rhythm are
 * identical everywhere. The width lives in `.page-frame` (src/index.css) and
 * is capped at 1240 px: wide enough for registry tables, narrow enough to read.
 */
export default function PageFrame({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return <div className={cx("page-frame", className)}>{children}</div>;
}
