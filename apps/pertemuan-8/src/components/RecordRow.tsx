import { useRef } from 'react';
import type { useRowMotion } from '../hooks/useRowMotion';
import type { ReleaseSummary } from '../types';
import { RecordSleeve } from './RecordSleeve';

interface RecordRowProps {
  releases: readonly ReleaseSummary[];
  /** Sleeve fokus (indeks bulat terdekat dari posisi engine). */
  active: number;
  /** Sorotan hover sedang penuh. */
  hovering: boolean;
  motion: ReturnType<typeof useRowMotion>;
  onOpen: (index: number, source: Element) => void;
}

/**
 * Jajaran sleeve diagonal. Semua sleeve di-mount sekali (crate cuma 18), posisinya ditulis langsung oleh
 * engine (`useRowMotion`), jadi nggak ada mount/decode gambar di tengah gerakan. Komponen ini cuma
 * menangani pointer:
 * - cuma sleeve fokus yang bisa di-hover dan dibuka;
 * - klik sleeve lain = geser jajaran ke sleeve itu;
 * - layar sentuh: tap pertama di fokus menyorot, tap kedua membuka.
 */
export function RecordRow({ releases, active, hovering, motion, onOpen }: RecordRowProps) {
  const pointerType = useRef('mouse');

  return (
    <ul className="row">
      {releases.map((release, index) => {
        const isFocus = index === active;
        return (
          <li key={release.id} ref={motion.itemRef(index)} className={`row__item${isFocus ? ' is-focus' : ''}`}>
            <a
              href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
              className="row__link"
              tabIndex={isFocus ? 0 : -1}
              aria-label={isFocus ? `Open ${release.title} by ${release.artist}` : `Move to ${release.title}`}
              draggable={false}
              onPointerDown={(event) => {
                pointerType.current = event.pointerType;
              }}
              onPointerEnter={(event) => event.pointerType === 'mouse' && isFocus && motion.setHover(true)}
              onPointerLeave={(event) => event.pointerType === 'mouse' && motion.setHover(false)}
              onFocus={() => isFocus && motion.setHover(true)}
              onBlur={() => motion.setHover(false)}
              onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                event.preventDefault();
                if (motion.consumeDrag()) return;
                if (!isFocus) {
                  motion.goTo(index);
                  return;
                }
                if (pointerType.current !== 'mouse' && !hovering) {
                  motion.setHover(true);
                  return;
                }
                onOpen(index, event.currentTarget);
              }}
            >
              <RecordSleeve id={release.id} title={release.title} artist={release.artist} size={500} />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
