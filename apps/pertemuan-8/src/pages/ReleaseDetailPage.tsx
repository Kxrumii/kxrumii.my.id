import { useEffect, useRef, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { MetaList } from '../components/MetaList';
import { NextRecord } from '../components/NextRecord';
import { StatusView } from '../components/StatusView';
import { Tracklist } from '../components/Tracklist';
import { TransitionLink } from '../components/TransitionLink';
import { Transport } from '../components/Transport';
import { Turntable } from '../components/Turntable';
import { useCrate } from '../context/CrateContext';
import { PlayerProvider } from '../context/PlayerContext';
import { crate } from '../data/crate';
import { rememberRecord } from '../hooks/lastRecord';
import { useArrival } from '../hooks/useArrival';
import { useCoverPalette } from '../hooks/useCoverPalette';
import { useImagesReady } from '../hooks/useImagesReady';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRelease } from '../hooks/useRelease';
import { ApiError, errorMessage } from '../services/http';
import { musicBrainzReleaseUrl } from '../services/musicbrainz';
import { LANGUAGE_LABEL } from '../utils/catalog';
import { formatDuration, padIndex, typeLabel } from '../utils/format';
import { enterIndex } from '../utils/transition';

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

/** Jeda lagu pertama kalau tracklist langsung ada: menunggu blok tracklist (data-enter ke-4) mulai masuk. */
const TRACKS_AFTER_ENTER_MS = 420;
/** Jeda lagu pertama saat data baru tiba: menunggu status loading selesai keluar (loading-out di CSS). */
const TRACKS_AFTER_LOADING_MS = 200;

/** Nilai yang menunggu detail: bar berkilau selama loading, lalu nilainya naik masuk saat tiba. */
function Pending({ value }: { value: ReactNode | undefined }) {
  if (value === undefined) {
    return (
      <span className="pending" aria-hidden="true">
        <span />
      </span>
    );
  }
  return <span className="arrive">{value}</span>;
}

/** Detail rilisan berdasarkan MBID di URL (dynamic route): turntable + liner notes + player. */
export function ReleaseDetailPage() {
  const { releaseId } = useParams<{ releaseId: string }>();
  const { releases, byId } = useCrate();
  const detail = useRelease(releaseId);
  useAlbumColors(releaseId);
  const full = detail.data;
  const phase = useArrival(full !== undefined);
  useEffect(() => rememberRecord(releaseId ?? null), [releaseId]);
  // Urutan "vinyl jatuh" baru jalan setelah cover di turntable siap.
  const page = useRef<HTMLElement>(null);
  const coverReady = useImagesReady(page, '.turntable img');

  // Ringkasan dari crate bisa langsung tampil selagi detailnya dimuat. Lookup detail nggak membawa
  // alias artis, jadi nama Latin-nya tetap diambil dari crate.
  const fromCrate = releaseId ? byId.get(releaseId) : undefined;
  const summary = full ? { ...full, artistLatin: full.artistLatin ?? fromCrate?.artistLatin ?? null } : fromCrate;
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
            <TransitionLink to="/catalog" className="text-link">Back to the catalog</TransitionLink>
          </>
        }
      />
    );
  }

  if (!summary) {
    return <StatusView kind="loading" title="Opening the sleeve…" message="Fetching metadata from MusicBrainz." />;
  }

  const loading = detail.status === 'loading';
  const playableCount = full ? full.tracks.filter((track) => track.previewUrl).length : 0;

  return (
    <PlayerProvider key={summary.id} tracks={full?.tracks ?? []}>
      <article ref={page} className="player-page" data-state={phase} data-preparing={!coverReady || undefined} aria-busy={loading}>
        <div className="player-page__main">
          <div className="player-page__deck">
            <Turntable id={summary.id} title={summary.title} artist={summary.artist} cueing={loading} />
            <Transport cueing={loading} enter={3} />
          </div>

          <div className="player-page__notes">
            <header className="liner">
              <p className="liner__no mono" data-enter="" style={enterIndex(1)}>
                {inCrate ? `No. ${padIndex(summary.order + 1, crate.length)} / ${crate.length}` : 'Outside the crate'}
                {summary.language && ` · ${LANGUAGE_LABEL[summary.language]}`}
              </p>
              <h1 className="liner__title" data-enter="" style={enterIndex(1)}>
                {summary.title}
              </h1>
              <p className="liner__artist" data-enter="" style={enterIndex(2)}>
                {summary.artist}
                {summary.artistLatin && <span className="mono"> {summary.artistLatin}</span>}
              </p>
            </header>

            <div data-enter="" style={enterIndex(3)}>
              <MetaList
                className="meta-list--liner"
                items={[
                  { label: 'Released', value: summary.date ?? '—' },
                  { label: 'Format', value: typeLabel(summary.type) },
                  { label: 'Label', value: <Pending value={full && (full.pressing.label ?? '—')} /> },
                  { label: 'Cat. no.', value: <Pending value={full && (full.pressing.catalogNumber ?? '—')} /> },
                  {
                    label: 'Pressing',
                    value: <Pending value={full && ([full.pressing.format, full.pressing.country].filter(Boolean).join(' · ') || '—')} />,
                  },
                  { label: 'Vinyl pressings', value: <Pending value={full?.vinylPressings} /> },
                  { label: 'Length', value: <Pending value={full && formatDuration(full.totalMs)} /> },
                  { label: 'Genre', value: (full?.genres ?? summary.tags).join(', ') || '—' },
                ]}
              />
            </div>

            <section className="liner__tracks" aria-labelledby="tracklist-heading" data-enter="" style={enterIndex(4)}>
              <div className="liner__heading">
                <h2 id="tracklist-heading" className="section-title">Tracklist</h2>
                {full && (
                  <p className="mono muted arrive">
                    {playableCount} / {full.tracks.length} with previews
                  </p>
                )}
              </div>
              {detail.status === 'error' ? (
                <StatusView
                  kind="error"
                  title="The tracklist could not be loaded."
                  message={errorMessage(detail.error)}
                  action={<button type="button" className="cta cta--small" onClick={detail.retry}>Try again</button>}
                />
              ) : (
                <div className="liner__body">
                  {/* Lagu-lagunya masuk berurutan saat muncul: setelah status loading keluar, atau (kalau datanya
                      sudah ada sejak awal) setelah blok tracklist ikut masuk. */}
                  {full && <Tracklist delayMs={phase === 'ready' ? TRACKS_AFTER_ENTER_MS : TRACKS_AFTER_LOADING_MS} />}
                  {phase !== 'ready' && (
                    <div className={`liner__loading${phase === 'arriving' ? ' is-leaving' : ''}`}>
                      <StatusView kind="loading" title="Reading the tracklist…" message="Picking a vinyl pressing and listing its sides." />
                    </div>
                  )}
                </div>
              )}
            </section>

            {full && (
              <p className="liner__source mono arrive" data-enter="" style={enterIndex(5)}>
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
