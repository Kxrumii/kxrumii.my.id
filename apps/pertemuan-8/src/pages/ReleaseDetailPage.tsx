import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { MetaList } from '../components/MetaList';
import { NextRelease } from '../components/NextRelease';
import { NoteForm } from '../components/NoteForm';
import { SaveButton } from '../components/SaveButton';
import { SleeveArt } from '../components/SleeveArt';
import { StatusView } from '../components/StatusView';
import { Tracklist } from '../components/Tracklist';
import { VideoLightbox } from '../components/VideoLightbox';
import { VinylDisc } from '../components/VinylDisc';
import { useCrate } from '../context/CrateContext';
import { usePageTitle } from '../hooks/usePageTitle';
import { useStageScene } from '../hooks/useStageScene';
import { useRelease } from '../hooks/useRelease';
import { ApiError, errorMessage } from '../services/http';
import { musicBrainzReleaseUrl } from '../services/musicbrainz';
import { REGION_LABEL } from '../utils/catalog';
import { formatDuration, padIndex, typeLabel } from '../utils/format';

/** Detail rilisan berdasarkan MBID di URL (dynamic route). */
export function ReleaseDetailPage() {
  const { releaseId } = useParams<{ releaseId: string }>();
  const { releases, byId } = useCrate();
  const detail = useRelease(releaseId);
  const [playing, setPlaying] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLDivElement>(null);

  // Ringkasan dari crate bisa langsung tampil selagi detailnya dimuat. Lookup detail
  // nggak membawa alias artis, jadi nama Latin-nya tetap diambil dari crate.
  const fromCrate = releaseId ? byId.get(releaseId) : undefined;
  const summary = detail.data
    ? { ...detail.data, artistLatin: detail.data.artistLatin ?? fromCrate?.artistLatin ?? null }
    : fromCrate;
  usePageTitle(summary ? `${summary.title} — ${summary.artist}` : 'Rilisan');

  const inCrate = summary !== undefined && summary.order >= 0 && releases.length > 0;
  const next = inCrate ? releases[(summary.order + 1) % releases.length] : undefined;
  // Panggung 3D: sleeve + piringan menempel di kotak hero, piringan berikutnya di bawah.
  useStageScene(
    () =>
      summary
        ? { mode: 'detail', hero: summary, heroEl: heroRef.current, next: next ?? null, nextEl: nextRef.current }
        : null,
    `detail:${summary?.id ?? ''}:${next?.id ?? ''}`,
  );

  if (detail.status === 'error' && !summary) {
    const notFound = detail.error instanceof ApiError && detail.error.kind === 'not-found';
    return (
      <StatusView
        kind="error"
        title={notFound ? 'Rilisan nggak ditemukan.' : 'Rilisan gagal dimuat.'}
        message={notFound ? `Nggak ada rilisan dengan ID “${releaseId}”.` : errorMessage(detail.error)}
        action={
          <>
            {!notFound && <button type="button" className="btn btn--solid" onClick={detail.retry}>Coba lagi</button>}
            <Link to="/catalog" className="btn">Kembali ke Index</Link>
          </>
        }
      />
    );
  }

  if (!summary) {
    return <StatusView kind="loading" title="Membuka rilisan…" message="Mengambil metadata dari MusicBrainz." />;
  }

  const full = detail.data;

  return (
    <article className="detail">
      <div className="detail__hero">
        <div ref={heroRef} className="detail__visual">
          <VinylDisc id={summary.id} spinning className="detail__disc" />
          <SleeveArt id={summary.id} title={summary.title} artist={summary.artist} size={500} loading="eager" className="detail__sleeve" />
        </div>

        <div className="detail__head">
          <p className="eyebrow">
            {inCrate ? `Rilisan ${padIndex(summary.order + 1, releases.length)} / ${padIndex(releases.length, releases.length)}` : 'Di luar crate'}
            {summary.region && ` · ${REGION_LABEL[summary.region]}`}
          </p>
          <h1 className="detail__title">{summary.title}</h1>
          <p className="detail__artist">
            {summary.artist}
            {summary.artistLatin && <small>{summary.artistLatin}</small>}
          </p>

          <MetaList
            className="detail__meta"
            items={[
              { label: 'Rilis', value: summary.date ?? '—' },
              { label: 'Format', value: typeLabel(summary.type) },
              { label: 'Label', value: full ? full.pressing.label ?? '—' : '…' },
              { label: 'Pressing', value: full ? [full.pressing.format, full.pressing.country].filter(Boolean).join(' · ') || '—' : '…' },
              { label: 'Durasi', value: full ? formatDuration(full.totalMs) : '…' },
              { label: 'Track', value: full ? full.tracks.length : '…' },
              { label: 'Pressing vinyl', value: full ? (full.vinylPressings > 0 ? `${full.vinylPressings} di MusicBrainz` : 'Belum ada') : '…' },
              { label: 'Genre', value: (full?.genres ?? summary.tags).join(', ') || '—' },
            ]}
          />

          <div className="detail__actions">
            {summary.youtubeId && (
              <button type="button" className="btn btn--solid" onClick={() => setPlaying(true)}>
                <span aria-hidden="true">▶</span> Putar {summary.featuredTrack ?? 'video'}
              </button>
            )}
            <SaveButton release={summary} />
            <a href="#catatan" className="btn">Tulis catatan</a>
            <a href={musicBrainzReleaseUrl(summary.id)} className="btn" target="_blank" rel="noreferrer">
              MusicBrainz ↗
            </a>
          </div>
        </div>
      </div>

      <div className="detail__body">
        <section className="detail__tracks" aria-labelledby="tracklist-heading">
          <h2 id="tracklist-heading" className="section-title">Tracklist</h2>
          {detail.status === 'loading' && (
            <StatusView kind="loading" title="Membaca tracklist…" message="Memilih pressing vinyl dan mengambil daftar lagunya." />
          )}
          {detail.status === 'error' && (
            <StatusView
              kind="error"
              title="Tracklist gagal dimuat."
              message={errorMessage(detail.error)}
              action={<button type="button" className="btn btn--solid" onClick={detail.retry}>Coba lagi</button>}
            />
          )}
          {full && <Tracklist tracks={full.tracks} />}
        </section>

        <section id="catatan" className="detail__note" aria-labelledby="note-heading">
          <h2 id="note-heading" className="section-title">Catatan dengar</h2>
          <p className="muted">Catatanmu disimpan di browser ini dan muncul di halaman Koleksi.</p>
          <NoteForm key={summary.id} release={summary} />
        </section>
      </div>

      {next && <NextRelease release={next} total={releases.length} discRef={nextRef} />}

      {summary.youtubeId && (
        <VideoLightbox
          open={playing}
          videoId={summary.youtubeId}
          title={`${summary.featuredTrack ?? summary.title} — ${summary.artist}`}
          onClose={() => setPlaying(false)}
        />
      )}
    </article>
  );
}
