import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { ReleaseSummary } from '../types';

/**
 * Rilisan yang sedang difokuskan di rak disimpan di `?r=<id>` (URL state),
 * jadi refresh atau link yang dibagikan membuka rak di posisi yang sama.
 */
export function useArchiveFocus(releases: readonly ReleaseSummary[]) {
  const [search, setSearch] = useSearchParams();
  const id = search.get('r');

  const index = useMemo(() => {
    const found = releases.findIndex((release) => release.id === id);
    return found >= 0 ? found : 0;
  }, [releases, id]);

  const setIndex = useCallback(
    (next: number) => {
      if (releases.length === 0) return;
      const clamped = Math.min(releases.length - 1, Math.max(0, next));
      const params = new URLSearchParams(search);
      if (clamped === 0) params.delete('r');
      else params.set('r', releases[clamped].id);
      setSearch(params, { replace: true });
    },
    [releases, search, setSearch],
  );

  return { index, setIndex };
}
