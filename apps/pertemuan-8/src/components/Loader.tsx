import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useStage } from '../context/StageContext';
import { crate } from '../data/crate';
import { usePreload } from '../hooks/usePreload';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { bridge } from '../transition';
import { stepDisplay } from '../utils/progress';

function statusFor(value: number, failed: boolean): string {
  if (failed) return 'Arsip gagal dimuat';
  if (value < 25) return 'Menyetem jarum';
  if (value < 55) return 'Menarik data rilisan';
  if (value < 85) return 'Membersihkan piringan';
  if (value < 100) return 'Menurunkan jarum';
  return 'Siap diputar';
}

/** Diameter cincin loader; kamera intro menyamakan label piringan ke ukuran ini. */
export function ringSize(): number {
  return Math.round(Math.min(Math.min(window.innerWidth, window.innerHeight) * 0.5, 440));
}

/**
 * Loader 0→100 dari progres nyata. Di 100, latar loader memudar dan kamera
 * mundur dari close-up label piringan; cincin loader "menjadi" label itu.
 */
export function Loader() {
  const preload = usePreload();
  const { progress } = preload;
  const { stage, mode, loaderPhase, setLoaderPhase, setLoaderStatus } = useStage();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const [ring] = useState(ringSize);
  const targetRef = useRef(progress);
  targetRef.current = progress;
  const ready = progress >= 1;
  const readyRef = useRef(ready);
  readyRef.current = ready;

  // Angka dikejar per frame: halus, monoton, dan ketahan di 99 sampai semuanya siap.
  useEffect(() => {
    if (loaderPhase !== 'loading') return;
    let frame = 0;
    let last = performance.now();
    let value = 0;
    const tick = (now: number) => {
      value = stepDisplay(value, targetRef.current, now - last, readyRef.current);
      last = now;
      setShown(value);
      if (value < 100) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loaderPhase]);

  // Selama loading, kamera ditahan close-up di label (posisi cincin).
  useEffect(() => {
    if (loaderPhase === 'loading') stage?.holdIntro(ring);
  }, [stage, ring, loaderPhase]);

  const display = Math.floor(shown);
  useEffect(() => {
    setLoaderStatus(loaderPhase === 'done' ? null : statusFor(display, preload.failed));
  }, [display, loaderPhase, preload.failed, setLoaderStatus]);

  useEffect(() => {
    if (display < 100 || loaderPhase !== 'loading') return;
    setLoaderPhase('handoff');
    const fade = new Promise<void>((resolve) => setTimeout(resolve, reduced ? 250 : 900));
    const intro = mode === 'webgl' && stage ? stage.playIntro() : Promise.resolve();
    Promise.all([fade, intro]).then(() => {
      setLoaderPhase('done');
      bridge.markSceneReady({ mode });
    });
  }, [display, loaderPhase, mode, stage, reduced, setLoaderPhase]);

  if (loaderPhase === 'done') return null;

  const circumference = Math.PI * (ring - 4);
  return (
    <div
      className={`loader loader--${loaderPhase}${mode === 'webgl' ? ' loader--webgl' : ''}`}
      style={{ '--ring': `${ring}px` } as CSSProperties}
      role="progressbar"
      aria-label="Memuat arsip musik"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={display}
    >
      <div className="loader__veil" />
      <svg className="loader__ring" width={ring} height={ring} viewBox={`0 0 ${ring} ${ring}`} aria-hidden="true">
        <circle cx={ring / 2} cy={ring / 2} r={(ring - 4) / 2} className="loader__track" />
        <circle
          cx={ring / 2}
          cy={ring / 2}
          r={(ring - 4) / 2}
          className="loader__progress"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - shown / 100)}
        />
      </svg>
      <p className="loader__count" aria-hidden="true">
        {String(display).padStart(3, '0')}
      </p>
      <p className="loader__caption eyebrow">Arsip musik · {crate.length} piringan · Barat, J-pop, Indonesia</p>
    </div>
  );
}
