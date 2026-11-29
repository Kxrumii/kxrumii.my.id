import { useEffect, useState } from 'react';

/**
 * Fase kedatangan data di halaman detail:
 * - loading: data belum ada (status loading di tracklist, turntable "cueing");
 * - arriving: data baru tiba, status loading memudar dan nilai yang tadinya berkilau naik masuk (CSS lewat `data-state`);
 * - ready: tenang. Data yang sudah ada di cache langsung `ready`, jadi ikut animasi masuk halaman saja.
 * ARRIVAL_MS harus lebih panjang dari animasi kedatangan terpanjang di CSS.
 */
export type ArrivalPhase = 'loading' | 'arriving' | 'ready';

export const ARRIVAL_MS = 1100;

export function useArrival(ready: boolean): ArrivalPhase {
  const [phase, setPhase] = useState<ArrivalPhase>(ready ? 'ready' : 'loading');

  // Data tiba setelah sempat loading: pindah ke `arriving` saat render (pola "adjust state on prop change").
  if (ready && phase === 'loading') setPhase('arriving');
  if (!ready && phase !== 'loading') setPhase('loading');

  useEffect(() => {
    if (phase !== 'arriving') return;
    const timer = window.setTimeout(() => setPhase('ready'), ARRIVAL_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  return phase;
}
