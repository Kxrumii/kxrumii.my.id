import type { CatalogParams, Language, ReleaseSummary, ReleaseType, SortKey } from '../types';

export const PAGE_SIZE = 6;

export const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'crate', label: 'Archive order' },
  { value: 'year-desc', label: 'Newest first' },
  { value: 'year-asc', label: 'Oldest first' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'title-desc', label: 'Title Z–A' },
  { value: 'artist-asc', label: 'Artist A–Z' },
];

export const TYPE_OPTIONS: ReadonlyArray<{ value: ReleaseType | 'all'; label: string }> = [
  { value: 'all', label: 'All formats' },
  { value: 'album', label: 'Album' },
  { value: 'ep', label: 'EP' },
  { value: 'single', label: 'Single' },
];

export const LANGUAGE_LABEL: Readonly<Record<Language, string>> = { en: 'English', ja: 'Japanese', id: 'Indonesian' };

export const LANGUAGE_OPTIONS: ReadonlyArray<{ value: Language | 'all'; label: string }> = [
  { value: 'all', label: 'All languages' },
  { value: 'en', label: LANGUAGE_LABEL.en },
  { value: 'ja', label: LANGUAGE_LABEL.ja },
  { value: 'id', label: LANGUAGE_LABEL.id },
];

export const DEFAULT_PARAMS: CatalogParams = { q: '', language: 'all', type: 'all', decade: null, sort: 'crate', page: 1 };

const SORT_KEYS = new Set<string>(SORT_OPTIONS.map((option) => option.value));
const TYPE_KEYS = new Set<string>(TYPE_OPTIONS.map((option) => option.value));
const LANGUAGE_KEYS = new Set<string>(LANGUAGE_OPTIONS.map((option) => option.value));
const MAX_QUERY = 80;

/** Baca query string jadi parameter katalog; nilai aneh dibalikin ke default. */
export function parseCatalogParams(search: URLSearchParams): CatalogParams {
  const q = (search.get('q') ?? '').trim().slice(0, MAX_QUERY);
  const language = search.get('lang') ?? '';
  const type = search.get('type') ?? '';
  const sort = search.get('sort') ?? '';
  const decadeRaw = Number(search.get('decade'));
  const pageRaw = Number(search.get('page'));

  return {
    q,
    language: LANGUAGE_KEYS.has(language) ? (language as CatalogParams['language']) : 'all',
    type: TYPE_KEYS.has(type) ? (type as CatalogParams['type']) : 'all',
    decade: Number.isInteger(decadeRaw) && decadeRaw >= 1900 && decadeRaw <= 2100 && decadeRaw % 10 === 0 ? decadeRaw : null,
    sort: SORT_KEYS.has(sort) ? (sort as SortKey) : 'crate',
    page: Number.isInteger(pageRaw) && pageRaw > 1 ? pageRaw : 1,
  };
}

/** Kebalikan parseCatalogParams; nilai default nggak ditulis biar URL tetap pendek. */
export function toSearchParams(params: CatalogParams): URLSearchParams {
  const out = new URLSearchParams();
  if (params.q) out.set('q', params.q);
  if (params.language !== 'all') out.set('lang', params.language);
  if (params.type !== 'all') out.set('type', params.type);
  if (params.decade !== null) out.set('decade', String(params.decade));
  if (params.sort !== 'crate') out.set('sort', params.sort);
  if (params.page > 1) out.set('page', String(params.page));
  return out;
}

