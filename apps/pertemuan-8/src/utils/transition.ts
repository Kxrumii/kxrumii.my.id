/*
 * Helper murni buat transisi antarhalaman: arah gerak dan album mana yang "terbang".
 * Dipakai useTransitionNavigate; dipisah supaya bisa dites tanpa DOM.
 */
import type { CSSProperties } from 'react';
import { PAGE_SIZE } from './catalog.ts';

/**
 * Arah transisi, ditulis ke `<html data-vt>`:
 * - forward: masuk lebih dalam (Archive → Catalog → detail), halaman lama keluar ke kiri;
 * - back: kebalikannya, keluar ke kanan;
 * - next: album berikutnya dari dasar detail, halaman lama naik searah scroll;
 * - fade: sisanya (mis. ke 404).
 */
export type Direction = 'forward' | 'back' | 'next' | 'fade';

export type PageKind = 'archive' | 'catalog' | 'detail' | 'other';

const DETAIL = /^\/catalog\/([^/?#]+)/;

function pathOf(to: string): string {
  return to.split(/[?#]/)[0] || '/';
}

export function pageKind(to: string): PageKind {
  const path = pathOf(to).replace(/\/+$/, '') || '/';
  if (path === '/') return 'archive';
  if (path === '/catalog') return 'catalog';
  if (DETAIL.test(path)) return 'detail';
  return 'other';
}

const DEPTH: Record<PageKind, number> = { archive: 0, catalog: 1, detail: 2, other: -1 };

/** Arah dari satu path ke path lain menurut kedalaman halaman. */
export function directionBetween(from: string, to: string): Direction {
  const a = DEPTH[pageKind(from)];
  const b = DEPTH[pageKind(to)];
  if (a < 0 || b < 0 || a === b) return 'fade';
  return b > a ? 'forward' : 'back';
}

/** MBID rilisan di path detail (`/catalog/:id`), atau null. */
export function detailIdOf(to: string): string | null {
  return DETAIL.exec(pathOf(to))?.[1] ?? null;
}

/** MBID di `?r=` (fokus Archive), atau null. */
export function focusIdOf(to: string): string | null {
  const query = to.split('?')[1]?.split('#')[0];
  return query ? new URLSearchParams(query).get('r') : null;
}

/**
 * Album yang jadi "hero" transisi: tujuan detail dulu, lalu fokus Archive di tujuan, lalu detail asal.
 * Null artinya hero diambil dari elemen fokus di halaman sekarang (sleeve fokus Archive).
 */
export function heroIdFor(from: string, to: string): string | null {
  return detailIdOf(to) ?? focusIdOf(to) ?? detailIdOf(from);
}

/** Link Archive yang langsung memfokuskan album tertentu. */
export function archiveHref(recordId: string | null): string {
  return recordId ? `/?r=${encodeURIComponent(recordId)}` : '/';
}

/** Link Catalog yang membuka halaman pagination tempat album di urutan `order` berada. */
export function catalogHref(order: number | null | undefined): string {
  if (order === null || order === undefined || order < PAGE_SIZE) return '/catalog';
  return `/catalog?page=${Math.floor(order / PAGE_SIZE) + 1}`;
}

/**
 * Lengkapi tujuan navigasi dengan album acuan (dihitung saat klik, bukan saat render):
 * - ke Archive tanpa `?r=` → fokus di album itu;
 * - ke Catalog tanpa query sama sekali → halaman pagination tempat baris album itu ada.
 * Tujuan lain (termasuk Catalog yang sudah difilter) nggak diubah.
 */
export function resolveTarget(to: string, recordId: string | null, orderOf: (id: string) => number | undefined): string {
  if (!recordId) return to;
  const [path, query = ''] = to.split('?');
  if (query) return to;
  const kind = pageKind(path);
  if (kind === 'archive') return archiveHref(recordId);
  if (kind === 'catalog') {
    const order = orderOf(recordId);
    return order === undefined || order < 0 ? to : catalogHref(order);
  }
  return to;
}

/** Transisi yang melibatkan halaman detail memakai mode "leave" (tanpa elemen yang terbang). */
export function involvesDetail(from: string, to: string): boolean {
  return pageKind(from) === 'detail' || pageKind(to) === 'detail';
}

/** Urutan masuk berurutan buat elemen ber-`data-enter`. */
export function enterIndex(index: number): CSSProperties {
  return { '--enter': index } as CSSProperties;
}
