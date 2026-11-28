import type { CSSProperties } from 'react';
import { coverUrl, type CoverSize } from '../services/coverArt';
import { SleeveArt } from './SleeveArt';

interface RecordSleeveProps {
  id: string;
  title: string;
  artist: string;
  size?: CoverSize;
  /** Piringan selalu keluar (hero detail). Tanpa ini, piringan keluar saat hover/fokus. */
  out?: boolean;
  /** Disorot dari luar (mis. tap pertama di layar sentuh). */
  active?: boolean;
  /** Nama view transition, buat sleeve yang "terbang" antar-halaman. */
  transitionName?: string;
  className?: string;
}

/**
 * Sleeve album persegi dengan piringan vinyl di dalamnya. Piringan cuma
 * bergeser keluar (tanpa berputar) saat di-hover, difokus, atau aktif.
 */
export function RecordSleeve({ id, title, artist, size = 500, out = false, active = false, transitionName, className = '' }: RecordSleeveProps) {
  return (
    <div
      className={`record${out ? ' is-out' : ''}${active ? ' is-active' : ''} ${className}`}
      style={transitionName ? ({ viewTransitionName: transitionName } as CSSProperties) : undefined}
      data-record-hero={transitionName ? '' : undefined}
    >
      <div className="record__vinyl" aria-hidden="true">
        <div className="record__label" style={{ backgroundImage: `url("${coverUrl(id, 250)}")` }} />
      </div>
      <SleeveArt id={id} title={title} artist={artist} size={size} loading="eager" className="record__sleeve" />
    </div>
  );
}