export function normalizeText(value: string): string {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

export function decadeOf(year: number | null): number | null {
  return year === null ? null : Math.floor(year / 10) * 10;
}

const queryWords = (q: string) => normalizeText(q).split(/\s+/).filter(Boolean);

/** Teks album yang dicari: judul, artis (+ nama Latin dan alias), dan genre. */
const albumText = (release: ReleaseSummary) =>
  normalizeText([release.title, release.artist, release.artistLatin ?? '', ...release.aliases, ...release.tags].join(' '));

/**
 * Judul lagu yang cocok dengan pencarian, kalau rilisan ini ketemu lewat judul lagunya (bukan lewat
 * judul album/artis). Dipakai buat menampilkan "Track · WILDFLOWER" di hasil pencarian.
 */
export function matchingTrack(release: ReleaseSummary, q: string): string | null {
  const words = queryWords(q);
  if (words.length === 0) return null;
  const album = albumText(release);
  if (words.every((word) => album.includes(word))) return null;
  return release.trackTitles.find((title) => {
    const text = `${album} ${normalizeText(title)}`;
    return words.every((word) => text.includes(word)) && words.some((word) => normalizeText(title).includes(word));
  }) ?? null;
}

export function filterReleases(releases: readonly ReleaseSummary[], params: CatalogParams): ReleaseSummary[] {
  const words = queryWords(params.q);
  return releases.filter((release) => {
    if (params.language !== 'all' && release.language !== params.language) return false;
    if (params.type !== 'all' && release.type !== params.type) return false;
    if (params.decade !== null && decadeOf(release.year) !== params.decade) return false;
    if (words.length === 0) return true;
    const album = albumText(release);
    if (words.every((word) => album.includes(word))) return true;
    return matchingTrack(release, params.q) !== null;
  });
}

const collator = new Intl.Collator('id', { sensitivity: 'base', numeric: true });

export function sortReleases(releases: readonly ReleaseSummary[], sort: SortKey): ReleaseSummary[] {
  const byOrder = (a: ReleaseSummary, b: ReleaseSummary) => a.order - b.order;
  // Rilisan tanpa tahun selalu ditaruh paling bawah, apa pun arahnya.
  const byYear = (direction: 1 | -1) => (a: ReleaseSummary, b: ReleaseSummary) => {
    if (a.year === b.year) return byOrder(a, b);
    if (a.year === null) return 1;
    if (b.year === null) return -1;
    return (a.year - b.year) * direction;
  };
  const compare: Record<SortKey, (a: ReleaseSummary, b: ReleaseSummary) => number> = {
    crate: byOrder,
    'title-asc': (a, b) => collator.compare(a.title, b.title) || byOrder(a, b),
    'title-desc': (a, b) => collator.compare(b.title, a.title) || byOrder(a, b),
    'artist-asc': (a, b) => collator.compare(a.artist, b.artist) || byOrder(a, b),
    'year-desc': byYear(-1),
    'year-asc': byYear(1),
  };
  return [...releases].sort(compare[sort]);
}

export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
  total: number;
  /** Nomor urut (mulai 1) item pertama di halaman ini. */
  start: number;
}

export function paginate<T>(items: readonly T[], page: number, size = PAGE_SIZE): Page<T> {
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), totalPages);
  const offset = (current - 1) * size;
  return {
    items: items.slice(offset, offset + size),
    page: current,
    totalPages,
    total: items.length,
    start: items.length === 0 ? 0 : offset + 1,
  };
}

/** Jalanin filter → sort → pagination sekaligus, urutan yang sama dengan UI. */
export function queryCatalog(releases: readonly ReleaseSummary[], params: CatalogParams): Page<ReleaseSummary> {
  return paginate(sortReleases(filterReleases(releases, params), params.sort), params.page);
}

export function decadeOptions(releases: readonly ReleaseSummary[]): number[] {
  const decades = new Set<number>();
  for (const release of releases) {
    const decade = decadeOf(release.year);
    if (decade !== null) decades.add(decade);
  }
  return [...decades].sort((a, b) => b - a);
}

/** Daftar nomor halaman buat pagination, dengan `null` sebagai elipsis. */
export function pageWindow(page: number, totalPages: number, radius = 1): Array<number | null> {
  const pages: Array<number | null> = [];
  for (let n = 1; n <= totalPages; n += 1) {
    const edge = n === 1 || n === totalPages;
    if (edge || Math.abs(n - page) <= radius) pages.push(n);
    else if (pages[pages.length - 1] !== null) pages.push(null);
  }
  return pages;
}
