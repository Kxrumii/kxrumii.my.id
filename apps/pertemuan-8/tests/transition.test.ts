import assert from 'node:assert/strict';
import test from 'node:test';
import { archiveHref, catalogHref, detailIdOf, directionBetween, focusIdOf, heroIdFor, involvesDetail, pageKind, resolveTarget } from '../src/utils/transition.ts';

const A = '02a544b3-0459-42c7-bd9c-047162e7b67a';
const B = 'ae229bdd-2179-440c-bc78-acf0952914d4';

test('pageKind mengenali Archive, Catalog, detail, dan sisanya', () => {
  assert.equal(pageKind('/'), 'archive');
  assert.equal(pageKind(`/?r=${A}`), 'archive');
  assert.equal(pageKind('/catalog?page=2'), 'catalog');
  assert.equal(pageKind('/catalog/'), 'catalog');
  assert.equal(pageKind(`/catalog/${A}`), 'detail');
  assert.equal(pageKind('/nggak-ada'), 'other');
});

test('directionBetween: makin dalam = forward, balik = back, sisanya fade', () => {
  assert.equal(directionBetween('/', '/catalog'), 'forward');
  assert.equal(directionBetween('/', `/catalog/${A}`), 'forward');
  assert.equal(directionBetween('/catalog', `/catalog/${A}`), 'forward');
  assert.equal(directionBetween(`/catalog/${A}`, '/catalog'), 'back');
  assert.equal(directionBetween(`/catalog/${A}`, `/?r=${A}`), 'back');
  assert.equal(directionBetween('/catalog', '/'), 'back');
  assert.equal(directionBetween(`/catalog/${A}`, `/catalog/${B}`), 'fade');
  assert.equal(directionBetween('/', '/nggak-ada'), 'fade');
});

test('heroIdFor memilih album yang terbang: tujuan detail, fokus Archive, lalu detail asal', () => {
  assert.equal(heroIdFor('/', `/catalog/${A}`), A);
  assert.equal(heroIdFor(`/catalog/${A}`, `/catalog/${B}`), B);
  assert.equal(heroIdFor('/catalog', `/?r=${B}`), B);
  assert.equal(heroIdFor(`/catalog/${A}`, '/catalog?page=2'), A);
  assert.equal(heroIdFor('/', '/catalog'), null);
  assert.equal(detailIdOf('/catalog'), null);
  assert.equal(focusIdOf('/catalog?page=2'), null);
});

test('archiveHref dan catalogHref menunjuk ke posisi album', () => {
  assert.equal(archiveHref(null), '/');
  assert.equal(archiveHref(A), `/?r=${A}`);
  assert.equal(catalogHref(undefined), '/catalog');
  assert.equal(catalogHref(0), '/catalog');
  assert.equal(catalogHref(5), '/catalog');
  assert.equal(catalogHref(6), '/catalog?page=2');
  assert.equal(catalogHref(17), '/catalog?page=3');
});

test('resolveTarget melengkapi tujuan dengan album acuan', () => {
  const order = new Map([[A, 0], [B, 13]]);
  const orderOf = (id: string) => order.get(id);
  assert.equal(resolveTarget('/', B, orderOf), `/?r=${B}`);
  assert.equal(resolveTarget('/catalog', B, orderOf), '/catalog?page=3');
  assert.equal(resolveTarget('/catalog', A, orderOf), '/catalog');
  // Catalog yang sudah difilter, Archive yang sudah punya fokus, dan detail nggak diubah.
  assert.equal(resolveTarget('/catalog?lang=ja', B, orderOf), '/catalog?lang=ja');
  assert.equal(resolveTarget(`/?r=${A}`, B, orderOf), `/?r=${A}`);
  assert.equal(resolveTarget(`/catalog/${A}`, B, orderOf), `/catalog/${A}`);
  assert.equal(resolveTarget('/catalog', null, orderOf), '/catalog');
  assert.equal(resolveTarget('/catalog', 'tak-dikenal', orderOf), '/catalog');
});

test('involvesDetail: transisi ke atau dari detail', () => {
  assert.equal(involvesDetail('/', `/catalog/${A}`), true);
  assert.equal(involvesDetail(`/catalog/${A}`, '/catalog'), true);
  assert.equal(involvesDetail('/', '/catalog'), false);
});
