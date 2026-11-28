import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crate } from '../src/data/crate.ts';
import {
  artistCreditText,
  latinArtistName,
  mapCrateSearch,
  mapReleaseDetail,
  mapType,
  pickPressing,
  type MbRelease,
  type MbReleaseGroup,
  type MbSearchResponse,
} from '../src/services/mappers.ts';

const fixture = <T>(name: string): T => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8')) as T;

const HMHAS = '02a544b3-0459-42c7-bd9c-047162e7b67a';
const NADIN = 'c01161c6-7c9e-4da0-8502-f03d3839f849';

test('crate valid: ID unik, format MBID, WILDFLOWER pertama, 3 wilayah sama rata', () => {
  const perRegion = { west: 0, jp: 0, id: 0 };
  for (const entry of crate) perRegion[entry.region] += 1;
  assert.deepEqual(perRegion, { west: 12, jp: 12, id: 12 });
  const ids = crate.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.equal(crate[0].id, HMHAS);
  assert.equal(crate[0].featuredTrack, 'WILDFLOWER');
  assert.ok(crate.length >= 25, 'minimal 3 halaman pagination');
});

test('mapCrateSearch mengikuti urutan crate dan melewati ID yang hilang', () => {
  const search = fixture<MbSearchResponse>('crate-search.json');
  const entries = [
    { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', region: 'west' },
    { id: HMHAS, region: 'west', featuredTrack: 'WILDFLOWER' },
    { id: NADIN, region: 'id' },
  ] as const;
  const out = mapCrateSearch(search, entries);
  assert.deepEqual(out.map((r) => r.id), [HMHAS, NADIN]);
  assert.deepEqual(out.map((r) => r.order), [1, 2]);
  const [hmhas, nadin] = out;
  assert.equal(hmhas.title, 'HIT ME HARD AND SOFT');
  assert.equal(hmhas.artist, 'Billie Eilish');
  assert.equal(hmhas.year, 2024);
  assert.equal(hmhas.type, 'album');
  assert.equal(hmhas.featuredTrack, 'WILDFLOWER');
  assert.equal(nadin.artist, 'Nadin Amizah');
  assert.deepEqual(nadin.tags, ['pop', 'folk']);
  assert.equal(nadin.region, 'id');
  const dup = mapCrateSearch(
    { 'release-groups': [{ id: HMHAS, title: 'x', tags: [{ name: 'neo soul', count: 9 }, { name: 'Neo-Soul', count: 5 }, { name: 'r&b', count: 1 }] }] },
    [{ id: HMHAS, region: 'west' }],
  );
  assert.deepEqual(dup[0].tags, ['neo soul', 'r&b']);
  assert.equal(nadin.artistLatin, null);
  assert.ok(nadin.aliases.includes('Nadin Amizah Harahap'));
});

test('pickPressing memilih vinyl official edisi biasa', () => {
  const group = fixture<MbReleaseGroup>('release-group.json');
  const pressing = pickPressing(group.releases ?? []);
  assert.equal(pressing?.id, '720b16c1-6669-4aeb-bdc1-4ec33c67fd04');
  assert.equal(pickPressing([]), null);
  const cd: MbRelease = { id: 'cd', status: 'Official', date: '2000', media: [{ format: 'CD' }] };
  const promo: MbRelease = { id: 'promo', status: 'Promotion', date: '1999', media: [{ format: '12" Vinyl' }] };
  assert.equal(pickPressing([promo, cd])?.id, 'cd');
  const digital: MbRelease = { id: 'digital', status: 'Official', date: '1999', media: [{ format: 'Digital Media' }] };
  assert.equal(pickPressing([digital, cd])?.id, 'cd', 'fisik lebih dulu dari digital');
});

test('mapReleaseDetail: tracklist per sisi, WILDFLOWER disorot, durasi dari recording', () => {
  const group = fixture<MbReleaseGroup>('release-group.json');
  const release = fixture<MbRelease>('release.json');
  const detail = mapReleaseDetail(group, release, crate[0], 0);
  assert.equal(detail.tracks.length, 10);
  assert.deepEqual([...new Set(detail.tracks.map((t) => t.side))], ['A', 'B']);
  const featured = detail.tracks.filter((t) => t.featured);
  assert.deepEqual(featured.map((t) => t.title), ['WILDFLOWER']);
  assert.ok(detail.tracks.every((t) => t.lengthMs !== null));
  assert.ok((detail.totalMs ?? 0) > 40 * 60 * 1000);
  assert.equal(detail.pressing.format, '12" Vinyl');
  assert.equal(detail.pressing.country, 'US');
  assert.ok(detail.pressing.label);
  assert.ok(detail.vinylPressings >= 5);
  assert.ok(detail.genres.includes('alternative pop'));
  assert.equal(detail.youtubeId, 'l08Zw-RY__Q');
});

test('helper kecil', () => {
  assert.equal(artistCreditText([{ name: 'A', joinphrase: ' & ' }, { name: 'B' }]), 'A & B');
  assert.equal(artistCreditText(undefined), 'Artis tidak diketahui');
  assert.equal(mapType('EP'), 'ep');
  const kessoku = [{ name: '結束バンド', artist: { aliases: [{ name: '結束バンド', locale: 'ja' }, { name: 'kessoku band', locale: 'en' }] } }];
  assert.equal(latinArtistName(kessoku), 'kessoku band');
  assert.equal(latinArtistName([{ name: 'Billie Eilish' }]), null);
  assert.equal(mapType(null), 'other');
});
