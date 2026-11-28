import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CAMERA_Z,
  discPose,
  fovFor,
  heroPose,
  labelCloseUp,
  mixPose,
  PX,
  shelfPose,
  toWorld,
} from '../src/scene/layout.ts';

const desktop = { width: 1440, height: 900 };
const phone = { width: 390, height: 844 };

/** Proyeksi titik dunia ke piksel layar, kamera di (cx, cy, cz) menghadap -z. */
function project(x: number, y: number, z: number, viewport: typeof desktop, camera = { x: 0, y: 0, z: CAMERA_Z }) {
  const tanHalf = Math.tan((fovFor(viewport) * Math.PI) / 360);
  const distance = camera.z - z;
  const ndcX = (x - camera.x) / (distance * tanHalf * (viewport.width / viewport.height));
  const ndcY = (y - camera.y) / (distance * tanHalf);
  return { px: ((ndcX + 1) / 2) * viewport.width, py: ((1 - ndcY) / 2) * viewport.height };
}

test('bidang z = 0 terpetakan 1:1 ke piksel layar', () => {
  for (const viewport of [desktop, phone]) {
    const world = toWorld(300, 200, viewport);
    const back = project(world.x, world.y, 0, viewport);
    assert.ok(Math.abs(back.px - 300) < 1e-6);
    assert.ok(Math.abs(back.py - 200) < 1e-6);
  }
});

test('pose hero menempel di kotak DOM', () => {
  const rect = { left: 100, top: 185, width: 460, height: 460 };
  const pose = heroPose(rect, desktop);
  const topLeft = project(pose.x - pose.s / 2, pose.y + pose.s / 2, 0, desktop);
  assert.ok(Math.abs(topLeft.px - 100) < 1e-6);
  assert.ok(Math.abs(topLeft.py - 185) < 1e-6);
  assert.ok(Math.abs(pose.s * PX - 460) < 1e-9);
  const disc = discPose({ left: 0, top: 0, width: 420, height: 420 }, desktop);
  assert.ok(Math.abs(disc.s * 0.96 * PX - 420) < 1e-6);
  assert.equal(disc.sleeve, 0);
});

test('rak: fokus di depan dan paling terang, tetangga kanan diberi ruang buat piringan', () => {
  const focus = shelfPose(0, desktop);
  const left = shelfPose(-1, desktop);
  const right = shelfPose(1, desktop);
  assert.equal(focus.z, 0);
  assert.ok(left.z < 0 && right.z < 0);
  assert.ok(focus.out > 0.5);
  assert.ok(right.x - focus.x > focus.x - left.x, 'kanan lebih jauh karena piringan keluar ke kanan');
  assert.ok(focus.shade > right.shade);
  assert.equal(shelfPose(7, desktop).alpha, 0);
  assert.ok(Math.abs(focus.s * PX - Math.min(900 * 0.38, 380)) < 1e-9);
});

test('close-up label: label tampil ringPx di tengah layar', () => {
  const focus = shelfPose(0, desktop);
  const ringPx = 240;
  const camera = labelCloseUp(focus, ringPx, 0.34);
  const labelRadius = focus.s * 0.48 * 0.34;
  const center = project(camera.x, camera.y, focus.z, desktop, camera);
  const edge = project(camera.x + labelRadius, camera.y, focus.z, desktop, camera);
  assert.ok(Math.abs(center.px - 720) < 1e-6 && Math.abs(center.py - 450) < 1e-6);
  assert.ok(Math.abs((edge.px - center.px) * 2 - ringPx) < 1e-6);
});

test('mixPose interpolasi linear', () => {
  const a = shelfPose(0, desktop);
  const b = shelfPose(2, desktop);
  assert.deepEqual(mixPose(a, b, 0), a);
  assert.deepEqual(mixPose(a, b, 1), b);
  assert.ok(Math.abs(mixPose(a, b, 0.5).x - (a.x + b.x) / 2) < 1e-9);
});
