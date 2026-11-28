/**
 * Matematika pose scene, tanpa three supaya bisa dites.
 *
 * Satuan dunia: 1 unit = 100 px di bidang z = 0. Kamera ada di z = 14
 * (setara `perspective: 1400px` di CSS), dan fov dihitung dari tinggi
 * viewport, jadi objek di z = 0 tampil persis seukuran piksel DOM-nya.
 */
export const PX = 100;
export const CAMERA_Z = 14;
/** Jari-jari piringan relatif terhadap sisi sleeve. */
export const DISC_RADIUS = 0.48;

export interface Viewport {
  width: number;
  height: number;
}

export interface Pose {
  x: number;
  y: number;
  z: number;
  /** Rotasi sumbu Y (radian). */
  ry: number;
  /** Sisi sleeve dalam unit dunia. */
  s: number;
  /** Seberapa jauh piringan keluar dari sleeve, relatif ke sisi sleeve. */
  out: number;
  /** Kecerahan sleeve (efek kedalaman). */
  shade: number;
  /** Opasitas sleeve saja (0 = cuma piringan). */
  sleeve: number;
  /** Opasitas keseluruhan. */
  alpha: number;
  /** Kecepatan putar piringan (0..1). */
  spin: number;
}

export function fovFor(viewport: Viewport): number {
  return (2 * Math.atan(viewport.height / (2 * CAMERA_Z * PX)) * 180) / Math.PI;
}

/** Piksel layar → unit dunia di bidang z = 0 (pusat layar = 0,0; y ke atas). */
export function toWorld(px: number, py: number, viewport: Viewport): { x: number; y: number } {
  return { x: (px - viewport.width / 2) / PX, y: -(py - viewport.height / 2) / PX };
}

export function isCompact(viewport: Viewport): boolean {
  return viewport.width <= 720;
}

/** Sisi sleeve di rak, dalam piksel (sama dengan `--sleeve` di CSS). */
export function shelfSleevePx(viewport: Viewport): number {
  const vmin = Math.min(viewport.width, viewport.height);
  return isCompact(viewport) ? Math.min(viewport.width * 0.58, 300) : Math.min(vmin * 0.38, 380);
}

const FOCUS_OUT = 0.62;

/** Pose satu sleeve di rak berdasarkan jaraknya ke rilisan yang fokus. */
export function shelfPose(offset: number, viewport: Viewport): Pose {
  const compact = isCompact(viewport);
  const center = toWorld(viewport.width * (compact ? 0.42 : 0.6), viewport.height * (compact ? 0.38 : 0.44), viewport);
  const s = shelfSleevePx(viewport) / PX;
  const abs = Math.abs(offset);
  const dir = Math.sign(offset);
  const right = offset > 0 ? 1 : 0;
  return {
    x: center.x + s * (offset * 0.16 + dir * 0.62 + right * 0.5),
    y: center.y,
    z: abs === 0 ? 0 : (-abs * 60 - Math.min(abs, 1) * 260) / PX,
    ry: dir === 0 ? 0 : dir * -1.12,
    s,
    out: offset === 0 ? FOCUS_OUT : 0,
    shade: 1 - Math.min(abs, 4) * 0.13,
    sleeve: 1,
    alpha: abs > 6 ? 0 : 1,
    spin: offset === 0 ? 1 : 0,
  };
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Sleeve + piringan yang menempel di kotak DOM (hero halaman detail). */
export function heroPose(rect: RectLike, viewport: Viewport): Pose {
  const center = toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2, viewport);
  return { x: center.x, y: center.y, z: 0, ry: 0, s: rect.width / PX, out: 0.36, shade: 1, sleeve: 1, alpha: 1, spin: 1 };
}

/** Cuma piringan, memenuhi kotak DOM (ajakan "rilisan berikutnya"). */
export function discPose(rect: RectLike, viewport: Viewport): Pose {
  const center = toWorld(rect.left + rect.width / 2, rect.top + rect.height / 2, viewport);
  return {
    x: center.x,
    y: center.y,
    z: 0,
    ry: 0,
    s: rect.width / PX / (DISC_RADIUS * 2),
    out: 0,
    shade: 1,
    sleeve: 0,
    alpha: 0.9,
    spin: 1,
  };
}

/** Pose "pergi": di tempat yang sama, turun sedikit, lalu hilang. */
export function hiddenPose(from: Pose): Pose {
  return { ...from, y: from.y - from.s * 0.25, alpha: 0, spin: 0 };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function mixPose(a: Pose, b: Pose, t: number): Pose {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    ry: lerp(a.ry, b.ry, t),
    s: lerp(a.s, b.s, t),
    out: lerp(a.out, b.out, t),
    shade: lerp(a.shade, b.shade, t),
    sleeve: lerp(a.sleeve, b.sleeve, t),
    alpha: lerp(a.alpha, b.alpha, t),
    spin: lerp(a.spin, b.spin, t),
  };
}

export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Titik pusat label piringan untuk pose menghadap depan (ry = 0), plus jarak
 * kamera supaya diameter label tampil `ringPx` piksel di tengah layar.
 */
export function labelCloseUp(pose: Pose, ringPx: number, labelRatio: number): { x: number; y: number; z: number } {
  const labelDiameter = pose.s * DISC_RADIUS * 2 * labelRatio;
  const distance = (CAMERA_Z * PX * labelDiameter) / ringPx;
  return { x: pose.x + pose.out * pose.s, y: pose.y, z: pose.z + distance };
}
