/*
 * Palet halaman detail dari cover album. Fungsi murni: terima piksel RGBA (cover yang sudah diperkecil),
 * pilih warna dominan yang cukup "berwarna", lalu turunkan jadi latar gelap + aksen terang yang
 * kontrasnya terjamin terhadap teks krem.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export interface AlbumPalette {
  /** Latar halaman (gelap). */
  bg: string;
  /** Permukaan sedikit lebih terang dari latar (panel, plinth turntable). */
  surface: string;
  /** Aksen: lagu aktif, progress, tautan. */
  accent: string;
}

export const TEXT: Rgb = { r: 0xe9, g: 0xe2, b: 0xd3 };
export const DEFAULT_PALETTE: AlbumPalette = { bg: '#0d0c0a', surface: '#171512', accent: '#d9a35b' };

/** RGB 0–255 → HSL (h 0–360, s/l 0–1). */
export function toHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return { h: h * 60, s, l };
}

export function fromHsl(h: number, s: number, l: number): Rgb {
  const hue = (((h % 360) + 360) % 360) / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let x = t;
    if (x < 0) x += 1;
    if (x > 1) x -= 1;
    if (x < 1 / 6) return p + (q - p) * 6 * x;
    if (x < 1 / 2) return q;
    if (x < 2 / 3) return p + (q - p) * (2 / 3 - x) * 6;
    return p;
  };
  return { r: Math.round(channel(hue + 1 / 3) * 255), g: Math.round(channel(hue) * 255), b: Math.round(channel(hue - 1 / 3) * 255) };
}

export const toHex = ({ r, g, b }: Rgb) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;

function luminance({ r, g, b }: Rgb): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Rasio kontras WCAG antara dua warna (1–21). */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Warna dominan: piksel dikelompokkan per 24 bucket hue (+ satu bucket abu-abu), bobotnya jumlah piksel
 * × saturasi (warna kusam/abu kalah dari warna yang jelas). Kalau cover-nya memang hampir monokrom,
 * hasilnya abu-abu (saturasi 0).
 */
export function dominantColor(pixels: ArrayLike<number>): { h: number; s: number; l: number } {
  const buckets = Array.from({ length: 25 }, () => ({ weight: 0, h: 0, s: 0, l: 0, n: 0 }));
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const hsl = toHsl({ r: pixels[i], g: pixels[i + 1], b: pixels[i + 2] });
    // Hitam/putih nyaris murni nggak membawa warna.
    if (hsl.l < 0.06 || hsl.l > 0.95) continue;
    const grey = hsl.s < 0.12;
    const bucket = buckets[grey ? 24 : Math.min(23, Math.floor(hsl.h / 15))];
    const weight = grey ? 0.08 : hsl.s * (1 - Math.abs(hsl.l - 0.5));
    bucket.weight += weight;
    bucket.h += hsl.h * weight;
    bucket.s += hsl.s * weight;
    bucket.l += hsl.l * weight;
    bucket.n += 1;
  }
  const best = buckets.reduce((a, b) => (b.weight > a.weight ? b : a));
  if (best.weight === 0) return { h: 0, s: 0, l: 0.5 };
  return { h: best.h / best.weight, s: best.s / best.weight, l: best.l / best.weight };
}

/** Naikkan/turunkan lightness sampai kontras terhadap `against` tercapai. */
function ensureContrast(h: number, s: number, l: number, against: Rgb, min: number, direction: 1 | -1): Rgb {
  let lightness = l;
  let color = fromHsl(h, s, lightness);
  for (let i = 0; i < 40 && contrastRatio(color, against) < min; i += 1) {
    lightness = Math.min(1, Math.max(0, lightness + 0.02 * direction));
    color = fromHsl(h, s, lightness);
  }
  return color;
}

/** Palet dari piksel cover: latar gelap (teks krem ≥ 7:1), surface, aksen terang (≥ 4.5:1 di latar). */
export function paletteFrom(pixels: ArrayLike<number>): AlbumPalette {
  const { h, s } = dominantColor(pixels);
  const sat = Math.min(s, 0.55);
  const bg = ensureContrast(h, sat * 0.75, 0.14, TEXT, 7, -1);
  const surface = fromHsl(h, sat * 0.7, Math.min(toHsl(bg).l + 0.05, 0.24));
  const accent = ensureContrast(h, Math.max(sat, 0.35), 0.68, bg, 4.5, 1);
  return { bg: toHex(bg), surface: toHex(surface), accent: s < 0.12 ? DEFAULT_PALETTE.accent : toHex(accent) };
}

export function hexToRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return { r: (value >> 16) & 255, g: (value >> 8) & 255, b: value & 255 };
}
