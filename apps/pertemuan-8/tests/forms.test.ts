import assert from 'node:assert/strict';
import { test } from 'node:test';
import { QUERY_MAX, QUERY_MIN, validateQuery } from '../src/utils/validation.ts';
import { EMPTY_LOAD, stepDisplay, totalProgress } from '../src/utils/progress.ts';
import { formatDuration, padIndex } from '../src/utils/format.ts';

test('validateQuery: kosong boleh, sisanya 2–60 karakter dan harus ada huruf/angka', () => {
  assert.equal(validateQuery(''), null);
  assert.equal(validateQuery('   '), null);
  assert.match(validateQuery('a') ?? '', new RegExp(`at least ${QUERY_MIN}`));
  assert.match(validateQuery(`  ${'x'}  `) ?? '', /at least/);
  assert.match(validateQuery('x'.repeat(QUERY_MAX + 1)) ?? '', /under 60/);
  assert.match(validateQuery('?!') ?? '', /letter or number/);
  assert.equal(validateQuery('YOASOBI'), null);
  // Huruf Jepang dihitung per karakter, bukan per byte.
  assert.equal(validateQuery('結束'), null);
  assert.equal(validateQuery('x'.repeat(QUERY_MAX)), null);
});

test('totalProgress memakai bobot', () => {
  assert.equal(totalProgress(EMPTY_LOAD), 0);
  assert.equal(totalProgress({ fonts: 1, data: 1, covers: 1 }), 1);
  assert.ok(Math.abs(totalProgress({ ...EMPTY_LOAD, data: 1 }) - 0.45) < 1e-9);
  assert.equal(totalProgress({ ...EMPTY_LOAD, data: 5 }), totalProgress({ ...EMPTY_LOAD, data: 1 }));
});

test('stepDisplay naik monoton dan ketahan di 99 sebelum siap', () => {
  let shown = 0;
  for (let i = 0; i < 2000; i += 1) {
    const next = stepDisplay(shown, 1, 16, false);
    assert.ok(next >= shown);
    shown = next;
  }
  assert.equal(shown, 99);
  assert.equal(stepDisplay(99, 1, 10_000, true), 100);
  // Target turun nggak bikin angka mundur.
  assert.equal(stepDisplay(50, 0.2, 16, false), 50);
});

test('format durasi dan nomor', () => {
  assert.equal(formatDuration(null), '—');
  assert.equal(formatDuration(261466), '4:21');
  assert.equal(formatDuration(3_725_000), '1:02:05');
  assert.equal(padIndex(3, 34), '03');
  assert.equal(padIndex(7, 120), '007');
});
