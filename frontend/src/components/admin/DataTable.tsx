import { useState, type ReactNode } from "react";
import { EmptyState } from "../ui/EmptyState";
import { Pagination } from "./Pagination";
import { rangeSummary } from "./rangeSummary";

export interface Column<T> {
  header: string;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  rowKey: (row: T) => string | number;
  pageSize?: number;
  emptyMessage?: string;
  searchLabel?: string;
  query?: string;
  matches?: (row: T, query: string) => boolean;
  toolbar?: ReactNode;
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  pageSize = 10,
  emptyMessage = "Nothing here yet.",
  searchLabel,
  query: externalQuery,
  matches,
  toolbar,
}: DataTableProps<T>) {
  const [requestedPage, setPage] = useState(0);
  const [ownQuery, setQuery] = useState("");
  const external = externalQuery !== undefined;
  const query = externalQuery ?? ownQuery;
  const ownSearch = searchLabel !== undefined && !external;
  const searchable =
    matches !== undefined && (searchLabel !== undefined || external);
  const filtered =
    searchable && query.trim() !== ""
      ? rows.filter((row) => matches(row, query))
      : rows;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const page = Math.min(requestedPage, totalPages - 1);

  if (rows.length === 0) {
    return (
      <>
        {toolbar && <div className="table-toolbar">{toolbar}</div>}
        <EmptyState>{emptyMessage}</EmptyState>
      </>
    );
  }

  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <>
      {(ownSearch || toolbar) && (
        <div className="table-search filters">
          {ownSearch && (
            <>
              <input
                type="search"
                value={query}
                placeholder={searchLabel}
                aria-label={searchLabel}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(0);
                }}
              />
            </>
          )}
          {toolbar && <div className="table-search__action">{toolbar}</div>}
        </div>
      )}
      {filtered.length === 0 && (
        <EmptyState kind="no-match">Nothing matches.</EmptyState>
      )}
      <div
        className="table-wrap table-wrap--sticky"
        hidden={filtered.length === 0}
      >
        <table className="table table--cards">
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column.header} scope="col">
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={rowKey(row)}>
                {columns.map((column) => (
                  <td key={column.header} data-label={column.header}>
                    <TableCell>{column.render(row)}</TableCell>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={setPage}
        summary={
          (searchable || totalPages > 1) && filtered.length > 0
            ? rangeSummary(page, pageSize, visible.length, filtered.length)
            : undefined
        }
      />
    </>
  );
}

function TableCell({ children }: { children: ReactNode }) {
  const empty =
    children === null ||
    children === undefined ||
    children === false ||
    children === "";
  return empty ? null : <span className="table__cell">{children}</span>;
}
