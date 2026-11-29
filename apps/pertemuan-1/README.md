# PAW Task 1: Profil Diri (HTML5)

![HTML5](https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

← [Kembali ke README utama](../../README.md)

Ini tugas pertama PAW: halaman profil diri satu halaman yang kutulis dengan HTML5 semantik, tanpa framework UI. Aplikasinya jalan sebagai workspace npm `@kxrumii/pertemuan-1` dengan base path `/tugas/pertemuan-1/`.

Halamannya punya tiga bagian (perkenalan, profil diri, dan jadwal kuliah semester 5 dalam bentuk tabel) plus footer berisi tautan sosial. Navigasi samping ada di desktop, header ringkas di layar kecil, dan tema terang atau gelap bisa diganti lewat tombol di navigasi. Pilihan tema disimpan di `localStorage`, dan kalau belum ada pilihan, halaman ngikutin tema sistem.

## Screenshot

| Perkenalan | Profil diri |
|:---:|:---:|
| ![Bagian perkenalan dengan judul "Salam kenal, aku Fahri."](docs/screenshots/perkenalan.webp) | ![Bagian profil diri dengan foto dan biodata singkat](docs/screenshots/profil.webp) |
| **Jadwal semester 5** | **Tema gelap** |
| ![Tabel mata kuliah semester 5](docs/screenshots/jadwal.webp) | ![Tabel jadwal yang sama dalam tema gelap](docs/screenshots/tema-gelap.webp) |

## Teknologi

- HTML5 dengan elemen semantik (`header`, `nav`, `main`, `section`, `footer`, `figure`, `table`).
- Tailwind CSS 4 lewat plugin `@tailwindcss/vite`.
- Vite sebagai dev server dan build tool.
- JavaScript biasa (tanpa TypeScript) buat interaksi kecil di halaman: progress bar scroll, toggle tema, dan animasi muncul saat di-scroll.
- `@kxrumii/transition-bridge` buat transisi antarhalaman. Pemasangannya ada di `src/transition.js`.

## Struktur folder

```text
apps/pertemuan-1/
├── public/
│   └── foto-diri.png
├── src/
│   ├── style.css
│   └── transition.js
├── index.html
├── package.json
└── vite.config.ts
```

- `index.html` berisi seluruh isi halaman beserta script inline buat tema dan animasi.
- `src/style.css` mengimpor Tailwind dan CSS transition bridge, lalu menambah gaya animasi muncul dan pengaturan transisi halaman.
- `src/transition.js` memasang transition bridge dan menyamakan warna canvas dengan tema yang aktif.

## Menjalankan

Dari root repo, setelah `npm ci`:

```bash
npm run dev:t1
```

Task ini belum punya script `check`, jadi `npm run check` di root melewatinya. Build-nya ikut jalan lewat `npm run build` di root, dan hasilnya ditulis ke `public/tugas/pertemuan-1/`. Folder itu dibuat otomatis, jadi nggak perlu diisi manual.
