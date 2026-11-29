import { useState, type CSSProperties } from 'react';
import { usePlayer } from '../context/PlayerContext';
import type { Track } from '../types';
import { formatDuration } from '../utils/format';

/**
 * Tracklist interaktif, dikelompokkan per sisi piringan (Side A, Side B, …) kalau datanya ada.
 * Saat muncul, judul sisi dan lagu-lagunya masuk berurutan (CSS, `--row` per lagu).
 * Klik lagu = putar lagu itu; lagu yang nggak punya video resmi dinonaktifkan.
 */
export function Tracklist({ delayMs = 0 }: { delayMs?: number }) {
  const { tracks, current, playing, play, unavailable } = usePlayer();
  // Jeda masuk dikunci saat mount: kalau berubah di tengah animasi, CSS bakal mengulang animasinya.
  const [delay] = useState(delayMs);
  const groups = new Map<string, Array<{ track: Track; index: number }>>();
  tracks.forEach((track, index) => {
    const key = track.side ? `Side ${track.side}` : track.disc ? `Disc ${track.disc}` : 'Tracklist';
    groups.set(key, [...(groups.get(key) ?? []), { track, index }]);
  });

  if (tracks.length === 0) return <p className="muted">No tracklist on MusicBrainz yet.</p>;

  return (
    <div className="tracklist" style={{ '--tracks-delay': `${delay}ms` } as CSSProperties}>
      {[...groups].map(([side, list]) => (
        <section key={side} className="tracklist__side" style={{ '--row': list[0]?.index ?? 0 } as CSSProperties}>
          <h3 className="label">{side}</h3>
          <ol>
            {list.map(({ track, index }) => {
              const isCurrent = index === current;
              const blocked = unavailable.has(index);
              return (
                <li
                  key={track.id}
                  style={{ '--row': index } as CSSProperties}
                  className={`${isCurrent ? 'is-current' : ''}${isCurrent && playing ? ' is-playing' : ''}${blocked ? ' is-blocked' : ''}`}
                >
                  <button
                    type="button"
                    className="tracklist__row"
                    disabled={!track.previewUrl}
                    aria-current={isCurrent ? 'true' : undefined}
                    title={track.previewUrl ? undefined : 'No preview available'}
                    onClick={() => play(index)}
                  >
                    <span className="tracklist__no mono">
                      <span className="tracklist__eq" aria-hidden="true"><i /><i /><i /></span>
                      <span className="tracklist__num">{track.number}</span>
                    </span>
                    <span className="tracklist__title">
                      {track.title}
                      {track.featured && <em className="mono">Featured</em>}
                      {!track.previewUrl && <em className="mono">No preview</em>}
                      {blocked && <em className="mono">Unavailable here</em>}
                    </span>
                    <span className="tracklist__time mono">{formatDuration(track.lengthMs)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
