import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { INITIAL_SNAPSHOT, type PlayerSnapshot } from '../utils/player';

/**
 * Satu elemen <audio> untuk preview lagu (±30 detik dari CDN Apple). Elemen baru dibuat saat lagu pertama
 * dipilih; lagu berikutnya cukup ganti `src`. Snapshot diperbarui dari event media (timeupdate ±4×/detik).
 */
export function useAudioPlayer(onEnded: () => void) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<PlayerSnapshot>(INITIAL_SNAPSHOT);
  const ended = useRef(onEnded);
  ended.current = onEnded;

  const update = useCallback((patch: Partial<PlayerSnapshot>) => setSnapshot((current) => ({ ...current, ...patch })), []);

  const element = useCallback(() => {
    if (audio.current) return audio.current;
    const node = new Audio();
    node.preload = 'auto';
    const sync = () => update({ currentTime: node.currentTime, duration: Number.isFinite(node.duration) ? node.duration : 0 });
    node.addEventListener('playing', () => update({ playing: true, buffering: false, ended: false }));
    node.addEventListener('waiting', () => update({ buffering: true }));
    node.addEventListener('pause', () => update({ playing: node.ended ? false : !node.paused, buffering: false }));
    node.addEventListener('timeupdate', sync);
    node.addEventListener('durationchange', sync);
    node.addEventListener('ended', () => {
      update({ playing: false, ended: true });
      ended.current();
    });
    node.addEventListener('error', () => update({ playing: false, buffering: false, error: node.error?.code ?? -1 }));
    audio.current = node;
    return node;
  }, [update]);

  const load = useCallback(
    (url: string) => {
      const node = element();
      setSrc(url);
      update({ playing: true, buffering: true, ended: false, currentTime: 0, duration: 0, error: null });
      node.src = url;
      node.play().catch((error: unknown) => {
        // AbortError = src diganti sebelum play selesai (pindah lagu cepat), bukan kegagalan.
        if ((error as DOMException)?.name !== 'AbortError') update({ playing: false, buffering: false });
      });
    },
    [element, update],
  );

  const play = useCallback(() => {
    update({ playing: true });
    audio.current?.play().catch(() => update({ playing: false }));
  }, [update]);

  const pause = useCallback(() => {
    update({ playing: false, buffering: false });
    audio.current?.pause();
  }, [update]);

  const seek = useCallback(
    (seconds: number) => {
      const node = audio.current;
      if (!node) return;
      const max = Number.isFinite(node.duration) ? node.duration : seconds;
      node.currentTime = Math.min(Math.max(seconds, 0), max);
      update({ currentTime: node.currentTime });
    },
    [update],
  );

  // Keluar dari album: hentikan dan lepas audionya.
  useEffect(
    () => () => {
      const node = audio.current;
      if (!node) return;
      node.pause();
      node.removeAttribute('src');
      node.load();
    },
    [],
  );

  return useMemo(() => ({ src, snapshot, load, play, pause, seek }), [src, snapshot, load, play, pause, seek]);
}
