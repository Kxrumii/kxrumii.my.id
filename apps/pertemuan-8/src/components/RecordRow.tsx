import { useRef, type CSSProperties } from 'react';
import type { ReleaseSummary } from '../types';
import { rowSlots } from '../utils/row';
import { RecordSleeve } from './RecordSleeve';

interface RecordRowProps {
  releases: readonly ReleaseSummary[];
  focus: number;
  hovered: number | null;
  /** Selama loader: cuma sleeve fokus yang tampil, di tengah layar. */
  intro: boolean;
  onHover: (index: number | null) => void;
  onOpen: (index: number, source: Element) => void;
}

/**
 * Jajaran sleeve diagonal (CSS 3D). Hover/fokus menyorot satu sleeve dan
 * memunculkan piringannya; di layar sentuh, tap pertama menyorot dan tap
 * kedua membuka detail.
 */
export function RecordRow({ releases, focus, hovered, intro, onHover, onOpen }: RecordRowProps) {
  const pointerType = useRef('mouse');
  return (
    <ul className={`row${intro ? ' is-intro' : ''}${hovered !== null ? ' has-hover' : ''}`}>
      {rowSlots(releases.length, focus).map((slot) => {
        const release = releases[slot.index];
        const isHover = hovered === slot.index;
        return (
          <li
            key={release.id}
            className={`row__item${slot.offset === 0 ? ' is-focus' : ''}${isHover ? ' is-hover' : ''}`}
            style={{ '--offset': slot.offset, '--abs': slot.abs, '--dir': slot.dir, '--delay': `${slot.delay}ms`, zIndex: isHover ? 50 : 20 - slot.abs } as CSSProperties}
          >
            <a
              href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
              className="row__link"
              aria-label={`${release.title} — ${release.artist}`}
              onPointerDown={(event) => {
                pointerType.current = event.pointerType;
              }}
              onPointerEnter={(event) => event.pointerType === 'mouse' && onHover(slot.index)}
              onPointerLeave={(event) => event.pointerType === 'mouse' && onHover(null)}
              onFocus={() => onHover(slot.index)}
              onBlur={() => onHover(null)}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                event.preventDefault();
                // Layar sentuh: tap pertama cuma menyorot.
                if (pointerType.current !== 'mouse' && !isHover) {
                  onHover(slot.index);
                  return;
                }
                onOpen(slot.index, event.currentTarget);
              }}
            >
              <RecordSleeve id={release.id} title={release.title} artist={release.artist} size={slot.abs <= 1 ? 500 : 250} active={isHover} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
