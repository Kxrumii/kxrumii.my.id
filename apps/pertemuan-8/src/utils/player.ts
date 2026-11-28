/** Helper murni untuk player (tanpa DOM), supaya bisa dites. */

export interface PlayerSnapshot {
  /** Sedang berputar (termasuk menunggu buffer). */
  playing: boolean;
  buffering: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  /** Kode error media (MediaError.code) kalau preview gagal diputar. */
  error: number | null;
}

export const INITIAL_SNAPSHOT: PlayerSnapshot = {
  playing: false,
  buffering: false,
  ended: false,
  currentTime: 0,
  duration: 0,
  error: null,
};

/** Target seek (detik) untuk pointer di `x` pada progress bar yang membentang [left, left + width]. */
export function seekTarget(x: number, left: number, width: number, duration: number): number {
  if (!(width > 0) || !(duration > 0)) return 0;
  return Math.min(Math.max((x - left) / width, 0), 1) * duration;
}

/** Pecahan lagu yang sudah diputar (0–1). */
export function playedFraction(snapshot: Pick<PlayerSnapshot, 'currentTime' | 'duration'>): number {
  if (!(snapshot.duration > 0)) return 0;
  return Math.min(Math.max(snapshot.currentTime / snapshot.duration, 0), 1);
}

/** Posisi baru setelah piringan diputar `degrees` derajat saat di-scrub (positif = maju). */
export function scrubTime(current: number, degrees: number, duration: number, secondsPerTurn: number): number {
  const target = current + (degrees / 360) * secondsPerTurn;
  return Math.min(Math.max(target, 0), duration > 0 ? duration : Math.max(target, 0));
}
