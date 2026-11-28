import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isValid, NOTE_MAX, NOTE_MIN, validateNote } from '../src/utils/validation.ts';
import { EMPTY_LOAD, stepDisplay, totalProgress } from '../src/utils/progress.ts';
import { formatDuration, padIndex } from '../src/utils/format.ts';

test('validateNote mewajibkan rating dan panjang catatan', () => {
  assert.deepEqual(Object.keys(validateNote({ rating: 0, text: '' })).sort(), ['rating', 'text']);
  assert.match(validateNote({ rating: 3, text: 'pendek' }).text ?? '', /minimal 10/);
  assert.match(validateNote({ rating: 3, text: 'x'.repeat(NOTE_MAX + 1) }).text ?? '', /maksimal/);
  assert.match(validateNote({ rating: 3, text: `   ${'a'.repeat(NOTE_MIN - 1)}   ` }).text ?? '', /minimal/);
  assert.equal(isValid(validateNote({ rating: 5, text: 'WILDFLOWER bikin merinding.' })), true);
  assert.ok(validateNote({ rating: 6, text: 'a'.repeat(20) }).rating);
});

test('totalProgress memakai bobot', () => {
  assert.equal(totalProgress(EMPTY_LOAD), 0);
  assert.equal(totalProgress({ fonts: 1, data: 1, engine: 1, covers: 1, frame: 1 }), 1);
  assert.ok(Math.abs(totalProgress({ ...EMPTY_LOAD, data: 1 }) - 0.35) < 1e-9);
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
