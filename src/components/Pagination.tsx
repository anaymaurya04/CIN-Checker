interface PaginationProps {
  page: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  totalRows: number;
  onPageChange: (page: number) => void;
}

type PageItem = number | 'gap';

function getVisiblePages(current: number, total: number): PageItem[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const visible = new Set<number>([1, total, current - 1, current, current + 1]);
  const pages = [...visible].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const items: PageItem[] = [];

  pages.forEach((page, index) => {
    if (index > 0 && page - pages[index - 1] > 1) {
      items.push('gap');
    }
    items.push(page);
  });

  return items;
}

export function Pagination({
  page,
  totalPages,
  startIndex,
  endIndex,
  totalRows,
  onPageChange,
}: PaginationProps) {
  const pages = getVisiblePages(page, totalPages);
  const resultLabel = totalRows === 1 ? 'result' : 'results';

  return (
    <nav className="pagination" aria-label="Results pages">
      <p className="pagination-summary" aria-live="polite">
        Showing {startIndex}–{endIndex} of {totalRows} {resultLabel}
      </p>

      <div className="pagination-controls">
        <button
          type="button"
          className="page-button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
        >
          Previous
        </button>

        <div className="page-numbers">
          {pages.map((item, index) =>
            item === 'gap' ? (
              <span className="page-gap" key={`gap-${index}`} aria-hidden="true">
                …
              </span>
            ) : (
              <button
                type="button"
                className="page-button page-number"
                key={item}
                onClick={() => onPageChange(item)}
                aria-label={`Go to page ${item}`}
                aria-current={item === page ? 'page' : undefined}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <span className="page-indicator">
          Page {page} of {totalPages}
        </span>

        <button
          type="button"
          className="page-button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
