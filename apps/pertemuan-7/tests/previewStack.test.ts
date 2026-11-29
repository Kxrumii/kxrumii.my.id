import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_LAYERS, pushLayer, settleLayers, topIndex, type PreviewLayer } from '../src/utils/previewStack.ts';

test('layer pertama nggak beranimasi sendiri, layer berikutnya membesar di atasnya', () => {
  let stack: readonly PreviewLayer[] = [];
  stack = pushLayer(stack, 2, 1);
  assert.deepEqual(stack, [{ key: 1, index: 2, animate: false }]);
  stack = pushLayer(stack, 5, 2);
  assert.deepEqual(stack.map((l) => [l.index, l.animate]), [[2, false], [5, true]]);
  assert.equal(topIndex(stack), 5);
});

test('hover ulang karya yang sama di atas tumpukan nggak menambah layer', () => {
  const stack = pushLayer(pushLayer([], 1, 1), 1, 2);
  assert.equal(stack.length, 1);
  assert.equal(stack[0].key, 1);
});

test('hover cepat dibatasi MAX_LAYERS, yang terlama dibuang', () => {
  let stack: readonly PreviewLayer[] = [];
  for (let i = 0; i < 6; i += 1) stack = pushLayer(stack, i, i + 1);
  assert.equal(stack.length, MAX_LAYERS);
  assert.deepEqual(stack.map((l) => l.index), [3, 4, 5]);
});

test('settleLayers membuang layer di bawah layer yang selesai masuk', () => {
  let stack: readonly PreviewLayer[] = [];
  for (let i = 0; i < 3; i += 1) stack = pushLayer(stack, i, i + 1);
  assert.deepEqual(settleLayers(stack, 2).map((l) => l.key), [2, 3]);
  assert.deepEqual(settleLayers(stack, 3).map((l) => l.key), [3]);
  // Key yang sudah nggak ada (atau layer paling bawah) nggak mengubah apa-apa.
  assert.equal(settleLayers(stack, 99), stack);
  assert.equal(settleLayers(stack, 1), stack);
  assert.equal(topIndex([]), null);
});
