/**
 * Lagu "featured" tiap album = lagu yang paling banyak didengar, menurut peringkat popularitas (`rank`)
 * lagu di Deezer API (publik, tanpa key). Dev-only: hasilnya dicetak, lalu ditulis manual ke
 * `featuredTrack` di src/data/crate.ts (judul MusicBrainz, supaya cocok dengan tracklist aplikasi).
 *
 *   node scripts/featured-tracks.ts [--cache <dir>]
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crate } from '../src/data/crate.ts';
import { artistCreditText, mapTracks, matchKey, pickPressing, titleCore, type MbRelease, type MbReleaseGroup } from '../src/services/mappers.ts';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1]);
const cacheDir = args.get('cache');
if (cacheDir && !existsSync(cacheDir)) mkdirSync(cacheDir, { recursive: true });
const HEADERS = { 'User-Agent': 'paw-music-archive-curation/1.0 ( local script )', Accept: 'application/json' };
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const last = { mb: 0, deezer: 0 };

async function getJson<T>(url: string, kind: 'mb' | 'deezer'): Promise<T> {
  const file = cacheDir ? join(cacheDir, createHash('sha1').update(url).digest('hex')) : null;
  if (file && existsSync(file)) return JSON.parse(readFileSync(file, 'utf8')) as T;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const wait = last[kind] + (kind === 'mb' ? 1150 : 250) - Date.now();
    if (wait > 0) await sleep(wait);
    last[kind] = Date.now();
    const res = await fetch(url, { headers: HEADERS }).catch(() => null);
    if (!res || res.status === 503 || res.status === 429) {
      await sleep(4000 * (attempt + 1));
      continue;
    }
    const body = await res.text();
    if (res.ok && file) writeFileSync(file, body);
    return JSON.parse(body) as T;
  }
  throw new Error(`Gagal terus: ${url}`);
}

interface DeezerAlbum { id: number; title: string; artist: { name: string }; nb_tracks?: number }
interface DeezerTrack { title: string; title_short?: string; rank: number; duration?: number }

const squash = (value: string) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const same = (a: string, b: string) =>
  matchKey(a, true) === matchKey(b, true) || matchKey(titleCore(a), true) === matchKey(titleCore(b), true);

for (const entry of crate) {
  const group = await getJson<MbReleaseGroup>(`https://musicbrainz.org/ws/2/release-group/${entry.id}?inc=artist-credits+releases+media&fmt=json`, 'mb');
  const pressingId = entry.release ?? pickPressing(group.releases ?? [])?.id;
  const release = await getJson<MbRelease>(`https://musicbrainz.org/ws/2/release/${pressingId}?inc=recordings&fmt=json`, 'mb');
  const tracks = mapTracks(release, null);
  const artist = artistCreditText(group['artist-credit']);
  const titles = [entry.edition, group.title].filter((t): t is string => Boolean(t));

  let album: DeezerAlbum | undefined;
  for (const title of titles) {
    const found = await getJson<{ data?: DeezerAlbum[] }>(`https://api.deezer.com/search/album?q=${encodeURIComponent(`${artist} ${title}`)}&limit=25`, 'deezer');
    album = (found.data ?? []).find(
      (item) => squash(item.artist.name).includes(squash(artist)) || squash(artist).includes(squash(item.artist.name)),
    );
    const exact = (found.data ?? []).find((item) => album && item.artist.name === album.artist.name && same(item.title, title));
    // Album Jepang di Deezer sering berjudul Latin ("Kyougen" untuk 狂言): terima hasil yang jumlah lagunya
    // sama; urutan + durasinya diverifikasi di bawah sebelum dipakai.
    const sameCount = (found.data ?? []).find((item) => item.nb_tracks === tracks.length);
    album = exact ?? (album && same(album.title, title) ? album : sameCount);
    if (album) break;
  }
  if (!album) {
    console.log(`${entry.language.padEnd(4)} NO ALBUM  ${artist} — ${titles[0]}`);
    continue;
  }
  const list = await getJson<{ data?: DeezerTrack[] }>(`https://api.deezer.com/album/${album.id}/tracks?limit=100`, 'deezer');
  // Lagu terpopuler yang ada di tracklist MusicBrainz (judul MusicBrainz yang dipakai).
  const ordered = list.data ?? [];
  // Pasangan per posisi kalau jumlahnya sama dan durasi tiap posisi cocok (±3 detik) — judul Latin vs Jepang.
  const byPosition =
    ordered.length === tracks.length &&
    tracks.every((t, i) => t.lengthMs !== null && ordered[i].duration !== undefined && Math.abs(t.lengthMs / 1000 - ordered[i].duration!) <= 3);
  if (!byPosition && !same(album.title, titles[titles.length - 1]) && !titles.some((t) => same(album!.title, t))) {
    console.log(`${entry.language.padEnd(4)} UNVERIFIED  ${artist} — ${titles[0]}  [deezer album ${album.id} "${album.title}"]`);
    continue;
  }
  const ranked = [...ordered].sort((a, b) => b.rank - a.rank);
  let pick: { mb: string; deezer: string; rank: number } | null = null;
  for (const track of ranked) {
    const position = ordered.indexOf(track);
    const match = byPosition
      ? tracks[position]
      : tracks.find((t) => same(t.title, track.title) || same(t.title, track.title_short ?? ''));
    if (match) {
      pick = { mb: match.title, deezer: track.title, rank: track.rank };
      break;
    }
  }
  console.log(
    `${entry.language.padEnd(4)} ${entry.id}  ${artist} — ${titles[0]}  →  ${pick ? `${JSON.stringify(pick.mb)} (Deezer "${pick.deezer}", rank ${pick.rank})` : 'NO MATCH'}  [deezer album ${album.id} "${album.title}"]`,
  );
}
