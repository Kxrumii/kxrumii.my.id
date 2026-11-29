import type { CrateEntry } from '../types';

/**
 * Isi crate: 6 album berbahasa Inggris, lalu 6 berbahasa Jepang, lalu 6 berbahasa Indonesia (urutan ini juga
 * "Archive order").
 * Metadata (judul, artis, tahun, genre, tracklist) diambil dari MusicBrainz saat runtime; di sini cuma
 * ID release-group dan hal yang nggak ada di API. Semua album punya preview resmi (iTunes) yang cocok
 * dengan tracklist MusicBrainz (lihat scripts/curate-previews.ts dan data/previews.ts).
 * `release` + `edition` mematok satu edisi tertentu; judul edisinya diambil dari release MusicBrainz itu.
 *
 * `featuredTrack` = lagu yang paling banyak didengar di album itu (dicek 28 Nov 2026), ditulis dengan judul
 * MusicBrainz-nya: menurut peringkat popularitas lagu di Deezer (scripts/featured-tracks.ts), kecuali
 * NOAH dan d'Masiv yang albumnya nggak ada di Deezer — untuk dua itu dipakai jumlah penonton terbanyak
 * di playlist album resminya di YouTube.
 */
export const crate: readonly CrateEntry[] = [
  // ── Bahasa Inggris ──
  // Billie Eilish — HIT ME HARD AND SOFT (2024)
  { id: '02a544b3-0459-42c7-bd9c-047162e7b67a', language: 'en', featuredTrack: 'WILDFLOWER' },
  // Tyler, The Creator — CHROMAKOPIA (2024)
  { id: 'ae229bdd-2179-440c-bc78-acf0952914d4', language: 'en', featuredTrack: 'Like Him' },
  {
    // Keane — Hopes and Fears; edisi ulang tahun ke-20 = release 59bd8ddc… "Hopes and Fears 20" (2024).
    id: 'b74d25cf-dcb5-3d19-992c-964fc0c72ba7',
    language: 'en',
    release: '59bd8ddc-d48b-4be7-811f-d1f78b560ae2',
    edition: 'Hopes and Fears 20',
    featuredTrack: 'Somewhere Only We Know',
  },
  {
    // Shawn Mendes — Handwritten; edisi deluxe = release 7deb8b33… (disambiguation "deluxe").
    id: 'd0efb4c9-0578-49e7-bb3f-c64f98871009',
    language: 'en',
    release: '7deb8b33-6f9f-43c6-9d75-7493423a186e',
    edition: 'Handwritten (Deluxe)',
    featuredTrack: 'Imagination',
  },
  // Chase Atlantic — Chase Atlantic (2017)
  { id: '88c98a78-51df-43c8-b722-d73fe500a7a6', language: 'en', featuredTrack: 'Swim' },
  // Bruno Mars — Doo-Wops & Hooligans (2010)
  { id: 'b3d1fbf7-dd1c-4119-a16e-58c2feb5bcb0', language: 'en', featuredTrack: 'Marry You' },
  // ── Bahasa Jepang ──
  { id: 'dd3ec6d3-6e1b-4917-82df-3a086a6578fb', language: 'ja', featuredTrack: '星座になれたら' }, // 結束バンド — 結束バンド (2022)
  // YOASOBI — THE BOOK (EP, 2021)
  { id: '6ddc7e3d-6fc7-4859-9e35-b666e49b40f5', language: 'ja', featuredTrack: 'あの夢をなぞって (Tracing a Dream)' },
  { id: '673ec982-6d0c-4968-8506-d2b151e3893b', language: 'ja', featuredTrack: '平行線' }, // さユり — ミカヅキの航海 (2017)
  { id: '7bf1777c-48b4-491d-aaea-1405c8dd8845', language: 'ja', featuredTrack: '感電' }, // 米津玄師 — STRAY SHEEP (2020)
  // Ado — 狂言 (2022); judul lagunya di MusicBrainz memang huruf Latin.
  { id: '000b747c-a83b-4b00-aa47-a839f6527a92', language: 'ja', featuredTrack: 'KokoroToIuNaNoFukakai' },
  // ヨルシカ — だから僕は音楽を辞めた (2019)
  { id: 'ff5cc185-fd38-4d98-a06b-695688584c5c', language: 'ja', featuredTrack: 'だから僕は音楽を辞めた' },
  // ── Bahasa Indonesia ──
  { id: 'fcb69560-d266-4928-991c-4d062edf80a9', language: 'id', featuredTrack: 'Rumah ke Rumah' }, // Hindia — Menari dengan Bayangan (2019)
  // Bernadya — Sialnya, Hidup Harus Tetap Berjalan (2024)
  { id: 'b7bd16e7-b09d-43ae-b047-8e8c768be9eb', language: 'id', featuredTrack: 'Untungnya, Hidup Harus Tetap Berjalan' },
  { id: '3ad413ee-099c-4d01-9979-7c4c57d488ae', language: 'id', featuredTrack: 'Hati-hati di jalan' }, // Tulus — Manusia (2022)
  { id: 'da7d0b82-d618-302d-8e9f-7b1bca8c202b', language: 'id', featuredTrack: 'Melankolia' }, // Efek Rumah Kaca — Efek Rumah Kaca (2007)
  { id: '1a61d5b8-c1b6-4901-8aab-c56e331c5385', language: 'id', featuredTrack: 'Separuh Aku' }, // NOAH — Seperti Seharusnya (2012)
  { id: 'a442570a-d5ff-4c9a-a2b9-2ce2b7508b9b', language: 'id', featuredTrack: 'Cinta Ini Membunuhku' }, // d’Masiv — Perubahan (2008)
];
