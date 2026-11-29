import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crate } from '../src/data/crate.ts';
import { previews } from '../src/data/previews.ts';
import {
  artistCreditText,
  attachPreviews,
  latinArtistName,
  matchKey,
  titleCore,
  mapCrateSearch,
  mapReleaseDetail,
  mapTracks,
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
  const perLanguage = { en: 0, ja: 0, id: 0 };
  for (const entry of crate) perLanguage[entry.language] += 1;
  assert.deepEqual(perLanguage, { en: 6, ja: 6, id: 6 });
  const ids = crate.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  assert.equal(crate[0].id, HMHAS);
  assert.equal(crate[0].featuredTrack, 'WILDFLOWER');
  // Urutan arsip per bahasa: Inggris, lalu Jepang, lalu Indonesia.
  assert.deepEqual(crate.map((entry) => entry.language), [...Array(6).fill('en'), ...Array(6).fill('ja'), ...Array(6).fill('id')]);
  // Edisi yang dipatok selalu membawa MBID release + judul edisinya.
  for (const entry of crate) {
    if (entry.edition || entry.release) {
      assert.ok(entry.edition && entry.release, `edisi tanpa pasangan di ${entry.id}`);
      assert.match(entry.release, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    }
  }
  assert.ok(crate.length > 12, 'minimal 3 halaman pagination (6 per halaman)');
});

test('mapCrateSearch mengikuti urutan crate dan melewati ID yang hilang', () => {
  const search = fixture<MbSearchResponse>('crate-search.json');
  const entries = [
    { id: 'ffffffff-ffff-ffff-ffff-ffffffffffff', language: 'en' },
    { id: HMHAS, language: 'en', featuredTrack: 'WILDFLOWER' },
    { id: NADIN, language: 'id' },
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
  assert.equal(nadin.language, 'id');
  const dup = mapCrateSearch(
    { 'release-groups': [{ id: HMHAS, title: 'x', tags: [{ name: 'neo soul', count: 9 }, { name: 'Neo-Soul', count: 5 }, { name: 'r&b', count: 1 }] }] },
    [{ id: HMHAS, language: 'en' }],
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
  const detail = mapReleaseDetail(group, release, crate[0], 0, previews[crate[0].id]);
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
  // Semua lagu HMHAS punya preview resmi (iTunes), WILDFLOWER termasuk.
  assert.ok(detail.tracks.every((t) => t.previewUrl !== null && t.listenUrl !== null));
  assert.match(detail.tracks.find((t) => t.featured)?.previewUrl ?? '', /^https:\/\/audio-ssl\.itunes\.apple\.com\//);
  assert.match(detail.albumUrl ?? '', /^https:\/\/music\.apple\.com\//);
});

test('mapReleaseDetail tanpa data preview: lagu tetap tampil, previewUrl null', () => {
  const detail = mapReleaseDetail(fixture<MbReleaseGroup>('release-group.json'), fixture<MbRelease>('release.json'), crate[0], 0);
  assert.ok(detail.tracks.length > 0 && detail.tracks.every((t) => t.previewUrl === null));
  assert.equal(detail.albumUrl, null);
});

test('attachPreviews: hasil kurasi dulu, lalu judul longgar dan inti judul, tiap preview sekali', () => {
  const item = (url: string, title: string, track?: string) => ({ url, title, track, listenUrl: `${url}#listen` });
  const tracks = [{ title: '青春コンプレックス' }, { title: 'Evakuasi' }, { title: 'Come Together' }, { title: 'Jam Makan Siang' }, { title: 'Hilang' }];
  const items = [
    item('a', 'Seishun Complex', '青春コンプレックス'),
    item('b', 'Hindia - Evakuasi'),
    item('c', 'Come Together (Remastered 2009)'),
    item('d', 'Jam Makan Siang (feat. Matter Mos)'),
  ];
  assert.deepEqual(attachPreviews(tracks, items).map((t) => t.previewUrl), ['a', 'b', 'c', 'd', null]);
  assert.equal(attachPreviews(tracks, items)[0].listenUrl, 'a#listen');
  assert.deepEqual(attachPreviews(tracks, undefined).map((t) => t.previewUrl), [null, null, null, null, null]);
  // Dua lagu berjudul sama nggak boleh berebut satu preview.
  assert.deepEqual(attachPreviews([{ title: 'Intro' }, { title: 'Intro' }], [item('e', 'Intro')]).map((t) => t.previewUrl), ['e', null]);
});

test('matchKey dan titleCore', () => {
  assert.equal(matchKey('Untuk Apa/Untuk Apa?'), matchKey('Untuk Apa / Untuk Apa?'));
  assert.equal(matchKey('L’AMOUR DE MA VIE'), matchKey("L'AMOUR DE MA VIE"));
  assert.equal(matchKey('ＡＢＣ'), 'abc');
  assert.equal(matchKey('Something (Remastered 2009)', true), 'something');
  assert.equal(matchKey('(Intro)', true), 'intro');
  assert.equal(titleCore('酸欠少女さユり『ミカヅキ』MV(フルver)'), 'ミカヅキ');
  assert.equal(titleCore('King Gnu - 傘  OFFICIAL AUDIO'), '傘');
  assert.equal(titleCore('Hindia ft. Natasha Udu - Mata Air (Official Lyric Video)'), 'Mata Air');
});

test('helper kecil', () => {
  assert.equal(artistCreditText([{ name: 'A', joinphrase: ' & ' }, { name: 'B' }]), 'A & B');
  assert.equal(artistCreditText(undefined), 'Unknown artist');
  assert.equal(mapType('EP'), 'ep');
  const kessoku = [{ name: '結束バンド', artist: { aliases: [{ name: '結束バンド', locale: 'ja' }, { name: 'kessoku band', locale: 'en' }] } }];
  assert.equal(latinArtistName(kessoku), 'kessoku band');
  assert.equal(latinArtistName([{ name: 'Billie Eilish' }]), null);
  assert.equal(mapType(null), 'other');
});

test('judul edisi menggantikan judul release-group', () => {
  const search = fixture<MbSearchResponse>('crate-search.json');
  const [hmhas] = mapCrateSearch(search, [{ id: HMHAS, language: 'en', release: '00000000-0000-0000-0000-000000000000', edition: 'HMHAS (Edisi Uji)' }]);
  assert.equal(hmhas.title, 'HMHAS (Edisi Uji)');
});

test('mapTracks: rilisan multi-disc tanpa huruf sisi diberi nomor "disc.lagu" yang unik', () => {
  const release: MbRelease = {
    id: 'r',
    media: [
      { format: 'Digital Media', tracks: [{ id: 'a', number: '1', title: 'Somewhere Only We Know' }, { id: 'b', number: '2', title: 'This Is the Last Time' }] },
      { format: 'Digital Media', tracks: [{ id: 'c', number: '1', title: 'Snowed Under' }] },
    ],
  };
  const tracks = mapTracks(release, null);
  assert.deepEqual(tracks.map((t) => t.number), ['1.1', '1.2', '2.1']);
  assert.deepEqual(tracks.map((t) => t.disc), [1, 1, 2]);
  // Vinyl satu set dengan huruf sisi tetap pakai nomor aslinya.
  const vinyl = mapTracks({ id: 'v', media: [{ tracks: [{ id: 'x', number: 'A1', title: 'X' }] }, { tracks: [{ id: 'y', number: 'C1', title: 'Y' }] }] }, null);
  assert.deepEqual(vinyl.map((t) => [t.number, t.side, t.disc]), [['A1', 'A', null], ['C1', 'C', null]]);
});
