import { useEffect, useRef, useState } from 'react';
import type { ReleaseSummary } from '../types';

const LEAVE_MS = 450;

interface Shown {
  release: ReleaseSummary;
  leaving: boolean;
}

/**
 * Kiri atas Archive: cuma judul album dengan artis sebagai subjudul. Saat fokus berganti, judul lama
 * keluar sementara judul baru masuk (crossfade + geser), bukan langsung diganti.
 */
export function InfoPanel({ release }: { release: ReleaseSummary }) {
  const [shown, setShown] = useState<Shown[]>([{ release, leaving: false }]);
  const timer = useRef(0);

  useEffect(() => {
    setShown((current) => {
      if (current.some((item) => !item.leaving && item.release.id === release.id)) return current;
      return [...current.filter((item) => !item.leaving).map((item) => ({ ...item, leaving: true })), { release, leaving: false }];
    });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown((current) => current.filter((item) => !item.leaving)), LEAVE_MS);
  }, [release]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <section className="info-card" aria-live="polite" aria-atomic="true">
      {shown.map(({ release: item, leaving }) => (
        <div key={item.id} className={`info-card__entry${leaving ? ' is-leaving' : ''}`} aria-hidden={leaving || undefined}>
          <h1 className="info-card__title" data-title-id={item.id}>{item.title}</h1>
          <p className="info-card__artist">
            {item.artist}
            {item.artistLatin && <span className="info-card__latin"> · {item.artistLatin}</span>}
          </p>
        </div>
      ))}
    </section>
  );
}
