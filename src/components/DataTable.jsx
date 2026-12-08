import { cx } from "../lib/cx";

/**
 * DataTable shell — sticky header, comfortable rows, optional row click.
 * Columns: [{ key, header, render(row), className, align }]
 */
export default function DataTable({
  columns,
  rows,
  getRowKey,
  onRowClick,
  empty,
  caption,
  rowClassName,
  className,
  dense,
  minWidth = 560,
}) {
  const interactive = Boolean(onRowClick);

  const handleKeyDown = (event, row) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowClick(row);
    }
  };

  return (
    <div className={cx("overflow-x-auto", className)}>
      <table className="w-full text-left" style={{ minWidth }}>
        {caption ? (
          <caption className="sr-only">{caption}</caption>
        ) : null}
        <thead>
          <tr className="border-b border-paper-line bg-paper-raised">
            {columns.map((column, index) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  "px-5 text-[11px] font-semibold uppercase leading-tight tracking-[0.1em] text-ink-400",
                  dense ? "py-2" : "py-2.5",
                  // Headers may wrap; IDs and short tokens stay on one line
                  /[A-Z]{2,}|ID/.test(column.header) ? "whitespace-nowrap" : "",
                  column.align === "right" && "text-right",
                  // Last column hugs the trailing edge of the card
                  column.className ?? (index === columns.length - 1 && "pr-6"),
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-5 py-14 text-center">
                {empty ?? (
                  <p className="text-[13px] text-ink-400">Nothing to show yet.</p>
                )}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={getRowKey ? getRowKey(row, index) : index}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={interactive ? 0 : undefined}
                onKeyDown={
                  interactive ? (event) => handleKeyDown(event, row) : undefined
                }
                className={cx(
                  "border-b border-paper-line/70 transition-colors last:border-0",
                  interactive &&
                    "cursor-pointer hover:bg-paper-raised focus-visible:bg-paper-raised focus-visible:outline-none",
                  rowClassName?.(row, index),
                )}
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={cx(
                      "px-5 align-middle text-[13.5px] text-ink-700",
                      dense ? "py-2.5" : "py-3.5",
                      column.align === "right" && "text-right",
                      column.className ??
                        (columnIndex === columns.length - 1 && "pr-6"),
                    )}
                  >
                    {column.render
                      ? column.render(row, index)
                      : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
