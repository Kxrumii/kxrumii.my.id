import { useCallback, useMemo } from 'react';
import { FilterSelect } from '../components/FilterSelect';
import { Pagination } from '../components/Pagination';
import { ReleaseRow } from '../components/ReleaseRow';
import { SearchBar } from '../components/SearchBar';
import { StatusView } from '../components/StatusView';
import { useCrate } from '../context/CrateContext';
import { crate } from '../data/crate';
import { useCatalogParams } from '../hooks/useCatalogParams';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStageScene } from '../hooks/useStageScene';
import { HIDDEN } from '../scene/types';
import { errorMessage } from '../services/http';
import { decadeOptions, queryCatalog, REGION_OPTIONS, SORT_OPTIONS, TYPE_OPTIONS } from '../utils/catalog';

/** Index: semua rilisan dengan search, filter, sort, dan pagination di URL. */
export function CatalogPage() {
  usePageTitle('Index');
  useStageScene(() => HIDDEN, 'hidden');
  const { status, error, retry, releases } = useCrate();
  const { params, update, reset, isFiltered } = useCatalogParams();
  const result = useMemo(() => queryCatalog(releases, params), [releases, params]);
  const decades = useMemo(
    () => [{ value: '', label: 'Semua dekade' }, ...decadeOptions(releases).map((d) => ({ value: String(d), label: `${d}-an` }))],
    [releases],
  );
  const onSearch = useCallback((q: string) => update({ q }, { replace: true }), [update]);

  return (
    <section className="index-page">
      <header className="page-head">
        <h1 className="page-title">Index</h1>
        <p className="page-lede">
          {crate.length} rilisan, dibagi rata antara lagu Barat, J-pop, dan Indonesia. Cari, saring, lalu
          buka salah satu untuk melihat tracklist dan pressing vinyl-nya.
        </p>
      </header>

      <div className="controls">
        <SearchBar value={params.q} onSearch={onSearch} />
        <FilterSelect label="Wilayah" value={params.region} options={REGION_OPTIONS} onChange={(region) => update({ region })} />
        <FilterSelect label="Format" value={params.type} options={TYPE_OPTIONS} onChange={(type) => update({ type })} />
        <FilterSelect
          label="Dekade"
          value={params.decade === null ? '' : String(params.decade)}
          options={decades}
          onChange={(value) => update({ decade: value ? Number(value) : null })}
        />
        <FilterSelect label="Urutkan" value={params.sort} options={SORT_OPTIONS} onChange={(sort) => update({ sort })} />
      </div>

      {status === 'loading' && (
        <StatusView kind="loading" title="Memuat index…" message={`Mengambil ${crate.length} rilisan dari MusicBrainz.`}>
          <ul className="skeleton-list" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => <li key={i} />)}
          </ul>
        </StatusView>
      )}

      {status === 'error' && (
        <StatusView
          kind="error"
          title="Index gagal dimuat."
          message={errorMessage(error)}
          action={<button type="button" className="btn btn--solid" onClick={retry}>Coba lagi</button>}
        />
      )}

      {status === 'success' && result.total === 0 && (
        <StatusView
          kind="empty"
          title="Nggak ada rilisan yang cocok."
          message={params.q ? `Belum ada yang cocok dengan “${params.q}”. Coba kata lain atau longgarkan filternya.` : 'Coba longgarkan filternya.'}
          action={<button type="button" className="btn btn--solid" onClick={reset}>Reset pencarian</button>}
        />
      )}

      {status === 'success' && result.total > 0 && (
        <>
          <div className="result-bar">
            <p role="status">
              Menampilkan {result.start}–{result.start + result.items.length - 1} dari {result.total} rilisan
              {isFiltered && ' (tersaring)'}
            </p>
            {isFiltered && (
              <button type="button" className="link-button" onClick={reset}>Reset</button>
            )}
          </div>
          <ul className="release-list">
            {result.items.map((release) => (
              <ReleaseRow key={release.id} release={release} total={releases.length} />
            ))}
          </ul>
          <Pagination
            page={result.page}
            totalPages={result.totalPages}
            onChange={(page) => {
              update({ page });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </>
      )}
    </section>
  );
}
