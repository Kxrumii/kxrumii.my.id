/*
 * Fisika gerak jajaran Archive, diadaptasi dari spiral Task 7 (apps/pertemuan-7/src/spiral/useSpiral.ts).
 * Semua fungsi murni: hook-nya yang memanggil tiap frame dan menulis hasilnya ke DOM.
 */

/** Peluruhan kecepatan per frame 60 fps setelah wheel/drag dilepas. */
export const FRICTION = 0.93;
/** px wheel → kecepatan (posisi per detik). */
export const WHEEL_GAIN = 0.028;
export const MAX_VELOCITY = 9;
export const SNAP_STIFFNESS = 120;
export const SNAP_DAMPING = 17;
/** Di bawah kecepatan ini spring snap ke posisi bulat terdekat mengambil alih. */
/**
 * Kecepatan putar vinyl (°/detik) di Archive dan turntable: 20 rpm, sengaja jauh lebih pelan dari 33⅓
 * (200°/s) supaya terasa tenang dan labelnya masih kebaca.
 */
export const RECORD_SPIN_DEG_PER_S = 120;

export const SNAP_BELOW = 0.4;

const LINE_PX = 18;

/** Delta wheel dalam px apa pun deltaMode-nya (0 pixel, 1 line, 2 page), sumbu dominan, di-clamp. */
export function normalizeWheel(deltaX: number, deltaY: number, deltaMode: number, pageHeight: number): number {
  const raw = Math.abs(deltaY) >= Math.abs(deltaX) ? deltaY : deltaX;
  if (!Number.isFinite(raw)) return 0;
  const unit = deltaMode === 1 ? LINE_PX : deltaMode === 2 ? pageHeight : 1;
  return Math.max(Math.min(raw * unit, 140), -140);
}

export interface SpringState {
  value: number;
  velocity: number;
}

/** Satu langkah spring teredam (semi-implicit Euler). */
export function stepSpring(
  state: SpringState,
  target: number,
  dt: number,
  stiffness = SNAP_STIFFNESS,
  damping = SNAP_DAMPING,
): SpringState {
  const accel = stiffness * (target - state.value) - damping * state.velocity;
  const velocity = state.velocity + accel * dt;
  return { value: state.value + velocity * dt, velocity };
}

/** Spring dianggap selesai kalau sudah nempel ke target dan hampir diam. */
export function springSettled(state: SpringState, target: number, epsilon = 0.0005): boolean {
  return Math.abs(target - state.value) < epsilon && Math.abs(state.velocity) < epsilon * 4;
}

/** Peluruhan inertia, independen dari frame rate. */
export function decay(velocity: number, dt: number, friction = FRICTION): number {
  return velocity * Math.pow(friction, dt * 60);
}

export const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

/** Ujung daftar sedikit "melar" saat ditarik lewat batas, bukan berhenti mendadak. */
export function rubberBand(position: number, min: number, max: number, give = 0.35): number {
  if (position < min) return min - (1 - 1 / ((min - position) / give + 1)) * give;
  if (position > max) return max + (1 - 1 / ((position - max) / give + 1)) * give;
  return position;
}

/** Mendekat ke target secara eksponensial (dipakai buat kecepatan putar vinyl). */
export function approach(value: number, target: number, dt: number, rate: number): number {
  return target + (value - target) * Math.exp(-rate * dt);
}
