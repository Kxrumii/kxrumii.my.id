import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router';
import { useAudioPlayer } from '../hooks/useAudioPlayer';
import type { Track } from '../types';
import type { PlayerSnapshot } from '../utils/player';

interface PlayerValue {
  tracks: readonly Track[];
  /** Indeks lagu terpilih di `tracks` (dari `?t=` atau klik), `null` kalau belum ada. */
  current: number | null;
  /** Sudah pernah diputar (audio sudah dibuat). */
  started: boolean;
  /** Sedang berputar (termasuk menunggu buffer). */
  playing: boolean;
  snapshot: PlayerSnapshot;
  /** Lagu yang preview-nya gagal dimuat di browser ini (indeks di `tracks`), dilewati selama sesi. */
  unavailable: ReadonlySet<number>;
  /** Pemutaran berhenti karena beberapa preview berturut-turut gagal. */
  stalled: boolean;
  /** Putar lagu ke-`index`; tanpa argumen: lanjutkan, atau mulai dari lagu terpilih/pilihan/pertama. */
  play: (index?: number) => void;
  pause: () => void;
  toggle: () => void;
  next: () => void;
  prev: () => void;
  seek: (seconds: number) => void;
}

const PlayerContext = createContext<PlayerValue | null>(null);

const NO_SKIP: ReadonlySet<number> = new Set();

const playable = (tracks: readonly Track[], from: number, step: 1 | -1, skip: ReadonlySet<number> = NO_SKIP): number | null => {
  for (let i = from; i >= 0 && i < tracks.length; i += step) if (tracks[i].previewUrl && !skip.has(i)) return i;
  return null;
};

/** Jeda sebelum lompat ke lagu berikutnya setelah satu preview gagal dimuat. */
const SKIP_AFTER_ERROR_MS = 1500;
/** Berhenti mencoba setelah sekian kegagalan beruntun (jangan menyapu satu album). */
const MAX_CONSECUTIVE_ERRORS = 3;

/**
 * Global state player satu album: turntable, tracklist, dan transport membaca dan mengubah lagu yang
 * sama. Lagu terpilih juga disimpan di URL (`?t=A2`) supaya bisa dibagikan. Provider ini di-mount ulang
 * per album, jadi keluar dari album = audio dilepas = lagu berhenti.
 */
export function PlayerProvider({ tracks, children }: { tracks: readonly Track[]; children: ReactNode }) {
  const [search, setSearch] = useSearchParams();
  const fromUrl = search.get('t');
  const [current, setCurrent] = useState<number | null>(() => {
    const index = tracks.findIndex((track) => track.number === fromUrl);
    return index >= 0 ? index : null;
  });
  const currentRef = useRef(current);
  currentRef.current = current;

  // Tracklist baru datang setelah detail selesai dimuat: lagu di `?t=` baru bisa dicari sekarang.
  useEffect(() => {
    if (currentRef.current !== null || !fromUrl) return;
    const index = tracks.findIndex((track) => track.number === fromUrl);
    if (index >= 0) setCurrent(index);
  }, [tracks, fromUrl]);

  const selectInUrl = useCallback(
    (index: number) => {
      const params = new URLSearchParams(search);
      params.set('t', tracks[index].number);
      setSearch(params, { replace: true, preventScrollReset: true });
    },
    [search, setSearch, tracks],
  );

  const advance = useRef<() => void>(() => {});
  const player = useAudioPlayer(() => advance.current());
  const [unavailable, setUnavailable] = useState<ReadonlySet<number>>(NO_SKIP);
  const unavailableRef = useRef(unavailable);
  unavailableRef.current = unavailable;
  const [stalled, setStalled] = useState(false);
  const failures = useRef(0);

  const play = useCallback(
    (index?: number) => {
      let target = index ?? currentRef.current;
      if (target === null || target === undefined) {
        const featured = tracks.findIndex((track) => track.featured && track.previewUrl);
        target = featured >= 0 && !unavailableRef.current.has(featured) ? featured : playable(tracks, 0, 1, unavailableRef.current);
      }
      if (target === null || !tracks[target]?.previewUrl) return;
      if (index === undefined && target === currentRef.current && player.src) {
        player.play();
        return;
      }
      if (index !== undefined) failures.current = 0;
      setStalled(false);
      setCurrent(target);
      currentRef.current = target;
      selectInUrl(target);
      player.load(tracks[target].previewUrl!);
    },
    [player, selectInUrl, tracks],
  );

  const next = useCallback(() => {
    const from = currentRef.current === null ? 0 : currentRef.current + 1;
    const target = playable(tracks, from, 1, unavailableRef.current);
    if (target !== null) play(target);
    else player.pause();
  }, [play, player, tracks]);

  const prev = useCallback(() => {
    // Lewat 3 detik: ulang dari awal lagu, seperti tombol di pemutar biasa.
    if (player.snapshot.currentTime > 3 && currentRef.current !== null) {
      player.seek(0);
      return;
    }
    const target = playable(tracks, (currentRef.current ?? 0) - 1, -1, unavailableRef.current);
    if (target !== null) play(target);
  }, [play, player, tracks]);

  useEffect(() => {
    advance.current = next;
  }, [next]);

  // Preview gagal dimuat: tandai, lalu lanjut ke lagu berikutnya, maksimal 3 kali beruntun. Efek ini
  // sengaja cuma bergantung pada kode error (play/tracks dibaca lewat ref), supaya satu kegagalan
  // nggak terhitung berkali-kali tiap render.
  const playRef = useRef(play);
  playRef.current = play;
  const tracksRef = useRef(tracks);
  tracksRef.current = tracks;
  const errorCode = player.snapshot.error;
  useEffect(() => {
    const index = currentRef.current;
    if (errorCode === null || index === null) return;
    setUnavailable((previous) => new Set(previous).add(index));
    failures.current += 1;
    if (failures.current >= MAX_CONSECUTIVE_ERRORS) {
      setStalled(true);
      return;
    }
    const timer = window.setTimeout(() => {
      const target = playable(tracksRef.current, index + 1, 1, new Set(unavailableRef.current).add(index));
      if (target !== null) playRef.current(target);
    }, SKIP_AFTER_ERROR_MS);
    return () => window.clearTimeout(timer);
  }, [errorCode]);

  // Lagu yang benar-benar diputar mengosongkan hitungan kegagalan beruntun.
  useEffect(() => {
    if (player.snapshot.playing && player.snapshot.currentTime > 0) failures.current = 0;
  }, [player.snapshot.playing, player.snapshot.currentTime]);

  const playing = player.snapshot.playing && player.src !== null;
  const toggle = useCallback(() => (playing ? player.pause() : play()), [playing, play, player]);

  const value = useMemo<PlayerValue>(
    () => ({
      tracks,
      current,
      started: player.src !== null,
      playing,
      snapshot: player.snapshot,
      unavailable,
      stalled,
      play,
      pause: player.pause,
      toggle,
      next,
      prev,
      seek: player.seek,
    }),
    [tracks, current, playing, player, unavailable, stalled, play, toggle, next, prev],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerValue {
  const value = useContext(PlayerContext);
  if (!value) throw new Error('usePlayer harus dipakai di dalam <PlayerProvider>.');
  return value;
}
