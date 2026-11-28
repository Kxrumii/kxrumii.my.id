import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useCrate } from '../context/CrateContext';
import { useStage } from '../context/StageContext';
import { loadCover } from '../services/coverArt';
import { EMPTY_LOAD, totalProgress, type LoadState } from '../utils/progress';

const COVER_TIMEOUT_MS = 10000;
const FONT_TIMEOUT_MS = 3000;

/** Cover yang harus siap sebelum loader selesai, tergantung halaman pertama yang dibuka. */
function useRequiredCovers(): string[] | null {
  const location = useLocation();
  const [search] = useSearchParams();
  // Loader cuma jalan sekali per dokumen, jadi yang dipakai lokasi saat dokumen dibuka.
  const [entry] = useState(() => ({ pathname: location.pathname, focusId: search.get('r') }));
  const { status, releases } = useCrate();
  return useMemo(() => {
    const detail = /^\/catalog\/([^/]+)$/.exec(entry.pathname);
    if (detail) return [detail[1]];
    if (entry.pathname !== '/' || status === 'error') return [];
    if (status !== 'success') return null;
    const focus = Math.max(0, releases.findIndex((release) => release.id === entry.focusId));
    return releases.slice(Math.max(0, focus - 2), focus + 3).map((release) => release.id);
  }, [entry, status, releases]);
}

/**
 * Progres loader dari pekerjaan yang benar-benar terjadi: font, data crate,
 * engine three, cover di layar pertama, dan frame pertama scene.
 */
export function usePreload(): { progress: number; state: LoadState; failed: boolean } {
  const { status } = useCrate();
  const { mode, frameReady } = useStage();
  const covers = useRequiredCovers();
  const [fonts, setFonts] = useState(0);
  const [coverProgress, setCoverProgress] = useState(0);

  useEffect(() => {
    let alive = true;
    const done = () => alive && setFonts(1);
    const timer = setTimeout(done, FONT_TIMEOUT_MS);
    document.fonts?.ready.then(done, done);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (covers === null) return;
    if (covers.length === 0) {
      setCoverProgress(1);
      return;
    }
    let alive = true;
    let loaded = 0;
    const timer = setTimeout(() => alive && setCoverProgress(1), COVER_TIMEOUT_MS);
    for (const id of covers) {
      loadCover(id, 500).then(() => {
        loaded += 1;
        if (alive) setCoverProgress(loaded / covers.length);
      });
    }
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [covers]);

  const state: LoadState = {
    ...EMPTY_LOAD,
    fonts,
    data: status === 'loading' ? 0 : 1,
    engine: mode === 'pending' ? 0 : 1,
    covers: coverProgress,
    frame: mode === 'fallback' || frameReady ? 1 : 0,
  };
  return { progress: totalProgress(state), state, failed: status === 'error' };
}
