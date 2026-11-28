import { useEffect, useState } from 'react';
import { loadCover } from '../services/coverArt';
import { DEFAULT_PALETTE, paletteFrom, type AlbumPalette } from '../utils/palette';

const SAMPLE = 32;
const cache = new Map<string, AlbumPalette>();

/**
 * Palet halaman detail dari cover album: cover 250 px (Cover Art Archive mengirim CORS `*`, jadi
 * kanvasnya nggak "tainted") diperkecil ke 32×32 lalu dianalisis `paletteFrom`. Gagal → palet default.
 */
export function useCoverPalette(releaseId: string | undefined): AlbumPalette {
  const [palette, setPalette] = useState<AlbumPalette>(() => (releaseId && cache.get(releaseId)) || DEFAULT_PALETTE);

  useEffect(() => {
    if (!releaseId) return;
    const cached = cache.get(releaseId);
    if (cached) {
      setPalette(cached);
      return;
    }
    let alive = true;
    loadCover(releaseId, 250).then((image) => {
      if (!alive || !image) return;
      try {
        const canvas = document.createElement('canvas');
        canvas.width = SAMPLE;
        canvas.height = SAMPLE;
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0, SAMPLE, SAMPLE);
        const next = paletteFrom(context.getImageData(0, 0, SAMPLE, SAMPLE).data);
        cache.set(releaseId, next);
        setPalette(next);
      } catch {
        // Kanvas tainted / browser menolak: tetap pakai palet default.
      }
    });
    return () => {
      alive = false;
    };
  }, [releaseId]);

  return palette;
}
