import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { InfoPanel } from '../components/InfoPanel';
import { RecordRow } from '../components/RecordRow';
import { StatusView } from '../components/StatusView';
import { VideoLightbox } from '../components/VideoLightbox';
import { useCrate } from '../context/CrateContext';
import { useLoader } from '../context/LoaderContext';
import { useArchiveFocus } from '../hooks/useArchiveFocus';
import { usePageTitle } from '../hooks/usePageTitle';
import { useRecordNavigate } from '../hooks/useRecordNavigate';
import { useShelfControls } from '../hooks/useShelfControls';
import { errorMessage } from '../services/http';
import { padIndex } from '../utils/format';

/** Halaman utama: jajaran sleeve yang bisa digeser, plus kartu info rilisan yang disorot. */
export function ArchivePage() {
  const { status, error, retry, releases } = useCrate();
  const { index, setIndex } = useArchiveFocus(releases);
  const { phase } = useLoader();
  // Local state: sleeve yang sedang di-hover/disorot dan lightbox video.
  const [hovered, setHovered] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const rowRef = useRef<HTMLDivElement>(null);
  const open = useRecordNavigate();
  const shown = releases[hovered ?? index];
  usePageTitle(shown ? `${shown.title} — ${shown.artist}` : null);

  const step = (direction: 1 | -1) => {
    setHovered(null);
    setIndex(index + direction);
  };

  useShelfControls(rowRef, {
    enabled: status === 'success' && !playing && phase === 'done',
    onStep: step,
    onOpen: () => releases[index] && open(`/catalog/${releases[index].id}`, rowRef.current?.querySelector('.is-focus .record')),
  });

  if (status === 'error') {
    return (
      <div className="archive archive--status">
        <StatusView
          kind="error"
          title="Arsip belum bisa dibuka."
          message={errorMessage(error)}
          action={<button type="button" className="cta cta--small" onClick={retry}>Coba lagi</button>}
        />
      </div>
    );
  }

  if (status === 'loading' || !shown) {
    return (
      <div className="archive archive--status">
        <StatusView kind="loading" title="Menyiapkan piringan…" message="Mengambil data rilisan dari MusicBrainz." />
      </div>
    );
  }

  return (
    <div className="archive">
      <div ref={rowRef} className="archive__stage">
        <RecordRow
          releases={releases}
          focus={index}
          hovered={hovered}
          intro={phase === 'loading'}
          onHover={setHovered}
          onOpen={(target, source) => open(`/catalog/${releases[target].id}`, source)}
        />
      </div>

      <InfoPanel release={shown} onPlay={() => setPlaying(true)} />

      <div className="archive__controls">
        <span className="archive__hint">Scroll · drag · ← →</span>
        <span className="archive__index" aria-label={`Rilisan ${index + 1} dari ${releases.length}`}>
          {padIndex(index + 1, releases.length)} / {releases.length}
        </span>
        <button type="button" className="text-link" disabled={index === 0} onClick={() => step(-1)}>
          ← Sebelumnya
        </button>
        <button type="button" className="text-link" disabled={index === releases.length - 1} onClick={() => step(1)}>
          Berikutnya →
        </button>
        <Link to="/catalog" className="text-link">Lihat semua</Link>
      </div>

      {shown.youtubeId && (
        <VideoLightbox
          open={playing}
          videoId={shown.youtubeId}
          title={`${shown.featuredTrack ?? shown.title} — ${shown.artist}`}
          onClose={() => setPlaying(false)}
        />
      )}
    </div>
  );
}
