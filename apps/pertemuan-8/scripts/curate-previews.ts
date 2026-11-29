/**
 * Kurasi preview resmi (±30 detik) dari iTunes Search API untuk tiap rilisan di crate (dev-only, nggak
 * ikut ke bundle). Jalanin dari folder apps/pertemuan-8:
 *
 *   node scripts/curate-previews.ts [--cache <dir>] [--report <file>]
 *
 * Kenapa bukan YouTube: hasil cek embed di browser pemilik (28 Nov) — 183 dari 189 video lagu ditolak
 * dengan error 150 (label melarang diputar di situs lain). Preview iTunes boleh diputar langsung lewat
 * <audio>, cukup tautkan balik ke Apple Music.
 *
 * Langkahnya per album:
 *   1. tracklist pressing yang sama dengan aplikasi (`entry.release` atau pickPressing + mapTracks);
 *   2. cari koleksi (album) di storefront wilayahnya (US / JP / ID) yang judulnya cocok;
 *   3. ambil semua lagunya, pasangkan ke tracklist: judul, atau urutan + durasi (±3 detik) kalau jumlahnya sama;
 *   4. lagu yang belum dapat preview dicari satu per satu: artis sama, judul inti sama, durasi ±3 detik,
 *      bukan versi lain (live, remix, …).
 *
 * Hasilnya ditulis ke src/data/previews.ts. Album/lagu yang gagal dilaporkan, bukan ditebak.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crate } from '../src/data/crate.ts';
import {
  artistCreditText,
  attachPreviews,
  mapTracks,
  matchKey,
  pickPressing,
  titleCore,
  type MbRelease,
  type MbReleaseGroup,
} from '../src/services/mappers.ts';
import type { AlbumPreviews, PreviewItem, Track } from '../src/types.ts';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1]);
const cacheDir = args.get('cache');
const reportFile = args.get('report');
const OUT = new URL('../src/data/previews.ts', import.meta.url);

const MB = 'https://musicbrainz.org/ws/2';
const ITUNES = 'https://itunes.apple.com';
const HEADERS = { 'User-Agent': 'paw-music-archive-curation/1.0 ( local script )', Accept: 'application/json' };
const COUNTRY = { en: 'US', ja: 'JP', id: 'ID' } as const;
const GAP_MS = { mb: 1150, itunes: 3100 } as const;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const lastCall = { mb: 0, itunes: 0 };

if (cacheDir && !existsSync(cacheDir)) mkdirSync(cacheDir, { recursive: true });

/** GET JSON dengan cache di disk (rerun nggak membebani API), jeda per host, dan retry. */
async function getJson<T>(url: string, kind: 'mb' | 'itunes'): Promise<T> {
  const file = cacheDir ? join(cacheDir, createHash('sha1').update(url).digest('hex')) : null;
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const wait = lastCall[kind] + GAP_MS[kind] - Date.now();
    if (wait > 0) await sleep(wait);
    lastCall[kind] = Date.now();
    let res: Response;
    try {
      res = await fetch(url, { headers: HEADERS });
    } catch {
      await sleep(3000 * (attempt + 1));
      continue;
    }
    if (res.status === 503 || res.status === 429 || res.status === 403) {
      await sleep(5000 * (attempt + 1));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} untuk ${url}`);
    const body = await res.text();
    if (file) writeFileSync(file, body);
    return JSON.parse(body) as T;
  }
  throw new Error(`Gagal terus: ${url}`);
}

interface ItunesItem {
  wrapperType?: string;
  kind?: string;
  collectionId?: number;
  collectionName?: string;
  collectionViewUrl?: string;
  artistName?: string;
  trackCount?: number;
  trackName?: string;
  trackNumber?: number;
  discNumber?: number;
  trackTimeMillis?: number;
  previewUrl?: string;
  trackViewUrl?: string;
}

interface Song extends PreviewItem {
  seconds: number | null;
}

const squash = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const VARIANT = /\b(live|remix|cover|sped|slowed|reverb|instrumental|karaoke|demo|acoustic|version|edit|mix)\b/gi;
/** Kata "versi" di judul kandidat harus ada juga di judul lagu MusicBrainz (biar nggak dapat versi live). */
const sameVersion = (track: string, candidate: string) =>
  (candidate.match(VARIANT) ?? []).every((word) => new RegExp(`\\b${word}\\b`, 'i').test(track));
const sameTitle = (track: string, candidate: string) =>
  matchKey(track, true) === matchKey(candidate, true) || matchKey(track, true) === matchKey(titleCore(candidate), true);
const sameLength = (ms: number | null, seconds: number | null, tolerance = 3) =>
  ms !== null && seconds !== null && Math.abs(ms / 1000 - seconds) <= tolerance;

function toSong(item: ItunesItem): Song | null {
  if (item.wrapperType !== 'track' || !item.previewUrl || !item.trackName || !item.trackViewUrl) return null;
  return {
    url: item.previewUrl,
    title: item.trackName,
    listenUrl: item.trackViewUrl,
    seconds: item.trackTimeMillis ? item.trackTimeMillis / 1000 : null,
  };
}

/** Pasangkan lagu MusicBrainz ke lagu koleksi: per posisi (judul atau durasi) kalau jumlahnya sama, lalu judul. */
function pair(tracks: readonly Track[], songs: readonly Song[]): Map<number, Song> {
  const result = new Map<number, Song>();
  const used = new Set<string>();
  if (songs.length === tracks.length) {
    tracks.forEach((track, i) => {
      if (sameTitle(track.title, songs[i].title) || sameLength(track.lengthMs, songs[i].seconds)) {
        result.set(i, songs[i]);
        used.add(songs[i].url);
      }
    });
  }
  const rest = songs.filter((song) => !used.has(song.url));
  attachPreviews(tracks, rest).forEach((track, i) => {
    if (result.has(i) || !track.previewUrl) return;
    const song = rest.find((item) => item.url === track.previewUrl)!;
    if (!sameVersion(tracks[i].title, song.title)) return;
    result.set(i, song);
  });
  return result;
}

interface Report {
  id: string;
  language: string;
  title: string;
  artist: string;
  tracks: number;
  matched: number;
  unmatched: string[];
  collection: string | null;
  searched: string[];
  previews: AlbumPreviews | null;
}

async function curate(entry: (typeof crate)[number]): Promise<Report> {
  const group = await getJson<MbReleaseGroup>(`${MB}/release-group/${entry.id}?inc=artist-credits+releases+media+genres&fmt=json`, 'mb');
  const pressingId = entry.release ?? pickPressing(group.releases ?? [])?.id;
  if (!pressingId) throw new Error(`Tanpa release: ${entry.id}`);
  const release = await getJson<MbRelease>(`${MB}/release/${pressingId}?inc=recordings+labels+artist-credits&fmt=json`, 'mb');
  const tracks = mapTracks(release, entry.featuredTrack ?? null);
  const artist = artistCreditText(group['artist-credit']);
  const title = entry.edition ?? group.title;
  const country = COUNTRY[entry.language];
  const report: Report = {
    id: entry.id,
    language: entry.language,
    title,
    artist,
    tracks: tracks.length,
    matched: 0,
    unmatched: tracks.map((track) => track.title),
    collection: null,
    searched: [],
    previews: null,
  };

  // Nama yang dianggap "artis ini" di iTunes: nama di credit + sort-name yang dibalik.
  const names = new Set<string>();
  for (const credit of group['artist-credit'] ?? []) {
    for (const name of [credit.name, credit.artist?.name, credit.artist?.['sort-name']?.split(',').reverse().join(' ')]) {
      if (name && squash(name).length >= 2) names.add(squash(name));
    }
  }
  const various = [...names].some((name) => name === 'variousartists');
  const sameArtist = (name: string | undefined) => various || [...names].some((n) => squash(name ?? '').includes(n) || n.includes(squash(name ?? '')));

  // 1. Kandidat koleksi: judul cocok (persis atau salah satu awalan yang lain) dan artis sama.
  const wanted = matchKey(title, true);
  const term = encodeURIComponent(`${various ? '' : artist} ${title}`.trim());
  const search = await getJson<{ results: ItunesItem[] }>(`${ITUNES}/search?term=${term}&entity=album&country=${country}&limit=25`, 'itunes');
  const rank = (items: ItunesItem[]) =>
    items
      .filter((item) => item.collectionId && item.collectionName && sameArtist(item.artistName))
      .map((item) => {
        const name = matchKey(item.collectionName!, true);
        const score = name === wanted ? 3 : name.startsWith(wanted) || wanted.startsWith(name) ? 2 : 0;
        return { item, score };
      })
      .filter((candidate) => candidate.score > 0)
      .filter((candidate, i, all) => all.findIndex((other) => other.item.collectionId === candidate.item.collectionId) === i)
      .sort((a, b) => b.score - a.score || Math.abs((a.item.trackCount ?? 0) - tracks.length) - Math.abs((b.item.trackCount ?? 0) - tracks.length))
      .slice(0, 4);
  let candidates = rank(search.results);
  // Cadangan: pencarian album iTunes kadang nggak memunculkan album yang ada. Cari lewat 2 lagu pertamanya,
  // lalu pakai koleksi lagu itu (tetap harus lolos cek judul album + artis di `rank`).
  for (const track of tracks.slice(0, 2)) {
    if (candidates.length > 0) break;
    const q = encodeURIComponent(`${various ? title : artist} ${track.title}`);
    const songs = await getJson<{ results: ItunesItem[] }>(`${ITUNES}/search?term=${q}&entity=song&country=${country}&limit=25`, 'itunes');
    candidates = rank(songs.results);
  }

  let best: { pairs: Map<number, Song>; item: ItunesItem } | null = null;
  for (const { item } of candidates) {
    const lookup = await getJson<{ results: ItunesItem[] }>(`${ITUNES}/lookup?id=${item.collectionId}&entity=song&country=${country}&limit=200`, 'itunes');
    const songs = lookup.results
      .filter((song) => song.kind === 'song')
      .sort((a, b) => (a.discNumber ?? 1) - (b.discNumber ?? 1) || (a.trackNumber ?? 0) - (b.trackNumber ?? 0))
      .map(toSong)
      .filter((song): song is Song => song !== null);
    const pairs = pair(tracks, songs);
    if (!best || pairs.size > best.pairs.size) best = { pairs, item };
    if (pairs.size === tracks.length) break;
  }
  if (!best) return report;

  // 2. Lagu yang belum dapat preview: cari satu per satu dengan syarat ketat.
  const pairs = best.pairs;
  const usedUrls = new Set([...pairs.values()].map((song) => song.url));
  for (const [i, track] of tracks.entries()) {
    if (pairs.has(i)) continue;
    const q = encodeURIComponent(`${various ? '' : artist} ${track.title}`.trim());
    const found = await getJson<{ results: ItunesItem[] }>(`${ITUNES}/search?term=${q}&entity=song&country=${country}&limit=15`, 'itunes');
    const hit = found.results.find(
      (item) =>
        item.previewUrl &&
        !usedUrls.has(item.previewUrl) &&
        sameArtist(item.artistName) &&
        (!various || matchKey(item.collectionName ?? '', true).startsWith(wanted.split(' ').slice(0, 3).join(' '))) &&
        sameTitle(track.title, item.trackName ?? '') &&
        sameVersion(track.title, item.trackName ?? '') &&
        sameLength(track.lengthMs, item.trackTimeMillis ? item.trackTimeMillis / 1000 : null),
    );
    const song = hit ? toSong(hit) : null;
    if (!song) continue;
    pairs.set(i, song);
    usedUrls.add(song.url);
    report.searched.push(`${track.title} → ${hit!.trackName} (${hit!.collectionName})`);
  }

  report.matched = pairs.size;
  report.unmatched = tracks.filter((_, i) => !pairs.has(i)).map((track) => track.title);
  report.collection = `${best.item.collectionName} — ${best.item.artistName} [${country}]`;
  report.previews = {
    collectionId: best.item.collectionId!,
    collectionUrl: best.item.collectionViewUrl ?? '',
    country,
    items: tracks.flatMap((track, i) => {
      const song = pairs.get(i);
      return song ? [{ url: song.url, title: song.title, track: track.title, listenUrl: song.listenUrl }] : [];
    }),
  };
  return report;
}

const reports: Report[] = [];
for (const entry of crate) {
  try {
    const report = await curate(entry);
    reports.push(report);
    const status = report.previews ? `${report.matched}/${report.tracks}` : 'NO ALBUM';
    console.log(`${entry.language.padEnd(4)} ${status.padEnd(9)} ${report.artist} — ${report.title}  [${report.collection ?? '—'}]`);
    if (report.unmatched.length && report.previews) console.log(`       unmatched: ${report.unmatched.join(' | ')}`);
    if (report.searched.length) console.log(`       searched: ${report.searched.join(' | ')}`);
  } catch (error) {
    console.log(`${entry.language.padEnd(4)} ERROR     ${entry.id}: ${(error as Error).message}`);
  }
}

if (reportFile) writeFileSync(reportFile, JSON.stringify(reports, null, 2));

const blocks = reports
  .filter((report) => report.previews)
  .map((report) => {
    const p = report.previews!;
    const items = p.items.map(
      (item) =>
        `      { track: ${JSON.stringify(item.track)}, title: ${JSON.stringify(item.title)}, url: ${JSON.stringify(item.url)}, listenUrl: ${JSON.stringify(item.listenUrl)} },`,
    );
    return [
      `  // ${report.artist} — ${report.title} (${report.matched}/${report.tracks} lagu)`,
      `  ${JSON.stringify(report.id)}: {`,
      `    collectionId: ${p.collectionId},`,
      `    collectionUrl: ${JSON.stringify(p.collectionUrl)},`,
      `    country: ${JSON.stringify(p.country)},`,
      '    items: [',
      ...items,
      '    ],',
      '  },',
    ].join('\n');
  });

writeFileSync(
  OUT,
  [
    '/**',
    ' * Preview resmi (±30 detik) per rilisan di crate, dari iTunes Search API. File ini DIBUAT OTOMATIS',
    ' * oleh scripts/curate-previews.ts: tiap preview dipasangkan ke lagu MusicBrainz lewat judul, atau',
    ' * urutan + durasi yang cocok. Audionya di-stream dari CDN Apple (nggak ada file audio di repo).',
    ' * Jangan edit manual.',
    ' */',
    "import type { AlbumPreviews } from '../types';",
    '',
    'export const previews: Readonly<Record<string, AlbumPreviews>> = {',
    ...blocks,
    '};',
    '',
  ].join('\n'),
);
console.log(`\nDitulis: ${blocks.length} album → src/data/previews.ts`);
