/**
 * Ubah respons MusicBrainz jadi tipe aplikasi. Sengaja murni (tanpa fetch)
 * supaya bisa dites pakai fixture JSON asli.
 */
import type { AlbumPreviews, CrateEntry, PreviewItem, Pressing, ReleaseDetail, ReleaseSummary, ReleaseType, Track } from '../types';

const LATIN = /^[\p{Script=Latin}\p{N}\p{P}\p{Zs}\p{S}]+$/u;

interface MbAlias {
  name: string;
  locale?: string | null;
  primary?: boolean | null;
}

export interface MbArtistCredit {
  name: string;
  joinphrase?: string;
  artist?: { name?: string; 'sort-name'?: string; aliases?: MbAlias[] | null };
}

interface MbTag {
  name: string;
  count?: number;
}

export interface MbReleaseGroup {
  id: string;
  title: string;
  'first-release-date'?: string;
  'primary-type'?: string | null;
  'artist-credit'?: MbArtistCredit[];
  tags?: MbTag[];
  genres?: MbTag[];
  releases?: MbRelease[];
}

export interface MbTrack {
  id: string;
  number?: string;
  position?: number;
  title: string;
  length?: number | null;
  recording?: { length?: number | null };
}

export interface MbMedium {
  format?: string | null;
  tracks?: MbTrack[];
}

export interface MbRelease {
  id: string;
  title?: string;
  status?: string | null;
  date?: string;
  country?: string | null;
  disambiguation?: string;
  media?: MbMedium[];
  'label-info'?: Array<{ 'catalog-number'?: string | null; label?: { name?: string } | null }>;
}

export interface MbSearchResponse {
  'release-groups'?: MbReleaseGroup[];
}

export function artistCreditText(credits: MbArtistCredit[] | undefined): string {
  if (!credits || credits.length === 0) return 'Unknown artist';
  return credits.map((credit) => credit.name + (credit.joinphrase ?? '')).join('').trim();
}

export function mapType(primary: string | null | undefined): ReleaseType {
  switch ((primary ?? '').toLowerCase()) {
    case 'album':
      return 'album';
    case 'ep':
      return 'ep';
    case 'single':
      return 'single';
    default:
      return 'other';
  }
}

export function yearOf(date: string | null | undefined): number | null {
  const match = /^(\d{4})/.exec(date ?? '');
  return match ? Number(match[1]) : null;
}

/** Alias + sort-name semua artis di credit, tanpa duplikat. */
export function artistAliases(credits: MbArtistCredit[] | undefined): string[] {
  const names = new Set<string>();
  for (const credit of credits ?? []) {
    const sortName = credit.artist?.['sort-name'];
    if (sortName) names.add(sortName);
    for (const alias of credit.artist?.aliases ?? []) names.add(alias.name);
  }
  return [...names].slice(0, 12);
}

/** Nama Latin (alias `en`, lalu alias Latin lain) kalau nama artis pertama bukan huruf Latin. */
export function latinArtistName(credits: MbArtistCredit[] | undefined): string | null {
  const first = credits?.[0];
  if (!first || LATIN.test(first.name)) return null;
  const aliases = (first.artist?.aliases ?? []).filter((alias) => LATIN.test(alias.name));
  const pick = aliases.find((alias) => alias.locale === 'en') ?? aliases[0];
  return pick?.name ?? null;
}

/** Tag/genre terpopuler; varian kembar ("neo soul" vs "neo-soul") cuma diambil sekali. */
function topNames(tags: MbTag[] | undefined, limit: number): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of [...(tags ?? [])].sort((a, b) => (b.count ?? 0) - (a.count ?? 0))) {
    const name = tag.name.toLowerCase().trim();
    const key = name.replace(/[\s_-]+/g, '');
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push(name);
    if (out.length === limit) break;
  }
  return out;
}

function summaryFrom(group: MbReleaseGroup, entry: CrateEntry | undefined, order: number): ReleaseSummary {
  const date = group['first-release-date'] || null;
  return {
    id: group.id,
    title: entry?.edition ?? group.title,
    artist: artistCreditText(group['artist-credit']),
    date,
    year: yearOf(date),
    type: mapType(group['primary-type']),
    language: entry?.language ?? null,
    tags: topNames(group.tags ?? group.genres, 3),
    artistLatin: latinArtistName(group['artist-credit']),
    aliases: artistAliases(group['artist-credit']),
    order,
    featuredTrack: entry?.featuredTrack ?? null,
    trackTitles: entry?.featuredTrack ? [entry.featuredTrack] : [],
  };
}

