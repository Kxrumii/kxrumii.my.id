import assert from 'node:assert/strict';
import { test } from 'node:test';
import { footprint, overlaps, pose, ROW, vinylAmount, visibleRange } from '../src/utils/rowPose.ts';
import { decay, normalizeWheel, rubberBand, springSettled, stepSpring } from '../src/utils/motion.ts';

const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) < eps;

test('tanpa overlap: tiap pasangan sleeve tetangga di semua posisi, dengan dan tanpa hover', () => {
  const count = 12;
  for (let step = 0; step <= 1100; step += 1) {
    const p = step / 100;
    for (const hover of [0, 1]) {
      const focus = Math.round(p);
      const boxes = Array.from({ length: count }, (_, i) => footprint(pose(i - p, i === focus ? hover : 0)));
      for (let i = 0; i < count - 1; i += 1) {
        for (let j = i + 1; j < Math.min(count, i + 3); j += 1) {
          assert.ok(!overlaps(boxes[i], boxes[j], 0.015), `overlap ${i}/${j} di p=${p} hover=${hover}`);
        }
      }
    }
  }
});

test('fokus paling depan; makin jauh makin mundur dan makin redup', () => {
  let lastZ = Infinity;
  let lastIndex = Infinity;
  for (let d = 0; d <= 4; d += 0.25) {
    const right = pose(d);
    const left = pose(-d);
    assert.ok(right.z <= lastZ && right.zIndex <= lastIndex);
    assert.equal(right.zIndex, left.zIndex);
    assert.ok(near(right.z, left.z));
    lastZ = right.z;
    lastIndex = right.zIndex;
  }
  assert.equal(pose(0).dim, 0);
  assert.equal(pose(2).dim, ROW.dimMax);
});

test('vinyl keluar penuh di fokus, sudah masuk penuh sebelum setengah jalan ke tetangga', () => {
  assert.equal(vinylAmount(0), 1);
  assert.equal(vinylAmount(ROW.vinylIn), 0);
  assert.equal(vinylAmount(-1), 0);
  assert.ok(near(pose(0).vinyl, ROW.vinylOut));
  assert.ok(near(pose(0, 1).vinyl, ROW.vinylOut + ROW.vinylHover));
});

test('hover: sleeve fokus berbelok dari condong kiri ke sedikit condong kanan dan maju', () => {
  const rest = pose(0, 0);
  const hovered = pose(0, 1);
  assert.ok(rest.rotY < 0);
  assert.ok(hovered.rotY > 0);
  assert.ok(hovered.z > rest.z);
  // Sleeve yang bukan fokus nggak kena efek hover.
  assert.deepEqual(pose(1, 1), pose(1, 0));
});

test('pose kontinu: geser kecil → perubahan kecil (nggak ada lompatan)', () => {
  for (let d = -4; d <= 4; d += 0.01) {
    const a = pose(d);
    const b = pose(d + 0.01);
    assert.ok(Math.abs(a.x - b.x) < 0.03 && Math.abs(a.y - b.y) < 0.03 && Math.abs(a.z - b.z) < 5, `lompatan di d=${d}`);
  }
});

test('visibleRange dibatasi radius dan ujung daftar', () => {
  assert.deepEqual(visibleRange(0, 18), [0, 4]);
  assert.deepEqual(visibleRange(9.4, 18), [5, 13]);
  assert.deepEqual(visibleRange(17, 18), [13, 17]);
});

test('spring konvergen ke target tanpa meledak', () => {
  let state = { value: 0, velocity: 0 };
  for (let i = 0; i < 240 && !springSettled(state, 1); i += 1) state = stepSpring(state, 1, 1 / 60);
  assert.ok(springSettled(state, 1));
});

test('inertia meluruh dan rubber-band menahan di ujung', () => {
  assert.ok(decay(5, 1) < 0.1);
  assert.ok(near(decay(5, 0), 5));
  assert.equal(rubberBand(3, 0, 5), 3);
  const over = rubberBand(9, 0, 5);
  assert.ok(over > 5 && over < 5.35);
  assert.ok(rubberBand(-9, 0, 5) > -0.35);
});

test('normalizeWheel: sumbu dominan, deltaMode, clamp', () => {
  assert.equal(normalizeWheel(0, 3, 1, 800), 54);
  assert.equal(normalizeWheel(-40, 10, 0, 800), -40);
  assert.equal(normalizeWheel(0, 1, 2, 800), 140);
  assert.equal(normalizeWheel(0, Number.NaN, 0, 800), 0);
});
