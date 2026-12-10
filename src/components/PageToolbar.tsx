import { cx } from "../lib/cx";

/**
 * PageToolbar — the one row under the masthead on every screen.
 *
 * Left: filters or context for the view. Right: its actions. Sharing a
 * component keeps the gap, height and wrapping identical across screens.
 */
export default function PageToolbar({
  left,
  right,
  className,
}: {
  left?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cx(
        "mt-4 flex flex-col gap-2.5 border-b border-line pb-3 sm:flex-row sm:items-center sm:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2">{left}</div>
      {right ? <div className="flex shrink-0 flex-wrap items-center gap-2">{right}</div> : null}
    </div>
  );
}
