import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { CatalogParams } from '../types';
import { DEFAULT_PARAMS, parseCatalogParams, toSearchParams } from '../utils/catalog';

/**
 * URL state katalog: search, filter, sort, dan halaman tinggal di query string,
 * jadi bisa di-bookmark, dibagikan, dan ikut tombol Back/Forward.
 */
export function useCatalogParams() {
  const [search, setSearch] = useSearchParams();
  const params = useMemo(() => parseCatalogParams(search), [search]);

  const update = useCallback(
    (patch: Partial<CatalogParams>, options: { replace?: boolean } = {}) => {
      // Ganti filter apa pun = balik ke halaman 1, kecuali yang diganti memang halamannya.
      const next: CatalogParams = { ...params, ...patch, page: patch.page ?? 1 };
      setSearch(toSearchParams(next), { replace: options.replace ?? false });
    },
    [params, setSearch],
  );

  const reset = useCallback(() => setSearch(toSearchParams(DEFAULT_PARAMS)), [setSearch]);

  const isFiltered = params.q !== '' || params.language !== 'all' || params.type !== 'all' || params.decade !== null;

  return { params, update, reset, isFiltered };
}
