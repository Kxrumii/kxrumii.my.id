import type { CSSProperties } from 'react';
import type { ReleaseSummary } from '../types';
import { SleeveArt } from './SleeveArt';
import { VinylDisc } from './VinylDisc';

interface RecordCrateProps {
  releases: readonly ReleaseSummary[];
  focus: number;
  onSelect: (index: number) => void;
  /** Sleeve di luar radius ini nggak dirender. */
  radius?: number;
}

/**
 * Rak vinyl versi CSS 3D. Dipakai sebagai fallback (tanpa WebGL / reduced
 * motion) dan sebagai tampilan awal sebelum scene Three.js siap.
 */
export function RecordCrate({ releases, focus, onSelect, radius = 6 }: RecordCrateProps) {
  return (
    <div className="crate" aria-hidden="true">
      {releases.map((release, index) => {
        const offset = index - focus;
        if (Math.abs(offset) > radius) return null;
        const active = offset === 0;
        return (
          <div
            key={release.id}
            className={`crate__item${active ? ' is-active' : ''}`}
            style={{ '--offset': offset, '--abs': Math.abs(offset), zIndex: 100 - Math.abs(offset) } as CSSProperties}
            onClick={() => onSelect(index)}
          >
            <VinylDisc id={release.id} spinning={active} className="crate__disc" />
            <SleeveArt
              id={release.id}
              title={release.title}
              artist={release.artist}
              size={active ? 500 : 250}
              loading={Math.abs(offset) <= 2 ? 'eager' : 'lazy'}
              className="crate__sleeve"
            />
          </div>
        );
      })}
    </div>
  );
}
