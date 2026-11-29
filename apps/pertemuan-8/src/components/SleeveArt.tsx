import { useState, type CSSProperties } from 'react';
import { coverUrl, type CoverSize } from '../services/coverArt';

interface SleeveArtProps {
  id: string;
  title: string;
  artist: string;
  size?: CoverSize;
  className?: string;
  /** Gambar di atas lipatan layar sebaiknya `eager`. */
  loading?: 'lazy' | 'eager';
  /** MBID kalau cover ini bisa jadi titik awal/akhir sleeve yang terbang antarhalaman. */
  heroId?: string;
}

/** Warna cadangan yang stabil per rilisan, buat sleeve yang cover-nya gagal dimuat. */
export function hueOf(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

/** Cover album persegi; kalau gagal, tampil sleeve tipografi polos. */
export function SleeveArt({ id, title, artist, size = 500, className = '', loading = 'lazy', heroId }: SleeveArtProps) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`sleeve-art ${className}`} style={{ '--hue': hueOf(id) } as CSSProperties} data-hero-id={heroId}>
      {failed ? (
        <div className="sleeve-art__fallback" aria-hidden="true">
          <span>{title}</span>
          <small>{artist}</small>
        </div>
      ) : (
        <img
          src={coverUrl(id, size)}
          alt={`Cover ${title} — ${artist}`}
          loading={loading}
          decoding="async"
          crossOrigin="anonymous"
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
