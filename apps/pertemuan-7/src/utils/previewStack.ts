/*
 * Tumpukan preview di mode list (gaya rujukan Pacôme): tiap judul yang di-hover menambah satu layer cover di
 * atas tumpukan, dan layer baru membesar menutupi yang lama. Helper murni, dites di tests/previewStack.test.ts.
 */

export interface PreviewLayer {
  /** Kunci unik per kemunculan (karya yang sama bisa muncul lagi sebagai layer baru). */
  key: number;
  /** Indeks karya di daftar. */
  index: number;
  /** Layer pertama di tumpukan kosong nggak perlu animasi sendiri: kemunculannya diurus container. */
  animate: boolean;
}

/** Cukup tiga: yang paling atas, yang sedang ditutupi, dan satu cadangan saat hover cepat. */
export const MAX_LAYERS = 3;

/** Tambah layer untuk karya `index`. Nggak berubah kalau karya itu sudah paling atas. */
export function pushLayer(stack: readonly PreviewLayer[], index: number, key: number, max = MAX_LAYERS): readonly PreviewLayer[] {
  const top = stack[stack.length - 1];
  if (top && top.index === index) return stack;
  return [...stack, { key, index, animate: stack.length > 0 }].slice(-Math.max(1, max));
}

/** Layer `key` selesai membesar: layer di bawahnya sudah tertutup penuh, jadi dibuang. */
export function settleLayers(stack: readonly PreviewLayer[], key: number): readonly PreviewLayer[] {
  const at = stack.findIndex((layer) => layer.key === key);
  return at <= 0 ? stack : stack.slice(at);
}

/** Karya yang sedang ditampilkan (layer paling atas), atau null. */
export function topIndex(stack: readonly PreviewLayer[]): number | null {
  return stack.length === 0 ? null : stack[stack.length - 1].index;
}
