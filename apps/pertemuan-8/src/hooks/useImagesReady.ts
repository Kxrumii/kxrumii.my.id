import { useLayoutEffect, useState, type RefObject } from 'react';

/**
 * Tunggu gambar di dalam `ref` (yang cocok dengan `selector`) selesai di-decode, paling lama `timeoutMs`.
 * Dipakai supaya animasi masuk nggak jalan dengan cover yang masih kosong: elemen `<img>` baru tetap perlu
 * di-decode walau file-nya sudah ada di cache. Selama belum siap, animasi masuk ditahan di frame pertama.
 */
export function useImagesReady(ref: RefObject<HTMLElement | null>, selector: string, enabled = true, timeoutMs = 400): boolean {
  const [ready, setReady] = useState(!enabled);

  useLayoutEffect(() => {
    if (ready) return;
    const node = ref.current;
    if (!node) {
      setReady(true);
      return;
    }
    let alive = true;
    const images = [...node.querySelectorAll<HTMLImageElement>(selector)];
    const decoded = Promise.all(images.map((image) => image.decode().catch(() => undefined)));
    const timeout = new Promise((resolve) => window.setTimeout(resolve, timeoutMs));
    void Promise.race([decoded, timeout]).then(() => {
      if (alive) setReady(true);
    });
    return () => {
      alive = false;
    };
    // Sekali per mount: halaman baru = komponen baru (rute di-key per pathname).
  }, []);

  return ready;
}
