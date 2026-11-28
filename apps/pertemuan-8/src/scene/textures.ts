/** Tekstur prosedural (kanvas 2D) buat piringan, kilap, bayangan, dan sleeve cadangan. */
import { CanvasTexture, SRGBColorSpace } from 'three';

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  element.width = size;
  element.height = size;
  return [element, element.getContext('2d')!];
}

function texture(element: HTMLCanvasElement): CanvasTexture {
  const result = new CanvasTexture(element);
  result.colorSpace = SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

export function hueOf(id: string): number {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % 360;
}

/** Perbandingan jari-jari label terhadap piringan (12" ≈ label 4"). */
export const LABEL_RATIO = 0.34;
const DISC_PX = 1024;

/**
 * Gambar piringan: alur konsentris, celah antar-track, lalu label tengah dari
 * cover album. Dipanggil ulang kalau cover-nya baru selesai dimuat.
 */
export function drawDisc(target: HTMLCanvasElement | null, id: string, cover: HTMLImageElement | null): HTMLCanvasElement {
  const [element, ctx] = target ? [target, target.getContext('2d')!] : canvas(DISC_PX);
  const size = element.width;
  const c = size / 2;
  const radius = c * 0.995;
  ctx.clearRect(0, 0, size, size);

  ctx.beginPath();
  ctx.arc(c, c, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#0c0c0b';
  ctx.fill();

  // Alur: ring tipis dengan kecerahan acak tapi stabil per rilisan.
  let seed = hueOf(id) + 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const labelR = radius * LABEL_RATIO;
  for (let r = labelR * 1.12; r < radius * 0.975; r += 1.6) {
    ctx.beginPath();
    ctx.arc(c, c, r, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255,255,255,${0.018 + random() * 0.035})`;
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
  // Celah antar-track yang sedikit lebih gelap.
  for (const t of [0.48, 0.6, 0.71, 0.83]) {
    ctx.beginPath();
    ctx.arc(c, c, radius * t, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(c, c, radius * 0.985, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Label.
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, labelR, 0, Math.PI * 2);
  ctx.clip();
  if (cover) {
    const side = Math.min(cover.naturalWidth, cover.naturalHeight);
    ctx.drawImage(
      cover,
      (cover.naturalWidth - side) / 2,
      (cover.naturalHeight - side) / 2,
      side,
      side,
      c - labelR,
      c - labelR,
      labelR * 2,
      labelR * 2,
    );
  } else {
    ctx.fillStyle = `hsl(${hueOf(id)} 35% 32%)`;
    ctx.fillRect(c - labelR, c - labelR, labelR * 2, labelR * 2);
  }
  ctx.restore();

  ctx.beginPath();
  ctx.arc(c, c, labelR, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(c, c, radius * 0.018, 0, Math.PI * 2);
  ctx.fillStyle = '#10110f';
  ctx.fill();
  return element;
}

export function discTexture(element: HTMLCanvasElement): CanvasTexture {
  return texture(element);
}

/** Kilap cahaya yang diam di tempat sementara piringannya berputar. */
export function sheenTexture(): CanvasTexture {
  const [element, ctx] = canvas(512);
  const gradient = ctx.createConicGradient(0.35, 256, 256);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.08, 'rgba(255,255,255,0.22)');
  gradient.addColorStop(0.16, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.58, 'rgba(255,255,255,0.16)');
  gradient.addColorStop(0.66, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.beginPath();
  ctx.arc(256, 256, 254, 0, Math.PI * 2);
  ctx.arc(256, 256, 256 * LABEL_RATIO * 1.05, 0, Math.PI * 2, true);
  ctx.fillStyle = gradient;
  ctx.fill();
  return texture(element);
}

export function shadowTexture(): CanvasTexture {
  const [element, ctx] = canvas(256);
  const gradient = ctx.createRadialGradient(128, 128, 30, 128, 128, 128);
  gradient.addColorStop(0, 'rgba(0,0,0,0.85)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  return texture(element);
}

/** Sleeve tipografi buat rilisan yang cover-nya nggak ada / gagal dimuat. */
export function fallbackSleeve(id: string, title: string, artist: string): CanvasTexture {
  const [element, ctx] = canvas(512);
  const hue = hueOf(id);
  ctx.fillStyle = `hsl(${hue} 22% 14%)`;
  ctx.fillRect(0, 0, 512, 512);
  const glow = ctx.createRadialGradient(150, 100, 0, 150, 100, 360);
  glow.addColorStop(0, `hsla(${hue} 60% 45% / 0.55)`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#ecebe4';
  ctx.font = '600 44px "Inter Tight", sans-serif';
  const words = title.split(' ');
  let line = '';
  let y = 90;
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > 420 && line) {
      ctx.fillText(line, 46, y);
      line = word;
      y += 50;
    } else line = next;
  }
  ctx.fillText(line, 46, y);
  ctx.fillStyle = 'rgba(236,235,228,0.65)';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.fillText(artist.toUpperCase().slice(0, 32), 46, 466);
  return texture(element);
}
