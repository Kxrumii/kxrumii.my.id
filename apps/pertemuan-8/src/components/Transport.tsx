import { useRef, type CSSProperties } from 'react';
import { usePlayer } from '../context/PlayerContext';
import { playedFraction, seekTarget } from '../utils/player';
import { formatDuration } from '../utils/format';
import { enterIndex } from '../utils/transition';

/**
 * Kontrol putar: lagu sekarang, prev / play-pause / next, progress yang bisa di-seek, waktu, tautan
 * "Listen in full" ke Apple Music, dan pesan kalau preview gagal dimuat.
 */
export function Transport({ cueing = false, enter = 0 }: { cueing?: boolean; enter?: number }) {
  const { tracks, current, playing, started, snapshot, toggle, next, prev, seek, stalled } = usePlayer();
  const bar = useRef<HTMLDivElement>(null);
  const track = current === null ? null : tracks[current];
  const fraction = playedFraction(snapshot);

  const seekAt = (clientX: number) => {
    const rect = bar.current?.getBoundingClientRect();
    if (!rect || !started) return;
    seek(seekTarget(clientX, rect.left, rect.width, snapshot.duration));
  };

  return (
    <div className="transport" data-enter="" style={enterIndex(enter)}>
      <p className="transport__now" aria-live="polite">
        <span className="mono">{track ? (track.side ? `Side ${track.side} · ${track.number}` : `Track ${track.number}`) : 'Needle up'}</span>
        <strong>{track ? track.title : cueing ? 'Cueing the record…' : 'Pick a track, or drop the needle'}</strong>
      </p>
      <div className="transport__buttons">
        <button type="button" className="transport__button" onClick={prev} disabled={!started} aria-label="Previous track">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z" /></svg>
        </button>
        <button type="button" className="transport__button transport__button--main" onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
          {playing ? (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
          )}
        </button>
        <button type="button" className="transport__button" onClick={next} disabled={!started} aria-label="Next track">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z" /></svg>
        </button>
      </div>
      <div
        ref={bar}
        className="transport__bar"
        role="slider"
        tabIndex={started ? 0 : -1}
        aria-label="Seek"
        aria-valuemin={0}
        aria-valuemax={Math.round(snapshot.duration)}
        aria-valuenow={Math.round(snapshot.currentTime)}
        aria-valuetext={`${formatDuration(snapshot.currentTime * 1000)} of ${formatDuration(snapshot.duration * 1000)}`}
        onPointerDown={(event) => seekAt(event.clientX)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') seek(snapshot.currentTime + 5);
          else if (event.key === 'ArrowLeft') seek(snapshot.currentTime - 5);
        }}
      >
        <span className="transport__fill" style={{ '--fraction': fraction } as CSSProperties} />
      </div>
      <p className="transport__time mono">
        {formatDuration(snapshot.currentTime * 1000 || (started ? 0 : null))} <span>/</span>{' '}
        {formatDuration(snapshot.duration * 1000 || null)}
        <span className="transport__badge">30-sec preview</span>
        {track?.listenUrl && (
          <a href={track.listenUrl} target="_blank" rel="noreferrer" className="text-link transport__full">
            Listen in full ↗
          </a>
        )}
      </p>
      {snapshot.error !== null && (
        <p className="transport__error mono" role="alert">
          {stalled ? 'Several previews failed to load in a row, so playback stopped.' : 'This preview failed to load. Skipping to the next track…'}
        </p>
      )}
    </div>
  );
}
