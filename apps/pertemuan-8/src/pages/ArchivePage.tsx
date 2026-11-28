import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { InfoPanel } from '../components/InfoPanel';
import { RecordCrate } from '../components/RecordCrate';
import { StatusView } from '../components/StatusView';
import { VideoLightbox } from '../components/VideoLightbox';
import { useCrate } from '../context/CrateContext';
import { useStage } from '../context/StageContext';
import { useArchiveFocus } from '../hooks/useArchiveFocus';
import { usePageTitle } from '../hooks/usePageTitle';
import { useShelfControls } from '../hooks/useShelfControls';
import { useStageScene } from '../hooks/useStageScene';
import { HIDDEN } from '../scene/types';
import { errorMessage } from '../services/http';

/** Halaman utama: rak vinyl yang bisa dibalik, plus panel info rilisan yang fokus. */
export function ArchivePage() {
  const { status, error, retry, releases } = useCrate();
  const { index, setIndex } = useArchiveFocus(releases);
  const [playing, setPlaying] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const focused = releases[index];
  const { stage, mode } = useStage();
  usePageTitle(focused ? `${focused.title} — ${focused.artist}` : null);

  useStageScene(
    () => (status === 'success' ? { mode: 'shelf', records: releases, focus: index } : HIDDEN),
    `shelf:${status}:${index}:${releases.length}`,
  );

  // Mode WebGL: klik/hover dicek lewat raycast ke sleeve 3D.
  const select = (next: number) => (next === index ? navigate(`/catalog/${releases[next].id}`) : setIndex(next));
  const pickIndex = (x: number, y: number) => {
    const id = mode === 'webgl' ? stage?.pick(x, y) : null;
    return id ? releases.findIndex((release) => release.id === id) : -1;
  };

  useShelfControls(stageRef, {
    enabled: status === 'success' && !playing,
    onStep: (direction) => setIndex(index + direction),
    onOpen: () => focused && navigate(`/catalog/${focused.id}`),
  });

  if (status === 'error') {
    return (
      <div className="archive archive--status">
        <StatusView
          kind="error"
          title="Arsip belum bisa dibuka."
          message={errorMessage(error)}
          action={<button type="button" className="btn btn--solid" onClick={retry}>Coba lagi</button>}
        />
      </div>
    );
  }

  if (status === 'loading' || !focused) {
    return (
      <div className="archive archive--status">
        <StatusView kind="loading" title="Menyiapkan rak vinyl…" message="Mengambil data rilisan dari MusicBrainz." />
      </div>
    );
  }

  return (
    <div className="archive">
      <div className="archive__intro">
        <p className="eyebrow">Arsip musik · Barat, J-pop, Indonesia</p>
        <p className="archive__lede">
          Balik rak ini satu per satu.<br />Tiap sleeve menyimpan satu piringan.
        </p>
      </div>

      <div
        ref={stageRef}
        className="archive__stage"
        onClick={(event) => {
          const hit = pickIndex(event.clientX, event.clientY);
          if (hit >= 0) select(hit);
        }}
        onPointerMove={(event) => {
          if (mode !== 'webgl' || event.buttons) return;
          event.currentTarget.style.cursor = pickIndex(event.clientX, event.clientY) >= 0 ? 'pointer' : '';
        }}
      >
        <RecordCrate releases={releases} focus={index} onSelect={select} />
      </div>

      <InfoPanel release={focused} index={index} total={releases.length} onPlay={() => setPlaying(true)} />

      <div className="archive__controls">
        <p className="eyebrow archive__hint">Scroll · drag · ← →</p>
        <div className="archive__buttons">
          <button type="button" className="btn btn--round" aria-label="Rilisan sebelumnya" disabled={index === 0} onClick={() => setIndex(index - 1)}>
            ←
          </button>
          <button
            type="button"
            className="btn btn--round"
            aria-label="Rilisan berikutnya"
            disabled={index === releases.length - 1}
            onClick={() => setIndex(index + 1)}
          >
            →
          </button>
        </div>
        <Link to="/catalog" className="archive__index-link">Lihat semua di Index ↗</Link>
      </div>

      {focused.youtubeId && (
        <VideoLightbox
          open={playing}
          videoId={focused.youtubeId}
          title={`${focused.featuredTrack ?? focused.title} — ${focused.artist}`}
          onClose={() => setPlaying(false)}
        />
      )}
    </div>
  );
}
