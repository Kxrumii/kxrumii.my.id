/*
 * Pose tiap sleeve di jajaran diagonal Archive sebagai fungsi kontinu dari offset `d = index − posisi`.
 * Satuan x/y = ukuran sleeve (S); z dalam px. Jaraknya "akordeon": celah di kanan fokus cukup lebar buat
 * vinyl yang keluar (plus saat hover), dan celah itu ikut bergeser mulus waktu posisi berubah, jadi vinyl
 * lama masuk dulu, lalu vinyl berikutnya keluar, tanpa dua sleeve pernah bersinggungan (lihat tests/rowPose).
 */
import { clamp } from './motion.ts';

export const ROW = {
  /** Kemiringan jajaran (naik ke kanan), derajat. */
  angle: 20,
  /** Jarak sepanjang diagonal dari fokus ke tetangga kanan / kiri, dan antar-sleeve sisanya. */
  gapRight: 1.72,
  gapLeft: 1.2,
  spacing: 0.9,
  /** Kedalaman: tetangga pertama mundur sejauh ini, berikutnya per langkah. */
  zFirst: 380,
  zStep: 200,
  /** Saat hover, sleeve fokus maju sejauh ini. */
  zHover: 70,
  perspective: 1600,
  /** Kemiringan diam (condong ke kiri) dan saat hover (sedikit condong ke kanan). */
  rotX: 14,
  rotY: -22,
  rotZ: -3,
  hoverRotX: 7,
  hoverRotY: 6,
  hoverRotZ: -1,
  /** Pergeseran vinyl keluar ke kanan (satuan S) di fokus, dan tambahannya saat hover. */
  vinylOut: 0.46,
  vinylHover: 0.14,
  /** Vinyl sudah masuk penuh begitu |d| sampai sini. */
  vinylIn: 0.6,
  /** Overlay gelap untuk sleeve yang bukan fokus. */
  dimMax: 0.5,
  /** Berapa sleeve di tiap sisi fokus yang dirender. */
  radius: 4,
} as const;

const RAD = Math.PI / 180;
const UX = Math.cos(ROW.angle * RAD);
const UY = -Math.sin(ROW.angle * RAD);

export interface Pose {
  /** Posisi pusat sleeve relatif ke titik fokus (satuan S). */
  x: number;
  y: number;
  /** Kedalaman (px, negatif = menjauh). */
  z: number;
  /** Skala hasil proyeksi perspektif. */
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  /** Pergeseran vinyl ke kanan (satuan S, dalam bidang sleeve). */
  vinyl: number;
  zIndex: number;
  /** Opasitas overlay gelap di atas sleeve (bukan opasitas sleeve-nya). */
  dim: number;
}

const smoothstep = (edge0: number, edge1: number, value: number) => {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Jarak sepanjang diagonal untuk offset kontinu `d`. */
export function along(d: number): number {
  const a = Math.abs(d);
  const first = d >= 0 ? ROW.gapRight : ROW.gapLeft;
  return Math.sign(d) * (first * Math.min(a, 1) + ROW.spacing * Math.max(a - 1, 0));
}

/** Seberapa jauh vinyl keluar (0–1) untuk offset `d`. */
export function vinylAmount(d: number): number {
  return 1 - smoothstep(0, ROW.vinylIn, Math.abs(d));
}

/**
 * Pose sleeve di offset `d`. `hover` (0–1) cuma berpengaruh di sekitar fokus: sleeve maju, berbelok dari
 * condong kiri ke sedikit condong kanan, dan vinyl keluar lebih jauh.
 */
export function pose(d: number, hover = 0): Pose {
  const a = Math.abs(d);
  const s = along(d);
  const h = clamp(hover, 0, 1) * (1 - Math.min(a, 1));
  const z = -ROW.zFirst * Math.min(a, 1) - ROW.zStep * Math.max(a - 1, 0) + ROW.zHover * h;
  return {
    x: s * UX,
    y: s * UY,
    z,
    scale: ROW.perspective / (ROW.perspective - z),
    rotX: lerp(ROW.rotX, ROW.hoverRotX, h),
    rotY: lerp(ROW.rotY, ROW.hoverRotY, h),
    rotZ: lerp(ROW.rotZ, ROW.hoverRotZ, h),
    vinyl: vinylAmount(d) * (ROW.vinylOut + ROW.vinylHover * h),
    zIndex: 100 - Math.round(Math.min(a, 6) * 10),
    dim: ROW.dimMax * Math.min(a, 1),
  };
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Kotak proyeksi (satuan S) sleeve + vinyl, sengaja sedikit dibesarkan (rotasi dianggap nol, jadi lebih
 * lebar dari aslinya). Dipakai tes "tanpa overlap" dan buat menaruh teks di sekitar fokus.
 */
export function footprint(p: Pose): Box {
  const half = 0.5 * p.scale;
  const vinylRight = (0.475 + p.vinyl) * p.scale;
  return { left: p.x - half, right: p.x + Math.max(half, vinylRight), top: p.y - half, bottom: p.y + half };
}

export function overlaps(a: Box, b: Box, margin = 0): boolean {
  return a.left < b.right + margin && b.left < a.right + margin && a.top < b.bottom + margin && b.top < a.bottom + margin;
}

/** Indeks yang perlu dirender di sekitar posisi `p`. */
export function visibleRange(p: number, count: number, radius: number = ROW.radius): [number, number] {
  const center = Math.round(p);
  return [Math.max(0, center - radius), Math.min(count - 1, center + radius)];
}

/** String transform untuk satu sleeve; perspektif per item, jadi bidang 3D antar-sleeve nggak saling memotong. */
export function poseTransform(p: Pose, sizePx: number): string {
  return (
    `translate3d(${(p.x * sizePx).toFixed(2)}px, ${(p.y * sizePx).toFixed(2)}px, 0) ` +
    `perspective(${ROW.perspective}px) translateZ(${p.z.toFixed(2)}px) ` +
    `rotateX(${p.rotX.toFixed(2)}deg) rotateY(${p.rotY.toFixed(2)}deg) rotateZ(${p.rotZ.toFixed(2)}deg)`
  );
}
