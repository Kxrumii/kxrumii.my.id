/** Validasi form pencarian Catalog (controlled form, pesan error per input). */
export const QUERY_MIN = 2;
export const QUERY_MAX = 60;

/**
 * Query kosong valid (berarti "tampilkan semua"). Selain itu minimal 2 karakter, maksimal 60, dan harus
 * memuat setidaknya satu huruf atau angka (bukan cuma tanda baca).
 */
export function validateQuery(value: string): string | null {
  const query = value.trim();
  if (query.length === 0) return null;
  const length = [...query].length;
  if (length < QUERY_MIN) return `Type at least ${QUERY_MIN} characters (now ${length}).`;
  if (length > QUERY_MAX) return `Keep it under ${QUERY_MAX} characters (now ${length}).`;
  if (!/[\p{L}\p{N}]/u.test(query)) return 'Use at least one letter or number.';
  return null;
}
