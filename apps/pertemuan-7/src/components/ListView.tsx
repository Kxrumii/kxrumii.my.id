import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { playSound } from '../audio/sound';
import { categoryLabel } from '../data/works';
import { useReducedMotion } from '../hooks/useReducedMotion';
import type { Work } from '../types';
import { pushLayer, settleLayers, topIndex, type PreviewLayer } from '../utils/previewStack';
import { coverImage, workNumber } from '../utils/works';
import { TransitionLink } from './TransitionLink';
import { WorkCover } from './WorkCover';

interface ListViewProps {
  works: Work[];
}

const FOLLOW = 0.18;
/** Jeda sebelum preview disembunyikan setelah keluar dari judul: cukup buat pindah ke judul sebelahnya. */
const HIDE_DELAY_MS = 90;
/** Lama animasi sembunyi (harus sama dengan transisi `.list-preview-inner` di works.css). */
const HIDE_MS = 380;

/**
 * Karya sebagai judul besar di tengah. Hover satu judul meredupkan yang lain dan memunculkan cover-nya, yang
 * mengikuti kursor (cuma di perangkat pointer; pas reduced motion cover diam di tempat). Gaya rujukan:
 * - preview muncul dengan membesar dari kecil;
 * - pindah ke judul lain, cover baru membesar di atas cover lama sampai menutupinya (tumpukan layer);
 * - keluar dari judul, preview mengecil dan hilang, nggak menempel sampai judul berikutnya.
 */
export function ListView({ works }: ListViewProps) {
  const reducedMotion = useReducedMotion();
  const [stack, setStack] = useState<readonly PreviewLayer[]>([]);
  const [visible, setVisible] = useState(false);
  const preview = useRef<HTMLDivElement>(null);
  const target = useRef({ x: 0, y: 0 });
  const position = useRef({ x: 0, y: 0, raf: 0, placed: false });
  const nextKey = useRef(0);
  const hideTimer = useRef(0);
  const clearTimer = useRef(0);
  const following = stack.length > 0;
  // Begitu pointer keluar dari judul, preview diam di tempat (termasuk saat mengecil keluar), jadi nggak
  // ikut terseret ke arah kursor pergi. Masuk judul lagi = mengikuti lagi.
  const tracking = useRef(false);

  // Cover semua karya dimuat duluan, biar layer yang membesar nggak kosong.
  useEffect(() => {
    for (const work of works) {
      const src = coverImage(work);
      if (src) new Image().src = src;
    }
  }, [works]);

  useEffect(
    () => () => {
      window.clearTimeout(hideTimer.current);
      window.clearTimeout(clearTimer.current);
    },
    [],
  );

  // Preview mengikuti kursor selama tampil; loop-nya jalan selama masih ada isi (termasuk saat mengecil keluar).
  useEffect(() => {
    const p = position.current;
    if (!following) {
      cancelAnimationFrame(p.raf);
      p.raf = 0;
      p.placed = false;
      return;
    }
    const tick = () => {
      const el = preview.current;
      if (!el) return;
      const k = reducedMotion || !p.placed ? 1 : tracking.current ? FOLLOW : 0;
      p.x += (target.current.x - p.x) * k;
      p.y += (target.current.y - p.y) * k;
      p.placed = true;
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(-4deg)`;
      p.raf = requestAnimationFrame(tick);
    };
    p.raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(p.raf);
      p.raf = 0;
    };
  }, [following, reducedMotion]);

  if (works.length === 0) return <p className="empty">No works yet.</p>;

  const show = (index: number) => {
    tracking.current = true;
    window.clearTimeout(hideTimer.current);
    window.clearTimeout(clearTimer.current);
    nextKey.current += 1;
    const key = nextKey.current;
    setStack((current) => pushLayer(current, index, key));
    setVisible(true);
  };

  const hide = (delay: number) => {
    tracking.current = false;
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      setVisible(false);
      // Tumpukan dikosongkan setelah preview selesai mengecil.
      window.clearTimeout(clearTimer.current);
      clearTimer.current = window.setTimeout(() => setStack([]), HIDE_MS);
    }, delay);
  };

  const hovered = visible ? topIndex(stack) : null;

  return (
    <div
      className="list"
      onPointerMove={(event) => {
        target.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerLeave={() => hide(0)}
    >
      <ol className="list-items">
        {works.map((work, index) => (
          <li key={work.slug} className="list-item" style={{ '--i': index } as CSSProperties}>
            <TransitionLink
              to={`/work/${work.slug}`}
              className={`list-link${hovered === index ? ' hovered' : ''}`}
              onPointerEnter={(event) => {
                if (event.pointerType === 'mouse' || event.pointerType === 'pen') {
                  target.current = { x: event.clientX, y: event.clientY };
                  show(index);
                }
                playSound('hover');
              }}
              onPointerLeave={(event) => {
                if (event.pointerType === 'mouse' || event.pointerType === 'pen') hide(HIDE_DELAY_MS);
              }}
              onFocus={() => hide(0)}
              onClick={() => playSound('click')}
            >
              <span className="list-meta">
                {workNumber(index)} · {categoryLabel(work)}
              </span>
              <span className="list-mask">
                <span className="list-title">{work.title}</span>
              </span>
            </TransitionLink>
          </li>
        ))}
      </ol>
      <div ref={preview} className={`list-preview${visible ? ' show' : ''}`} aria-hidden="true">
        <div className="list-preview-inner">
          {stack.map((layer) => (
            <div
              key={layer.key}
              className={`list-preview-layer${layer.animate ? ' is-entering' : ''}`}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) setStack((current) => settleLayers(current, layer.key));
              }}
            >
              <WorkCover work={works[layer.index]} number={workNumber(layer.index)} eager />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
