import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ROW_RADIUS, rowSlots, STAGGER_MS } from '../src/utils/row.ts';

test('rowSlots cuma merender rilisan dalam radius fokus', () => {
  const slots = rowSlots(36, 10);
  assert.deepEqual(slots.map((slot) => slot.index), [7, 8, 9, 10, 11, 12, 13]);
  assert.equal(slots.length, ROW_RADIUS * 2 + 1);
  assert.deepEqual(rowSlots(36, 0).map((slot) => slot.offset), [0, 1, 2, 3]);
  assert.deepEqual(rowSlots(36, 35).map((slot) => slot.offset), [-3, -2, -1, 0]);
  assert.deepEqual(rowSlots(0, 0), []);
});

test('arah dan jeda masuk mengikuti jarak ke fokus', () => {
  const slots = rowSlots(36, 5);
  const focus = slots.find((slot) => slot.offset === 0);
  assert.equal(focus?.dir, 0);
  assert.equal(focus?.delay, 0);
  assert.equal(slots.find((slot) => slot.offset === 2)?.dir, 1);
  assert.equal(slots.find((slot) => slot.offset === -2)?.delay, 2 * STAGGER_MS);
});
