import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { MetaList } from '../components/MetaList';
import { NextRecord } from '../components/NextRecord';
import { StatusView } from '../components/StatusView';
import { Tracklist } from '../components/Tracklist';
import { Transport } from '../components/Transport';
import { Turntable } from '../components/Turntable';
import { useCrate } from '../context/CrateContext';
import { PlayerProvider } from '../context/PlayerContext';
import { crate } from '../data/crate';
import { useCoverPalette } from '../hooks/useCoverPalette';
import { usePageTitle } from '../hooks/usePageTitle';
import { HERO_TRANSITION } from '../hooks/useRecordNavigate';
import { useRelease } from '../hooks/useRelease';
import { ApiError, errorMessage } from '../services/http';
import { musicBrainzReleaseUrl } from '../services/musicbrainz';
import { REGION_LABEL } from '../utils/catalog';
import { formatDuration, padIndex, typeLabel } from '../utils/format';

/** Warna halaman ikut cover album; dilepas lagi saat keluar dari detail (transisinya lewat @property di CSS). */
function useAlbumColors(releaseId: string | undefined) {
  const palette = useCoverPalette(releaseId);
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--page-bg', palette.bg);
    root.setProperty('--page-surface', palette.surface);
    root.setProperty('--page-accent', palette.accent);
  }, [palette]);
  useEffect(
    () => () => {
      const root = document.documentElement.style;
      root.removeProperty('--page-bg');
      root.removeProperty('--page-surface');
      root.removeProperty('--page-accent');
    },
    [],
  );
}

/** Detail rilisan berdasarkan MBID di URL (dynamic route): turntable + liner notes + player. */
export function ReleaseDetailPage() {
  const { releaseId } = useParams<{ releaseId: string }>();
  const { releases, byId } = useCrate();
  const detail = useRelease(releaseId);
  useAlbumColors(releaseId);

  // Ringkasan dari crate bisa langsung tampil selagi detailnya dimuat. Lookup detail nggak membawa
  // alias artis, jadi nama Latin-nya tetap diambil dari crate.
  const fromCrate = releaseId ? byId.get(releaseId) : undefined;
  const summary = detail.data ? { ...detail.data, artistLatin: detail.data.artistLatin ?? fromCrate?.artistLatin ?? null } : fromCrate;
  usePageTitle(summary ? `${summary.title} — ${summary.artist}` : 'Record');

  const inCrate = summary !== undefined && summary.order >= 0;
  const next = inCrate && releases.length > 0 ? releases[(summary.order + 1) % releases.length] : undefined;

  if (detail.status === 'error' && !summary) {
    const notFound = detail.error instanceof ApiError && detail.error.kind === 'not-found';
    return (
      <StatusView
        kind="error"
        title={notFound ? 'Record not found.' : 'The record could not be loaded.'}
        message={notFound ? `There is no release with ID “${releaseId}”.` : errorMessage(detail.error)}
        action={
          <>
            {!notFound && <button type="button" className="cta cta--small" onClick={detail.retry}>Try again</button>}
            <Link to="/catalog" className="text-link">Back to the catalog</Link>
          </>
        }
      />
    );
  }

  if (!summary) {
    return <StatusView kind="loading" title="Opening the sleeve…" message="Fetching metadata from MusicBrainz." />;
  }

  const full = detail.data;
  const pending = '…';
  const playableCount = full ? full.tracks.filter((track) => track.previewUrl).length : 0;

  return (
    <PlayerProvider key={summary.id} tracks={full?.tracks ?? []}>
      <article className="player-page">
        <div className="player-page__main">
        <div className="player-page__deck">
          <Turntable id={summary.id} title={summary.title} artist={summary.artist} transitionName={HERO_TRANSITION} />
          <Transport />
        </div>

        <div className="player-page__notes">
          <header className="liner">
            <p className="liner__no mono">
              {inCrate ? `No. ${padIndex(summary.order + 1, crate.length)} / ${crate.length}` : 'Outside the crate'}
              {summary.region && ` · ${REGION_LABEL[summary.region]}`}
            </p>
            <h1 className="liner__title">{summary.title}</h1>
            <p className="liner__artist">
              {summary.artist}
              {summary.artistLatin && <span className="mono"> {summary.artistLatin}</span>}
            </p>
          </header>

          <MetaList
            className="meta-list--liner"
            items={[
              { label: 'Released', value: summary.date ?? '—' },
              { label: 'Format', value: typeLabel(summary.type) },
              { label: 'Label', value: full ? full.pressing.label ?? '—' : pending },
              { label: 'Cat. no.', value: full ? full.pressing.catalogNumber ?? '—' : pending },
              { label: 'Pressing', value: full ? [full.pressing.format, full.pressing.country].filter(Boolean).join(' · ') || '—' : pending },
              { label: 'Vinyl pressings', value: full ? full.vinylPressings : pending },
              { label: 'Length', value: full ? formatDuration(full.totalMs) : pending },
              { label: 'Genre', value: (full?.genres ?? summary.tags).join(', ') || '—' },
            ]}
          />

          <section className="liner__tracks" aria-labelledby="tracklist-heading">
            <div className="liner__heading">
              <h2 id="tracklist-heading" className="section-title">Tracklist</h2>
              {full && (
                <p className="mono muted">
                  {playableCount} / {full.tracks.length} with previews
                </p>
              )}
            </div>
            {detail.status === 'loading' && (
              <StatusView kind="loading" title="Reading the tracklist…" message="Picking a vinyl pressing and listing its sides." />
            )}
            {detail.status === 'error' && (
              <StatusView
                kind="error"
                title="The tracklist could not be loaded."
                message={errorMessage(detail.error)}
                action={<button type="button" className="cta cta--small" onClick={detail.retry}>Try again</button>}
              />
            )}
            {full && <Tracklist />}
          </section>

          {full && (
            <p className="liner__source mono">
              Data{' '}
              <a href={musicBrainzReleaseUrl(summary.id)} target="_blank" rel="noreferrer" className="text-link">MusicBrainz ↗</a>
              {' · '}Cover{' '}
              <a href="https://coverartarchive.org/" target="_blank" rel="noreferrer" className="text-link">Cover Art Archive ↗</a>
              {' · '}30-second previews courtesy of{' '}
              {full.albumUrl ? (
                <a href={full.albumUrl} target="_blank" rel="noreferrer" className="text-link">Apple Music ↗</a>
              ) : (
                'Apple Music'
              )}
            </p>
          )}
        </div>
        </div>

        {next && <NextRecord release={next} total={releases.length} />}
      </article>
    </PlayerProvider>
  );
}
