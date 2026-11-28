import type { CSSProperties } from 'react';
import { coverUrl, type CoverSize } from '../services/coverArt';
import { SleeveArt } from './SleeveArt';

interface RecordSleeveProps {
  id: string;
  title: string;
  artist: string;
  size?: CoverSize;
  /** Piringan selalu keluar (statis, lewat CSS). Di Archive, posisinya ditulis engine gerak. */
  out?: boolean;
  /** Piringan keluar saat sleeve di-hover (kartu "album berikutnya"). */
  hoverOut?: boolean;
  /** Nama view transition, buat sleeve yang "terbang" antar-halaman. */
  transitionName?: string;
  className?: string;
}

/**
 * Sleeve album persegi dengan piringan vinyl di dalamnya. Lapisannya dipisah supaya tiap gerakan cuma
 * mengubah transform/opacity satu lapisan: `vinyl` (geser keluar), `disc` (putar), `sheen` (pantulan
 * cahaya yang diam), dan `shade` (overlay gelap untuk sleeve yang nggak disorot).
 */
export function RecordSleeve({ id, title, artist, size = 500, out = false, hoverOut = false, transitionName, className = '' }: RecordSleeveProps) {
  return (
    <div
      className={`record${out ? ' is-out' : ''}${hoverOut ? ' is-hover-out' : ''} ${className}`}
      style={transitionName ? ({ viewTransitionName: transitionName } as CSSProperties) : undefined}
      data-record-hero={transitionName ? '' : undefined}
    >
      <div className="record__vinyl" aria-hidden="true">
        <div className="record__disc">
          <div className="record__label" style={{ backgroundImage: `url("${coverUrl(id, 250)}")` }} />
        </div>
        <div className="record__sheen" />
      </div>
      <SleeveArt id={id} title={title} artist={artist} size={size} loading="eager" className="record__sleeve" />
      <div className="record__shade" aria-hidden="true" />
    </div>
  );
}