/** Hasil search `rgid:(…)` dikembalikan sesuai urutan crate; ID yang nggak ketemu dilewati. */
export function mapCrateSearch(response: MbSearchResponse, entries: readonly CrateEntry[]): ReleaseSummary[] {
  const byId = new Map((response['release-groups'] ?? []).map((group) => [group.id, group]));
  const out: ReleaseSummary[] = [];
  entries.forEach((entry, index) => {
    const group = byId.get(entry.id);
    if (group) out.push(summaryFrom(group, entry, index));
  });
  return out;
}

const isVinyl = (release: MbRelease) => (release.media ?? []).some((medium) => /vinyl/i.test(medium.format ?? ''));
const isDigital = (release: MbRelease) =>
  (release.media ?? []).length > 0 && (release.media ?? []).every((medium) => /digital/i.test(medium.format ?? ''));

/**
 * Pilih satu pressing buat ditampilkan: official, vinyl dulu, lalu format fisik
 * lain (CD, kaset) sebelum digital, edisi biasa (tanpa keterangan "exclusive"
 * dsb.), lalu tanggal paling awal.
 */
export function pickPressing(releases: readonly MbRelease[]): MbRelease | null {
  if (releases.length === 0) return null;
  const official = releases.filter((release) => (release.status ?? '').toLowerCase() === 'official');
  const pool = official.length > 0 ? official : [...releases];
  const rank = (release: MbRelease) => [
    isVinyl(release) ? 0 : 1,
    isDigital(release) ? 1 : 0,
    release.disambiguation ? 1 : 0,
    release.date ? 0 : 1,
  ];
  return pool
    .map((release, index) => ({ release, index, key: rank(release) }))
    .sort((a, b) => {
      for (let i = 0; i < a.key.length; i += 1) {
        if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i];
      }
      const byDate = (a.release.date ?? '').localeCompare(b.release.date ?? '');
      return byDate !== 0 ? byDate : a.index - b.index;
    })[0].release;
}

export function countVinylPressings(releases: readonly MbRelease[]): number {
  return releases.filter((release) => (release.status ?? '').toLowerCase() === 'official' && isVinyl(release)).length;
}

