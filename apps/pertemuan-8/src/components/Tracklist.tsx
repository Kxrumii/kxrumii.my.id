import type { Track } from '../types';
import { formatDuration } from '../utils/format';

/** Tracklist dikelompokkan per sisi piringan (SIDE A, SIDE B, …) kalau datanya ada. */
export function Tracklist({ tracks }: { tracks: Track[] }) {
  const groups = new Map<string, Track[]>();
  for (const track of tracks) {
    const key = track.side ? `Side ${track.side}` : 'Tracklist';
    groups.set(key, [...(groups.get(key) ?? []), track]);
  }

  if (tracks.length === 0) return <p className="muted">Tracklist belum tersedia di MusicBrainz.</p>;

  return (
    <div className="tracklist">
      {[...groups].map(([side, list]) => (
        <section key={side} className="tracklist__side">
          <h3 className="eyebrow">{side}</h3>
          <ol>
            {list.map((track) => (
              <li key={track.id} className={track.featured ? 'is-featured' : ''}>
                <span className="tracklist__no">{track.number}</span>
                <span className="tracklist__title">
                  {track.title}
                  {track.featured && <em>Track pilihan</em>}
                </span>
                <span className="tracklist__time">{formatDuration(track.lengthMs)}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
