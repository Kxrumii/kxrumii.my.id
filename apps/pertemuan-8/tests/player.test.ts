import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crate } from '../src/data/crate.ts';
import { previews } from '../src/data/previews.ts';
import { playedFraction, scrubTime, seekTarget } from '../src/utils/player.ts';
import { contrastRatio, DEFAULT_PALETTE, dominantColor, hexToRgb, paletteFrom, TEXT } from '../src/utils/palette.ts';

test('previews: tiap album di crate punya preview resmi dari CDN Apple, tanpa duplikat', () => {
  assert.equal(Object.keys(previews).length, crate.length);
  for (const entry of crate) {
    const album = previews[entry.id];
    assert.ok(album, `preview hilang untuk ${entry.id}`);
    assert.ok(album.items.length > 0);
    assert.match(album.collectionUrl, /^https:\/\/music\.apple\.com\//);
    const urls = album.items.map((item) => item.url);
    assert.equal(new Set(urls).size, urls.length, 'preview dobel');
    for (const item of album.items) {
      assert.match(item.url, /^https:\/\/audio-ssl\.itunes\.apple\.com\//);
      assert.match(item.listenUrl, /^https:\/\/music\.apple\.com\//);
      assert.ok(item.track, 'tiap preview harus dipasangkan ke judul MusicBrainz');
    }
  }
  assert.ok(previews[crate[0].id].items.some((item) => item.track === 'WILDFLOWER'));
});

test('tiap album punya lagu featured, dan judulnya persis ada di tracklist yang dikurasi', () => {
  for (const entry of crate) {
    assert.ok(entry.featuredTrack, `featured kosong di ${entry.id}`);
    const titles = previews[entry.id].items.map((item) => item.track);
    assert.ok(titles.includes(entry.featuredTrack), `"${entry.featuredTrack}" nggak ada di tracklist ${entry.id}`);
  }
});

test('helper player: progres, seek dari posisi pointer, dan scrub piringan', () => {
  assert.equal(playedFraction({ currentTime: 15, duration: 30 }), 0.5);
  assert.equal(playedFraction({ currentTime: 30, duration: 0 }), 0);
  assert.equal(seekTarget(150, 100, 200, 30), 7.5);
  assert.equal(seekTarget(999, 100, 200, 30), 30);
  assert.equal(seekTarget(150, 100, 0, 30), 0);
  // Satu putaran = 6 detik; mundur nggak boleh lewat 0, maju nggak boleh lewat durasi.
  assert.equal(scrubTime(10, 360, 30, 6), 16);
  assert.equal(scrubTime(10, -180, 30, 6), 7);
  assert.equal(scrubTime(2, -720, 30, 6), 0);
  assert.equal(scrubTime(28, 720, 30, 6), 30);
});

// Generator acak deterministik biar tesnya stabil.
function rng(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

test('palette: kontras teks ≥ 7 dan aksen ≥ 4.5 di atas latar, untuk cover acak', () => {
  const random = rng(8);
  for (let n = 0; n < 200; n += 1) {
    const pixels = new Uint8ClampedArray(32 * 32 * 4);
    const base = [random() * 255, random() * 255, random() * 255];
    for (let i = 0; i < pixels.length; i += 4) {
      pixels[i] = base[0] + (random() - 0.5) * 80;
      pixels[i + 1] = base[1] + (random() - 0.5) * 80;
      pixels[i + 2] = base[2] + (random() - 0.5) * 80;
      pixels[i + 3] = 255;
    }
    const palette = paletteFrom(pixels);
    const bg = hexToRgb(palette.bg);
    assert.ok(contrastRatio(TEXT, bg) >= 7, `teks vs ${palette.bg}`);
    assert.ok(contrastRatio(hexToRgb(palette.accent), bg) >= 4.5, `aksen ${palette.accent} vs ${palette.bg}`);
  }
});

test('dominantColor memilih warna yang jelas, bukan abu-abu yang lebih banyak', () => {
  const pixels: number[] = [];
  for (let i = 0; i < 700; i += 1) pixels.push(128, 128, 128, 255);
  for (let i = 0; i < 300; i += 1) pixels.push(30, 90, 220, 255);
  const { h, s } = dominantColor(pixels);
  assert.ok(h > 200 && h < 240, `hue ${h}`);
  assert.ok(s > 0.5);
  // Cover monokrom → aksen default.
  assert.equal(paletteFrom(new Array(400).fill(0).flatMap(() => [120, 120, 120, 255])).accent, DEFAULT_PALETTE.accent);
});
