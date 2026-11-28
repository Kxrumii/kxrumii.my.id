import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { MetaList } from '../components/MetaList';
import { NextRelease } from '../components/NextRelease';
import { NoteForm } from '../components/NoteForm';
import { SaveButton } from '../components/SaveButton';
import { StatusView } from '../components/StatusView';
import { Tracklist } from '../components/Tracklist';
import { VideoLightbox } from '../components/VideoLightbox';
import { RecordSleeve } from '../components/RecordSleeve';
import { useCrate } from '../context/CrateContext';
import { crate } from '../data/crate';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRelease } from '../hooks/useRelease';
import { HERO_TRANSITION } from '../hooks/useRecordNavigate';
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

  // Ringkasan dari crate bisa langsung tampil selagi detailnya dimuat. Lookup detail
  // nggak membawa alias artis, jadi nama Latin-nya tetap diambil dari crate.
  const fromCrate = releaseId ? byId.get(releaseId) : undefined;
  const summary = detail.data
    ? { ...detail.data, artistLatin: detail.data.artistLatin ?? fromCrate?.artistLatin ?? null }
    : fromCrate;
  usePageTitle(summary ? `${summary.title} — ${summary.artist}` : 'Rilisan');

  // Nomor arsip dari crate statis (tetap benar walau data crate dari API gagal dimuat).
  const inCrate = summary !== undefined && summary.order >= 0;
  const next = inCrate && releases.length > 0 ? releases[(summary.order + 1) % releases.length] : undefined;

  if (detail.status === 'error' && !summary) {
    const notFound = detail.error instanceof ApiError && detail.error.kind === 'not-found';
    return (
      <StatusView
        kind="error"
        title={notFound ? 'Rilisan nggak ditemukan.' : 'Rilisan gagal dimuat.'}
        message={notFound ? `Nggak ada rilisan dengan ID “${releaseId}”.` : errorMessage(detail.error)}
        action={
          <>
            {!notFound && <button type="button" className="cta cta--small" onClick={detail.retry}>Coba lagi</button>}
            <Link to="/catalog" className="text-link">Kembali ke Index</Link>
          </>
        }
      />
    );
  }

  if (!summary) {
    return <StatusView kind="loading" title="Membuka rilisan…" message="Mengambil metadata dari MusicBrainz." />;
  }

  const full = detail.data;
  const pending = '…';

  return (
    <article className="detail">
      <header className="detail__head">
        <h1 className="detail__title">{summary.title}</h1>
        <p className="detail__credits">
          <span className="label">Artis</span> {summary.artist}
          {summary.artistLatin && <> ({summary.artistLatin})</>}
          {full?.pressing.label && (
            <>
              <span className="label">Label</span> {full.pressing.label}
            </>
          )}
        </p>
        <MetaList
          className="meta-list--rows"
          items={[
            {
              label: 'Arsip',
              value: inCrate
                ? `${padIndex(summary.order + 1, crate.length)} / ${crate.length}${summary.region ? ` · ${REGION_LABEL[summary.region]}` : ''}`
                : 'Di luar crate',
            },
            { label: 'Rilis', value: summary.date ?? '—' },
            { label: 'Format', value: typeLabel(summary.type) },
            { label: 'Pressing', value: full ? [full.pressing.format, full.pressing.country].filter(Boolean).join(' · ') || '—' : pending },
            { label: 'Durasi', value: full ? formatDuration(full.totalMs) : pending },
            { label: 'Track', value: full ? full.tracks.length : pending },
            { label: 'Genre', value: (full?.genres ?? summary.tags).join(', ') || '—' },
          ]}
        />
      </header>

      <div className="detail__stage">
        <span className="plus plus--tl" aria-hidden="true" />
        <span className="plus plus--tr" aria-hidden="true" />
        <div className="detail__record">
          <RecordSleeve
            id={summary.id}
            title={summary.title}
            artist={summary.artist}
            out
            transitionName={HERO_TRANSITION}
          />
        </div>
        <span className="plus plus--bl" aria-hidden="true" />
        <span className="plus plus--br" aria-hidden="true" />
      </div>

      <div className="detail__ctas">
        {summary.youtubeId && (
          <button type="button" className="cta" onClick={() => setPlaying(true)}>
            Putar {summary.featuredTrack ?? 'video'}
          </button>
        )}
        <SaveButton release={summary} large />
        <a href="#catatan" className="cta">Tulis catatan</a>
      </div>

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
            action={<button type="button" className="cta cta--small" onClick={detail.retry}>Coba lagi</button>}
          />
        )}
        {full && <Tracklist tracks={full.tracks} />}
        {full && (
          <p className="detail__source">
            Pressing {full.pressing.format ?? ''} {full.pressing.country ?? ''} · {full.vinylPressings} pressing vinyl tercatat ·{' '}
            <a href={musicBrainzReleaseUrl(summary.id)} target="_blank" rel="noreferrer" className="text-link">
              Lihat di MusicBrainz ↗
            </a>
          </p>
        )}
      </section>

      <section id="catatan" className="detail__note" aria-labelledby="note-heading">
        <h2 id="note-heading" className="section-title">Catatan dengar</h2>
        <p className="muted">Disimpan di browser ini dan muncul di halaman Koleksi.</p>
        <NoteForm key={summary.id} release={summary} />
      </section>

      {next && <NextRelease release={next} total={releases.length} />}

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
