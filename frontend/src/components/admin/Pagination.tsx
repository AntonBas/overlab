interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  summary?: string;
}

export function Pagination({
  page,
  totalPages,
  onChange,
  summary,
}: PaginationProps) {
  if (totalPages <= 1 && !summary) {
    return null;
  }
  return (
    <div className="table-footer">
      {summary ? (
        <span className="muted table-count">{summary}</span>
      ) : (
        <span />
      )}
      {totalPages > 1 && (
        <nav className="pagination" aria-label="Pagination">
          <button
            type="button"
            className="button button--ghost"
            disabled={page === 0}
            onClick={() => onChange(page - 1)}
          >
            Previous
          </button>
          <span className="muted">
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            className="button button--ghost"
            disabled={page + 1 >= totalPages}
            onClick={() => onChange(page + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
