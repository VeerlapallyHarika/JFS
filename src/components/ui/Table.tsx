import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export interface Column<T> {
  key: string;
  header: ReactNode;
  /** Cell renderer. */
  cell: (row: T) => ReactNode;
  className?: string;
  /** Hide on small screens. */
  secondary?: boolean;
}

export interface TableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  empty?: ReactNode;
  onRowClick?: (row: T) => void;
  className?: string;
}

/**
 * Responsive data table.
 *
 * On narrow screens the table becomes a stacked card list so content stays
 * readable without horizontal scrolling.
 */
export function Table<T>({
  caption,
  columns,
  rows,
  rowKey,
  empty,
  onRowClick,
  className,
}: TableProps<T>) {
  if (rows.length === 0 && empty) return <>{empty}</>;

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-navy-100 bg-white", className)}>
      {/* Desktop table */}
      <table className="hidden w-full border-collapse text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-navy-100 bg-surface-subtle">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-navy-500",
                  column.className,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn(
                "border-b border-navy-100 last:border-0",
                onRowClick && "cursor-pointer hover:bg-brand-50/50",
              )}
            >
              {columns.map((column) => (
                <td key={column.key} className={cn("px-4 py-3.5 align-middle text-navy-800", column.className)}>
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Mobile stacked list */}
      <ul className="divide-y divide-navy-100 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="p-4">
            <dl className="space-y-2">
              {columns.map((column) => (
                <div key={column.key} className="flex items-start justify-between gap-4">
                  <dt className="shrink-0 text-xs font-semibold uppercase tracking-wide text-navy-500">
                    {typeof column.header === "string" ? column.header : column.key}
                  </dt>
                  <dd className="min-w-0 text-right text-sm text-navy-800">
                    {column.cell(row)}
                  </dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
    </div>
  );
}
