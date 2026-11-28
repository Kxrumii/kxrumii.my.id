import { pageWindow } from '../utils/catalog';

interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="pagination" aria-label="Halaman hasil">
      <button type="button" className="btn btn--compact" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <span aria-hidden="true">←</span> Sebelumnya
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
                aria-label={`Halaman ${n}`}
                onClick={() => onChange(n)}
              >
                {String(n).padStart(2, '0')}
              </button>
            </li>
          ),
        )}
      </ol>
      <button type="button" className="btn btn--compact" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Berikutnya <span aria-hidden="true">→</span>
      </button>
    </nav>
  );
}
