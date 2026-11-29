import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ReleaseSummary } from '../src/types.ts';
import {
  decadeOptions,
  filterReleases,
  matchingTrack,
  pageWindow,
  paginate,
  parseCatalogParams,
  queryCatalog,
  sortReleases,
  toSearchParams,
  DEFAULT_PARAMS,
} from '../src/utils/catalog.ts';

const make = (order: number, extra: Partial<ReleaseSummary> = {}): ReleaseSummary => ({
  id: `id-${order}`,
  title: `Title ${order}`,
  artist: 'Artist',
  date: null,
  year: null,
  type: 'album',
  language: 'en',
  tags: [],
  artistLatin: null,
  aliases: [],
  order,
  featuredTrack: null,
  trackTitles: [],
  ...extra,
});

const sample = [
  make(0, { title: 'HIT ME HARD AND SOFT', artist: 'Billie Eilish', year: 2024, tags: ['alternative pop'], trackTitles: ['SKINNY', 'WILDFLOWER', 'BIRDS OF A FEATHER'] }),
  make(1, { title: 'Blonde', artist: 'Frank Ocean', year: 2016 }),
  make(2, { title: 'Menari dengan Bayangan', artist: 'Hindia', year: 2019, language: 'id' }),
  make(3, { title: 'dont smile at me', artist: 'Billie Eilish', year: 2017, type: 'ep' }),
  make(4, { title: 'Kind of Blue', artist: 'Miles Davis', year: 1959 }),
  make(5, { title: 'Tanpa Tahun', artist: 'Anon', year: null, type: 'single' }),
  make(6, { title: 'First Love', artist: '宇多田ヒカル', year: 1999, language: 'ja', artistLatin: 'Utada', aliases: ['Utada, Hikaru', 'Hikki'] }),
  make(7, { title: '結束バンド', artist: '結束バンド', year: 2022, language: 'ja', artistLatin: 'kessoku band', trackTitles: ['青春コンプレックス', 'ひとりぼっち東京'] }),
];

test('pencarian juga mencocokkan judul lagu, dan memberi tahu lagu mana yang cocok', () => {
  const byQuery = (q: string) => filterReleases(sample, { ...DEFAULT_PARAMS, q }).map((r) => r.order);
  assert.deepEqual(byQuery('wildflower'), [0]);
  assert.deepEqual(byQuery('birds feather'), [0]);
  assert.deepEqual(byQuery('青春コンプレックス'), [7]);
  // Gabungan artis + lagu tetap ketemu.
  assert.deepEqual(byQuery('billie wildflower'), [0]);
  assert.equal(matchingTrack(sample[0], 'wildflower'), 'WILDFLOWER');
  assert.equal(matchingTrack(sample[7], 'ひとりぼっち'), 'ひとりぼっち東京');
  // Cocok lewat judul album/artis: nggak perlu label lagu.
  assert.equal(matchingTrack(sample[0], 'billie'), null);
  assert.equal(matchingTrack(sample[0], ''), null);
  assert.deepEqual(byQuery('nggak ada lagu begini'), []);
});

test('parseCatalogParams menormalisasi nilai yang nggak valid', () => {
  assert.deepEqual(parseCatalogParams(new URLSearchParams('')), DEFAULT_PARAMS);
  assert.deepEqual(
    parseCatalogParams(new URLSearchParams('q=%20billie%20&type=ep&decade=2010&sort=year-asc&page=3')),
    { q: 'billie', language: 'all', type: 'ep', decade: 2010, sort: 'year-asc', page: 3 },
  );
  assert.deepEqual(
    parseCatalogParams(new URLSearchParams('lang=kpop&type=cassette&decade=1995&sort=random&page=-2')),
    DEFAULT_PARAMS,
  );
  assert.equal(parseCatalogParams(new URLSearchParams('lang=ja')).language, 'ja');
  // Param lama dari versi sebelumnya diabaikan.
  assert.equal(parseCatalogParams(new URLSearchParams('region=jp')).language, 'all');
  assert.equal(parseCatalogParams(new URLSearchParams('page=2.5')).page, 1);
  assert.equal(parseCatalogParams(new URLSearchParams(`q=${'x'.repeat(200)}`)).q.length, 80);
});

