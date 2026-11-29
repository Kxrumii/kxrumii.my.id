import { useEffect, useRef } from 'react';
import { accumulate, DRAIN_DELAY_MS, drain, edgeIntent, edgeOf, edgeReady, isComplete, normalizeWheel, type Edge } from '../utils/nextProgress';
import { useTransitionNavigate } from './useTransitionNavigate';

const KEY_STEP_PX = 140;
const TOUCH_GAIN = 1.6;
/** Ring penuh ditahan sebentar sebelum pindah, biar "penuh"-nya sempat kelihatan. */
const HOLD_FULL_MS = 160;
/** Di atas ini label berganti ke "Dropping the needle". */
const DROP_AT = 0.85;

/**
 * "Terus scroll ke album berikutnya" (diadaptasi dari useEdgeNavigation Task 7): begitu halaman mentok di
 * bawah, wheel / touch / ↓ PageDown berikutnya mengisi ring progres; penuh → ditahan sebentar, lalu album
 * berikutnya dibuka lewat View Transition arah `next`. Ring surut kalau input berhenti, dan input diabaikan
 * sesaat setelah tiba di halaman (momentum trackpad nggak boleh merantai album). Progres ditulis langsung
 * ke DOM: `--progress` (ring, piringan, sapuan warna), `data-stage` (label), dan angka persen.
 */
export function useNextRecord(next: string | null) {
  const go = useTransitionNavigate();
  const ring = useRef<HTMLElement | null>(null);
  const percent = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!next) return;
    let progress = 0;
    const arrivedAt = performance.now();
    let edge: Edge = null;
    let edgeSince: number | null = null;
    let lastInput = 0;
    let raf = 0;
    let lastFrame = 0;
    let done = false;
    let touchY: number | null = null;
    let holdTimer = 0;

    const readEdge = () => {
      const now = edgeOf(window.scrollY, window.innerHeight, document.documentElement.scrollHeight);
      if (now !== edge) {
        edge = now;
        edgeSince = now === null ? null : performance.now();
      }
    };
    let lastPercent = '';
    const render = () => {
      const node = ring.current;
      if (!node) return;
      node.style.setProperty('--progress', progress.toFixed(4));
      const stage = done || progress >= DROP_AT ? 'drop' : progress > 0.02 ? 'going' : 'idle';
      if (node.dataset.stage !== stage) node.dataset.stage = stage;
      const text = stage === 'idle' ? '' : ` · ${String(Math.round(progress * 100)).padStart(3, '0')}%`;
      if (percent.current && text !== lastPercent) {
        percent.current.textContent = text;
        lastPercent = text;
      }
    };
    const frame = (now: number) => {
      raf = 0;
      const dt = lastFrame ? (now - lastFrame) / 1000 : 0;
      lastFrame = now;
      if (now - lastInput > DRAIN_DELAY_MS) progress = drain(progress, dt);
      render();
      if (progress > 0 && !done) raf = requestAnimationFrame(frame);
      else lastFrame = 0;
    };
    const push = (deltaPx: number) => {
      if (done) return;
      readEdge();
      const now = performance.now();
      if (edgeIntent(edge, deltaPx) !== 'next') {
        if (deltaPx < 0 && progress > 0) progress = accumulate(progress, deltaPx);
      } else {
        if (!edgeReady(now, arrivedAt, edgeSince)) return;
        progress = accumulate(progress, deltaPx);
        lastInput = now;
        if (isComplete(progress)) {
          done = true;
          render();
          holdTimer = window.setTimeout(() => go(next, { direction: 'next' }), HOLD_FULL_MS);
          return;
        }
      }
      render();
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const onWheel = (event: WheelEvent) => push(normalizeWheel(event.deltaY, event.deltaMode, window.innerHeight));
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? null;
    };
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY;
      if (y === undefined || touchY === null) return;
      push((touchY - y) * TOUCH_GAIN);
      touchY = y;
    };
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable="true"]')) return;
      if (event.key === 'ArrowDown' || event.key === 'PageDown') push(KEY_STEP_PX);
    };

    readEdge();
    window.addEventListener('scroll', readEdge, { passive: true });
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(holdTimer);
      window.removeEventListener('scroll', readEdge);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [next, go]);

  return { ring, percent };
}
