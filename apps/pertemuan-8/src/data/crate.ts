import type { CrateEntry } from '../types';

/**
 * Isi crate: 12 rilisan Barat, 12 J-pop, 12 Indonesia, diselang-seling di rak.
 * Metadata (judul, artis, tahun, genre, tracklist) diambil dari MusicBrainz saat
 * runtime; di sini cuma ID release-group dan hal yang nggak ada di API.
 * Semua ID dan video sudah dicek lewat API pada 28 Nov 2026.
 */
export const crate: readonly CrateEntry[] = [
  {
    // Billie Eilish — HIT ME HARD AND SOFT (2024)
    id: '02a544b3-0459-42c7-bd9c-047162e7b67a',
    region: 'west',
    featuredTrack: 'WILDFLOWER',
    // "Billie Eilish - WILDFLOWER (Official Lyric Video)", BillieEilishVEVO
    youtubeId: 'l08Zw-RY__Q',
  },
  { id: 'dd3ec6d3-6e1b-4917-82df-3a086a6578fb', region: 'jp' }, // 結束バンド — 結束バンド (2022)
  { id: 'fcb69560-d266-4928-991c-4d062edf80a9', region: 'id' }, // Hindia — Menari dengan Bayangan (2019)
  { id: '0da340a0-6ad7-4fc2-a272-6f94393a7831', region: 'west' }, // Frank Ocean — Blonde (2016)
  { id: '6ddc7e3d-6fc7-4859-9e35-b666e49b40f5', region: 'jp' }, // YOASOBI — THE BOOK (EP, 2021)
  { id: 'b7bd16e7-b09d-43ae-b047-8e8c768be9eb', region: 'id' }, // Bernadya — Sialnya, Hidup Harus Tetap Berjalan (2024)
  { id: '668e80e0-b35e-4471-9788-0a3d797fe42c', region: 'west' }, // Lorde — Melodrama (2017)
  { id: '673ec982-6d0c-4968-8506-d2b151e3893b', region: 'jp' }, // さユり — ミカヅキの航海 (2017)
  { id: '0df5927a-a5b5-419d-b16a-827e7e3cbb44', region: 'id' }, // .Feast — Membangun & Menghancurkan (2024)
  { id: '6e335887-60ba-38f0-95af-fae7774336bf', region: 'west' }, // Radiohead — In Rainbows (2007)
  { id: 'c60fcd45-9420-30aa-98e5-2bffb894021a', region: 'jp' }, // 宇多田ヒカル — First Love (1999)
  { id: '3ad413ee-099c-4d01-9979-7c4c57d488ae', region: 'id' }, // Tulus — Manusia (2022)
  { id: '406e4a2d-d632-40bc-8119-78f895a3f3c1', region: 'west' }, // Billie Eilish — dont smile at me (EP, 2017)
  { id: '7bf1777c-48b4-491d-aaea-1405c8dd8845', region: 'jp' }, // 米津玄師 — STRAY SHEEP (2020)
  { id: 'a3faea14-63b8-41ec-a778-d564dfe4b1c5', region: 'id' }, // Sal Priadi — MARKERS AND SUCH PENS FLASHDISKS (2024)
  { id: '416bb5e5-c7d1-3977-8fd7-7c9daf6c2be6', region: 'west' }, // Fleetwood Mac — Rumours (1977)
  { id: '4c84aae8-4b9b-4205-83e8-5d8d67879c28', region: 'jp' }, // YOASOBI — アイドル (single, 2023)
  { id: 'be49fc3d-cd1b-3ff8-abe8-bd870fc1ab46', region: 'id' }, // Sheila on 7 — Kisah Klasik untuk Masa Depan (2000)
  { id: 'd9103c72-3807-4378-9ce7-b6f3e8fdd547', region: 'west' }, // Kendrick Lamar — To Pimp a Butterfly (2015)
  { id: '000b747c-a83b-4b00-aa47-a839f6527a92', region: 'jp' }, // Ado — 狂言 (2022)
  { id: 'b9faf541-b099-4915-9344-073cfcdf92ad', region: 'id' }, // Pamungkas — Walk the Talk (2018)
  { id: 'f5093c06-23e3-404f-aeaa-40f72885ee3a', region: 'west' }, // Pink Floyd — The Dark Side of the Moon (1973)
  { id: '77b3bbd2-a07e-4580-b6c9-ac90c91078cc', region: 'jp' }, // 藤井風 — HELP EVER HURT NEVER (2020)
  { id: '7e1c1ac2-7d55-4e38-8cac-2e5e1c7902f4', region: 'id' }, // Banda Neira — Berjalan Lebih Jauh (2013)
  { id: '6eac2e57-ee50-36f8-b0c4-c4c847a2c098', region: 'west' }, // Amy Winehouse — Back to Black (2006)
  { id: 'ff5cc185-fd38-4d98-a06b-695688584c5c', region: 'jp' }, // ヨルシカ — だから僕は音楽を辞めた (2019)
  { id: 'da7d0b82-d618-302d-8e9f-7b1bca8c202b', region: 'id' }, // Efek Rumah Kaca — Efek Rumah Kaca (2007)
  { id: 'f32fab67-77dd-3937-addc-9062e28e4c37', region: 'west' }, // Michael Jackson — Thriller (1982)
  { id: 'bf26aa76-4ac1-497c-a417-4727325c25ad', region: 'jp' }, // King Gnu — CEREMONY (2020)
  { id: '6cc4925d-bc4e-428b-ba0f-4c66755d8932', region: 'id' }, // Kunto Aji — Mantra Mantra (2018)
  { id: '9162580e-5df4-32de-80cc-f45a8d8a9b1d', region: 'west' }, // The Beatles — Abbey Road (1969)
  { id: '14f24696-10f4-4584-a426-1f66a2650cf8', region: 'jp' }, // Official髭男dism — Traveler (2019)
  { id: '5ff8136b-d7ca-39e0-96a5-abc6347b6061', region: 'id' }, // Chrisye — Badai Pasti Berlalu (1977)
  { id: '8e8a594f-2175-38c7-a871-abb68ec363e7', region: 'west' }, // Miles Davis — Kind of Blue (1959)
  { id: '956911dd-1831-457d-a57d-f5feb507baad', region: 'jp' }, // 竹内まりや — Variety (1984)
  { id: '573d91df-6cce-4d00-816c-9e5a693dba89', region: 'id' }, // Reality Club — What Do You Really Know? (2019)
];
