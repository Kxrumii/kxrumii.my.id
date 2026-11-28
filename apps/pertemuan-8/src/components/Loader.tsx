import { useEffect, useMemo, useRef, useState } from 'react';
import { useCrate } from '../context/CrateContext';
import { useLoader } from '../context/LoaderContext';
import { crate } from '../data/crate';
import { usePreload } from '../hooks/usePreload';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { bridge } from '../transition';
import { stepDisplay } from '../utils/progress';
import { ROW_RADIUS, STAGGER_MS } from '../utils/row';

/** Durasi sleeve pindah dari tengah ke jajaran + jeda masuk terjauh (sama dengan CSS). */
const HANDOFF_MS = 1000 + ROW_RADIUS * STAGGER_MS;

function statusFor(value: number, failed: boolean): string {
  if (failed) return 'Gagal memuat';
  if (value < 30) return 'Menyetem';
  if (value < 70) return 'Menarik rilisan';
  if (value < 100) return 'Menurunkan jarum';
  return 'Memutar';
}

/**
 * Loader 0→100 dari progres nyata. Selama loading, sleeve rilisan pertama
 * tampil di tengah; di 100 sleeve itu pindah ke posisinya di jajaran dan sleeve
 * lain meluncur masuk (elemen yang sama, jadi nggak ada potongan).
 */
export function Loader() {
  const preload = usePreload();
  const { progress } = preload;
  const { phase, setPhase, setStatus } = useLoader();
  const { releases } = useCrate();
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(0);
  const targetRef = useRef(progress);
  targetRef.current = progress;
  const readyRef = useRef(progress >= 1);
  readyRef.current = progress >= 1;
  // Timer hand-off disimpan di ref: kalau dibersihkan lewat cleanup effect, perubahan
  // `phase` ke 'handoff' bakal membatalkannya sendiri dan loader macet di tengah.
  const handoffTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(handoffTimer.current), []);

  // Tahun-tahun rilisan di crate, urut, buat angka tahun yang bergulir di tepi kanan.
  const years = useMemo(
    () => [...new Set(releases.map((release) => release.year).filter((year): year is number => year !== null))].sort(),
    [releases],
  );

  useEffect(() => {
    if (phase !== 'loading') return;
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
  }, [phase]);

  const display = Math.floor(shown);
  useEffect(() => {
    setStatus(phase === 'done' ? null : statusFor(display, preload.failed));
  }, [display, phase, preload.failed, setStatus]);

  useEffect(() => {
    if (display < 100 || phase !== 'loading') return;
    setPhase('handoff');
    handoffTimer.current = window.setTimeout(() => {
      setPhase('done');
      bridge.markSceneReady({ mode: 'css' });
    }, reduced ? 200 : HANDOFF_MS);
  }, [display, phase, reduced, setPhase]);

  if (phase === 'done') return null;

  const year = years.length > 0 ? years[Math.min(years.length - 1, Math.floor((shown / 100) * years.length))] : '—';
  return (
    <div
      className={`loader loader--${phase}`}
      role="progressbar"
      aria-label="Memuat arsip musik"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={display}
    >
      <p className="loader__count" aria-hidden="true">{String(display).padStart(3, '0')}</p>
      <p className="loader__edge loader__edge--left">Arsip Musik</p>
      <p className="loader__edge loader__edge--right" aria-hidden="true">{year}</p>
      <p className="loader__caption">{crate.length} piringan · Barat, J-pop, Indonesia</p>
    </div>
  );
}
