import { crate } from '../data/crate';
import { previews } from '../data/previews';
import type { CrateEntry, ReleaseDetail, ReleaseSummary } from '../types';
import { ApiError, getJson, peekJson } from './http';
import { mapCrateSearch, mapReleaseDetail, pickPressing, type MbRelease, type MbReleaseGroup, type MbSearchResponse } from './mappers';

const BASE = 'https://musicbrainz.org/ws/2';
const MBID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Satu query Lucene cukup buat ±40 ID sebelum URL-nya kepanjangan. */
const CHUNK = 40;

export const isMbid = (value: string | undefined): value is string => MBID.test(value ?? '');

function crateUrl(ids: readonly string[]): string {
  const query = `rgid:(${ids.join(' OR ')})`;
  return `${BASE}/release-group?query=${encodeURIComponent(query)}&limit=100&fmt=json`;
}

const groupUrl = (id: string) => `${BASE}/release-group/${id}?inc=artist-credits+releases+media+genres&fmt=json`;
const releaseUrl = (id: string) => `${BASE}/release/${id}?inc=recordings+labels+artist-credits&fmt=json`;

function chunks<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

/** Judul lagu dari data preview yang dikurasi, buat pencarian judul lagu di Catalog. */
function withTrackTitles(releases: ReleaseSummary[]): ReleaseSummary[] {
  return releases.map((release) => {
    const titles = (previews[release.id]?.items ?? []).map((item) => item.track ?? item.title);
    return { ...release, trackTitles: [...new Set([...release.trackTitles, ...titles])] };
  });
}

/** Ambil metadata semua rilisan di crate (biasanya cukup satu request). */
export async function fetchCrate(entries: readonly CrateEntry[] = crate): Promise<ReleaseSummary[]> {
  const responses = await Promise.all(
    chunks(entries, CHUNK).map((part) => getJson<MbSearchResponse>(crateUrl(part.map((entry) => entry.id)))),
  );
  const merged: MbSearchResponse = { 'release-groups': responses.flatMap((response) => response['release-groups'] ?? []) };
  return withTrackTitles(mapCrateSearch(merged, entries));
}

/** Versi sinkron fetchCrate kalau semua bagian sudah ada di cache. */
export function peekCrate(entries: readonly CrateEntry[] = crate): ReleaseSummary[] | undefined {
  const responses = chunks(entries, CHUNK).map((part) => peekJson<MbSearchResponse>(crateUrl(part.map((entry) => entry.id))));
  if (responses.some((response) => response === undefined)) return undefined;
  return withTrackTitles(mapCrateSearch({ 'release-groups': responses.flatMap((response) => response?.['release-groups'] ?? []) }, entries));
}

function crateInfo(id: string): { entry: CrateEntry | undefined; order: number } {
  const order = crate.findIndex((entry) => entry.id === id);
  return { entry: order >= 0 ? crate[order] : undefined, order };
}

/** Detail rilisan: release-group (pressing + genre), lalu tracklist dari satu pressing. */
export async function fetchReleaseDetail(id: string): Promise<ReleaseDetail> {
  if (!isMbid(id)) throw new ApiError('not-found', 'Invalid MBID', 400);
  const group = await getJson<MbReleaseGroup>(groupUrl(id));
  const { entry, order } = crateInfo(id);
  // Edisi yang dipatok di crate (mis. Hopes and Fears 20) menang atas pilihan otomatis.
  const pressingId = entry?.release ?? pickPressing(group.releases ?? [])?.id;
  if (!pressingId) throw new ApiError('not-found', 'Release group has no releases', 404);
  const release = await getJson<MbRelease>(releaseUrl(pressingId));
  return mapReleaseDetail(group, release, entry, order, previews[id]);
}

export function peekReleaseDetail(id: string): ReleaseDetail | undefined {
  if (!isMbid(id)) return undefined;
  const group = peekJson<MbReleaseGroup>(groupUrl(id));
  const { entry, order } = crateInfo(id);
  const pressingId = entry?.release ?? (group ? pickPressing(group.releases ?? [])?.id : undefined);
  const release = pressingId ? peekJson<MbRelease>(releaseUrl(pressingId)) : undefined;
  if (!group || !release) return undefined;
  return mapReleaseDetail(group, release, entry, order, previews[id]);
}

/**
 * Ambil detail lebih dulu (mis. album berikutnya, atau sleeve yang sedang disorot) supaya halamannya
 * langsung siap saat dibuka. Ikut antrean rate limit dan dedupe request yang sama; gagal diabaikan.
 */
export function prefetchReleaseDetail(id: string | undefined): void {
  if (!id || peekReleaseDetail(id)) return;
  fetchReleaseDetail(id).catch(() => undefined);
}

export const musicBrainzReleaseUrl = (id: string) => `https://musicbrainz.org/release-group/${id}`;
