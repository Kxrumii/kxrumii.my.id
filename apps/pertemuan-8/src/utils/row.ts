/** Jajaran diagonal di Archive: rilisan mana yang dirender dan gayanya (dipakai CSS). */
export const ROW_RADIUS = 3;
/** Jeda masuk per langkah dari fokus saat loader selesai (ms). */
export const STAGGER_MS = 90;

export interface RowSlot {
  index: number;
  offset: number;
  abs: number;
  /** -1 = kiri bawah, 0 = fokus, 1 = kanan atas. */
  dir: -1 | 0 | 1;
  delay: number;
}

/** Slot yang dirender: cuma rilisan dalam radius dari fokus. */
export function rowSlots(total: number, focus: number, radius = ROW_RADIUS): RowSlot[] {
  const slots: RowSlot[] = [];
  for (let index = Math.max(0, focus - radius); index <= Math.min(total - 1, focus + radius); index += 1) {
    const offset = index - focus;
    const abs = Math.abs(offset);
    slots.push({ index, offset, abs, dir: offset === 0 ? 0 : offset > 0 ? 1 : -1, delay: abs * STAGGER_MS });
  }
  return slots;
}
