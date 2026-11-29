/*
 * Album terakhir yang dilihat (fokus Archive atau detail yang dibuka). Dipakai link "Archive" di nav supaya
 * kembali ke Archive berarti kembali ke album itu, dan sleeve-nya bisa terbang ke posisi fokus.
 * Cukup variabel modul: nilainya cuma dibaca saat render nav, yang selalu terjadi setelah URL berubah.
 */
let last: string | null = null;

export function rememberRecord(id: string | null): void {
  if (id) last = id;
}

export function lastRecord(): string | null {
  return last;
}