const normalizeTitle = (value: string) =>
  value.normalize('NFKD').replace(/\p{M}/gu, '').replace(/[’']/g, "'").trim().toLowerCase();

/**
 * Kunci pencocokan judul lagu antar-sumber (MusicBrainz vs iTunes): lebar
 * karakter disamakan, tanda baca dan spasi diratakan. `loose` juga membuang
 * isi kurung dan akhiran "- Remastered …" yang sering cuma ada di salah satu sisi.
 */
export function matchKey(title: string, loose = false): string {
  let value = title.normalize('NFKC').toLowerCase().replace(/[’'"“”`]/g, '');
  if (loose) {
    const stripped = value
      .replace(/\s*[([（【［][^)\]）】］]*[)\]）】］]/gu, ' ')
      .replace(/\s+[-–—]\s+.*\b(remaster(ed)?|version|mix|edit)\b.*$/u, '');
    if (/[\p{L}\p{N}]/u.test(stripped)) value = stripped;
  }
  return value.replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

/**
 * Inti judul lagu tanpa nama artis, keterangan, dan "feat.": "Hindia - Evakuasi (Official Music Video)" → "Evakuasi",
 * "King Gnu - 傘  OFFICIAL AUDIO" → "傘", "米津玄師 MV「感電」" → "感電". Tanpa "ft./feat." juga.
 */
export function titleCore(title: string): string {
  const quoted = /[「『]([^」』]+)[」』]/u.exec(title);
  if (quoted) return quoted[1];
  return title
    .replace(/^[^-–—]+?\s[-–—]\s+/u, '')
    .replace(/\s*[([（【［][^)\]）】］]*[)\]）】］]/gu, ' ')
    .replace(/\s+(official\s+)?(music\s+|lyric\s+)?(video|audio|mv|visualizer)\s*$/iu, '')
    .replace(/\s+(ft|feat)\.?\s.*$/iu, '')
    .trim();
}

interface Pass {
  track: (title: string) => string;
  item: (item: PreviewItem) => string;
}

const withoutFeat = (title: string) => title.replace(/\s+(ft|feat)\.?\s.*$/iu, '');

const PASSES: readonly Pass[] = [
  // Pasangan hasil kurasi (judul MusicBrainz yang disimpan bersama preview).
  { track: (title) => matchKey(title), item: (item) => (item.track ? matchKey(item.track) : '') },
  { track: (title) => matchKey(title), item: (item) => matchKey(item.title) },
  { track: (title) => matchKey(title, true), item: (item) => matchKey(item.title, true) },
  { track: (title) => matchKey(withoutFeat(title), true), item: (item) => matchKey(titleCore(item.title), true) },
];

/**
 * Pasangkan tiap lagu dengan preview-nya: pasangan hasil kurasi dulu, lalu judul persis, versi longgar,
 * dan inti judul. Tiap preview cuma dipakai sekali; yang nggak ketemu tetap `null` (tanpa tebakan posisi).
 */
export function attachPreviews<T extends { title: string }>(
  tracks: readonly T[],
  items: readonly PreviewItem[] | undefined,
): Array<T & { previewUrl: string | null; listenUrl: string | null }> {
  const used = new Set<number>();
  const found: Array<PreviewItem | null> = tracks.map(() => null);
  for (const pass of PASSES) {
    tracks.forEach((track, index) => {
      if (found[index] !== null || !items) return;
      const key = pass.track(track.title);
      if (!key) return;
      const at = items.findIndex((item, i) => !used.has(i) && pass.item(item) === key);
      if (at < 0) return;
      used.add(at);
      found[index] = items[at];
    });
  }
  return tracks.map((track, index) => ({ ...track, previewUrl: found[index]?.url ?? null, listenUrl: found[index]?.listenUrl ?? null }));
}

export function mapTracks(release: MbRelease, featuredTrack: string | null): Track[] {
  const featured = featuredTrack ? normalizeTitle(featuredTrack) : null;
  const media = release.media ?? [];
  return media.flatMap((medium, discIndex) =>
    (medium.tracks ?? []).map((track, index) => {
      const raw = track.number ?? String(track.position ?? index + 1);
      const side = /^([A-Z])\d+$/i.exec(raw)?.[1]?.toUpperCase() ?? null;
      // Rilisan multi-disc tanpa huruf sisi: nomor diberi awalan disc ("2.3") supaya tetap unik.
      const disc = media.length > 1 && side === null ? discIndex + 1 : null;
      return {
        id: track.id,
        number: disc === null ? raw : `${disc}.${raw}`,
        side,
        disc,
        title: track.title,
        lengthMs: track.length ?? track.recording?.length ?? null,
        featured: featured !== null && normalizeTitle(track.title) === featured,
        previewUrl: null,
        listenUrl: null,
      };
    }),
  );
}

export function mapPressing(release: MbRelease): Pressing {
  const labelInfo = release['label-info']?.find((info) => info.label?.name) ?? release['label-info']?.[0];
  const formats = [...new Set((release.media ?? []).map((medium) => medium.format).filter(Boolean))];
  return {
    id: release.id,
    format: formats.length > 0 ? formats.join(' + ') : null,
    country: release.country ?? null,
    date: release.date || null,
    label: labelInfo?.label?.name ?? null,
    catalogNumber: labelInfo?.['catalog-number'] ?? null,
  };
}

export function mapReleaseDetail(
  group: MbReleaseGroup,
  release: MbRelease,
  entry: CrateEntry | undefined,
  order: number,
  previews?: AlbumPreviews,
): ReleaseDetail {
  const summary = summaryFrom(group, entry, order);
  const tracks = attachPreviews(mapTracks(release, summary.featuredTrack), previews?.items);
  const known = tracks.filter((track) => track.lengthMs !== null);
  return {
    ...summary,
    genres: topNames(group.genres ?? group.tags, 4),
    pressing: mapPressing(release),
    vinylPressings: countVinylPressings(group.releases ?? []),
    tracks,
    totalMs: known.length > 0 ? known.reduce((sum, track) => sum + (track.lengthMs ?? 0), 0) : null,
    albumUrl: previews?.collectionUrl ?? null,
  };
}
