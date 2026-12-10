import { cx } from "../lib/cx";

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  render?: (row: T, index: number) => React.ReactNode;
  align?: "left" | "right";
  className?: string;
}

export interface DataTableProps<T> {
  columns: Column<T>[];
  rows: T[];
  getRowKey?: (row: T, index: number) => React.Key;
  onRowClick?: (row: T) => void;
  empty?: React.ReactNode;
  caption?: string;
  rowClassName?: (row: T, index: number) => string | undefined;
  className?: string;
  dense?: boolean;
  minWidth?: number;
}

/**
 * DataTable — compact, zoomable rows under a quiet sticky header.
 * Rows are keyboard-activatable when `onRowClick` is provided.
 */
export default function DataTable<T>({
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
}: DataTableProps<T>) {
  const interactive = Boolean(onRowClick);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTableRowElement>, row: T) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onRowClick?.(row);
    }
  };

  return (
    <div className={cx("zoomable-table overflow-x-auto", className)}>
      <table className="w-full text-left" style={{ minWidth }}>
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr className="border-b border-line bg-surface-raised">
            {columns.map((column, index) => (
              <th
                key={column.key}
                scope="col"
                className={cx(
                  "px-4 text-[10.5px] font-semibold uppercase leading-tight tracking-[0.09em] text-fg-subtle",
                  dense ? "py-1.5" : "py-2",
                  /[A-Z]{2,}|ID/.test(String(column.header)) ? "whitespace-nowrap" : "",
                  column.align === "right" && "text-right",
                  column.className ?? (index === columns.length - 1 && "pr-4"),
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
              <td colSpan={columns.length} className="px-4 py-12 text-center">
                {empty ?? <p className="text-[12.5px] text-fg-subtle">Nothing to show yet.</p>}
              </td>
            </tr>
          ) : (
            rows.map((row, index) => (
              <tr
                key={getRowKey ? getRowKey(row, index) : index}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={interactive ? 0 : undefined}
                onKeyDown={interactive ? (event) => handleKeyDown(event, row) : undefined}
                className={cx(
                  "border-b border-line transition-colors last:border-0",
                  interactive &&
                    "cursor-pointer hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none",
                  rowClassName?.(row, index),
                )}
              >
                {columns.map((column, columnIndex) => (
                  <td
                    key={column.key}
                    className={cx(
                      "px-4 align-middle text-[12.5px] text-fg-muted",
                      dense ? "py-2" : "py-2.5",
                      column.align === "right" && "text-right",
                      column.className ?? (columnIndex === columns.length - 1 && "pr-4"),
                    )}
                  >
                    {column.render
                      ? column.render(row, index)
                      : ((row as Record<string, React.ReactNode>)[column.key] ?? null)}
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
