import { pageWindow } from '../utils/catalog';
import { enterIndex } from '../utils/transition';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  /** Urutan masuk berurutan (lihat `data-enter`). */
  enter?: number;
}

export function Pagination({ page, totalPages, onChange, enter = 0 }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Result pages" data-enter="" style={enterIndex(enter)}>
      <button type="button" className="text-link" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <span aria-hidden="true">←</span> Prev
      </button>
      <ol>
        {pageWindow(page, totalPages).map((n, index) =>
          n === null ? (
            <li key={`gap-${index}`} aria-hidden="true">…</li>
          ) : (
            <li key={n}>
              <button
                type="button"
                className={n === page ? 'is-current' : ''}
                aria-current={n === page ? 'page' : undefined}
                aria-label={`Page ${n}`}
                onClick={() => onChange(n)}
              >
                {String(n).padStart(2, '0')}
              </button>
            </li>
          ),
        )}
      </ol>
      <button type="button" className="text-link" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