test('toSearchParams cuma menulis nilai non-default dan bolak-balik stabil', () => {
  assert.equal(toSearchParams(DEFAULT_PARAMS).toString(), '');
  const params = { q: 'blue', language: 'ja', type: 'album', decade: 1950, sort: 'title-asc', page: 2 } as const;
  assert.deepEqual(parseCatalogParams(toSearchParams(params)), params);
});

test('search cocok di judul, artis, dan tag, tanpa peduli huruf besar dan aksen', () => {
  const ids = (q: string) => filterReleases(sample, { ...DEFAULT_PARAMS, q }).map((r) => r.order);
  assert.deepEqual(ids('billie'), [0, 3]);
  assert.deepEqual(ids('BILLIE soft'), [0]);
  assert.deepEqual(ids('alternative'), [0]);
  assert.deepEqual(ids('bayangan'), [2]);
  assert.deepEqual(ids('宇多田'), [6]);
  assert.deepEqual(ids('hikaru utada'), [6]);
  assert.deepEqual(ids('hikki'), [6]);
  assert.deepEqual(ids('nggak ada'), []);
});

test('filter tipe, wilayah, dan dekade', () => {
  assert.deepEqual(filterReleases(sample, { ...DEFAULT_PARAMS, language: 'ja' }).map((r) => r.order), [6, 7]);
  assert.deepEqual(filterReleases(sample, { ...DEFAULT_PARAMS, language: 'id' }).map((r) => r.order), [2]);
  assert.deepEqual(filterReleases(sample, { ...DEFAULT_PARAMS, type: 'ep' }).map((r) => r.order), [3]);
  assert.deepEqual(filterReleases(sample, { ...DEFAULT_PARAMS, decade: 2010 }).map((r) => r.order), [1, 2, 3]);
  assert.deepEqual(decadeOptions(sample), [2020, 2010, 1990, 1950]);
});

test('sort tahun menaruh rilisan tanpa tahun paling bawah di dua arah', () => {
  assert.deepEqual(sortReleases(sample, 'year-desc').map((r) => r.order), [0, 7, 2, 3, 1, 6, 4, 5]);
  assert.deepEqual(sortReleases(sample, 'year-asc').map((r) => r.order), [4, 6, 1, 3, 2, 7, 0, 5]);
  assert.deepEqual(sortReleases(sample, 'title-asc')[0].title, 'Blonde');
  assert.deepEqual(sortReleases(sample, 'crate').map((r) => r.order), [0, 1, 2, 3, 4, 5, 6, 7]);
  // Sort nggak boleh mengubah array asli.
  assert.equal(sample[0].order, 0);
});

test('paginate menjepit halaman ke rentang yang ada', () => {
  const items = Array.from({ length: 30 }, (_, i) => i);
  assert.deepEqual(paginate(items, 1).items.length, 6);
  assert.deepEqual(paginate(items, 3), { items: items.slice(12, 18), page: 3, totalPages: 5, total: 30, start: 13 });
  assert.equal(paginate(items, 99).page, 5);
  // 18 rilisan crate = 3 halaman.
  assert.equal(paginate(Array.from({ length: 18 }, (_, i) => i), 1).totalPages, 3);
  assert.equal(paginate([], 4).page, 1);
  assert.equal(paginate([], 1).start, 0);
});

test('queryCatalog = filter → sort → pagination', () => {
  const page = queryCatalog(sample, { ...DEFAULT_PARAMS, q: 'billie', sort: 'year-asc' });
  assert.deepEqual(page.items.map((r) => r.order), [3, 0]);
  assert.equal(page.total, 2);
});

test('pageWindow memakai elipsis', () => {
  assert.deepEqual(pageWindow(1, 1), [1]);
  assert.deepEqual(pageWindow(1, 3), [1, 2, 3]);
  assert.deepEqual(pageWindow(5, 10), [1, null, 4, 5, 6, null, 10]);
});
