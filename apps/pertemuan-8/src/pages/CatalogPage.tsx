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
import { errorMessage } from '../services/http';
import { enterIndex } from '../utils/transition';
import { decadeOptions, matchingTrack, queryCatalog, LANGUAGE_OPTIONS, SORT_OPTIONS, TYPE_OPTIONS } from '../utils/catalog';

/** Catalog: semua rilisan dengan search, filter, sort, dan pagination di URL. */
export function CatalogPage() {
  usePageTitle('Catalog');
  const { status, error, retry, releases } = useCrate();
  const { params, update, reset, isFiltered } = useCatalogParams();
  const result = useMemo(() => queryCatalog(releases, params), [releases, params]);
  const decades = useMemo(
    () => [{ value: '', label: 'All decades' }, ...decadeOptions(releases).map((d) => ({ value: String(d), label: `${d}s` }))],
    [releases],
  );
  const onSearch = useCallback((q: string) => update({ q }, { replace: true }), [update]);

  return (
    <section className="index-page">
      <header className="page-head" data-enter="" style={enterIndex(0)}>
        <h1 className="page-title">Catalog</h1>
      </header>

      <div className="controls" data-enter="" style={enterIndex(1)}>
        <SearchBar value={params.q} onSearch={onSearch} />
        <FilterSelect label="Language" value={params.language} options={LANGUAGE_OPTIONS} onChange={(language) => update({ language })} />
        <FilterSelect label="Format" value={params.type} options={TYPE_OPTIONS} onChange={(type) => update({ type })} />
        <FilterSelect
          label="Decade"
          value={params.decade === null ? '' : String(params.decade)}
          options={decades}
          onChange={(value) => update({ decade: value ? Number(value) : null })}
        />
        <FilterSelect label="Sort" value={params.sort} options={SORT_OPTIONS} onChange={(sort) => update({ sort })} />
      </div>

      {status === 'loading' && (
        <StatusView enter={2} kind="loading" title="Loading the catalog…" message={`Fetching ${crate.length} records from MusicBrainz.`}>
          <ul className="skeleton-list" aria-hidden="true">
            {Array.from({ length: 6 }, (_, i) => <li key={i} />)}
          </ul>
        </StatusView>
      )}

      {status === 'error' && (
        <StatusView
          enter={2}
          kind="error"
          title="The catalog could not be loaded."
          message={errorMessage(error)}
          action={<button type="button" className="cta cta--small" onClick={retry}>Try again</button>}
        />
      )}

      {status === 'success' && result.total === 0 && (
        <StatusView
          enter={2}
          kind="empty"
          title="No records match."
          message={params.q ? `Nothing matches “${params.q}”. Try another word or loosen the filters.` : 'Try loosening the filters.'}
          action={<button type="button" className="cta cta--small" onClick={reset}>Reset search</button>}
        />
      )}

      {status === 'success' && result.total > 0 && (
        <>
          <div className="result-bar" data-enter="" style={enterIndex(2)}>
            <p role="status">
              Showing {result.start}–{result.start + result.items.length - 1} of {result.total} records
              {isFiltered && ' (filtered)'}
            </p>
            {isFiltered && (
              <button type="button" className="link-button" onClick={reset}>Reset</button>
            )}
          </div>
          <ul className="release-list">
            {result.items.map((release, index) => (
              <ReleaseRow
                key={release.id}
                release={release}
                total={releases.length}
                track={matchingTrack(release, params.q)}
                enter={3 + index}
              />
            ))}
          </ul>
          <Pagination
            enter={3 + result.items.length}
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
