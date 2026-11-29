/**
 * Hitungan loader. Tiap tugas punya bobot dan progres 0..1; angka di layar
 * dikejar pelan-pelan, nggak pernah mundur, dan ketahan di 99 sampai scene siap.
 */
export type LoadTask = 'fonts' | 'data' | 'covers';

export const LOAD_WEIGHTS: Readonly<Record<LoadTask, number>> = {
  fonts: 0.15,
  data: 0.45,
  covers: 0.4,
};

export type LoadState = Record<LoadTask, number>;

export const EMPTY_LOAD: LoadState = { fonts: 0, data: 0, covers: 0 };

const clamp01 = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

export function totalProgress(state: LoadState, weights: Readonly<Record<LoadTask, number>> = LOAD_WEIGHTS): number {
  let sum = 0;
  let weightSum = 0;
  for (const task of Object.keys(weights) as LoadTask[]) {
    sum += clamp01(state[task]) * weights[task];
    weightSum += weights[task];
  }
  return weightSum === 0 ? 0 : sum / weightSum;
}

/**
 * Satu langkah tampilan (0..100) menuju target. `dt` dalam ms.
 * Kecepatannya proporsional jarak, tapi ada minimum supaya nggak merayap di ujung.
 */
export function stepDisplay(current: number, target: number, dt: number, ready: boolean): number {
  const ceiling = ready ? 100 : 99;
  const goal = Math.min(ceiling, Math.max(0, target * 100));
  if (goal <= current) return current;
  const speed = Math.max(0.02, (goal - current) * 0.006);
  return Math.min(goal, current + speed * Math.max(0, dt));
}
