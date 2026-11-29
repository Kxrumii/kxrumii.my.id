# kxrumii.my.id

[![CI](https://github.com/Kxrumii/kxrumii.my.id/actions/workflows/ci.yml/badge.svg)](https://github.com/Kxrumii/kxrumii.my.id/actions/workflows/ci.yml) ![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-26-5FA04E?logo=nodedotjs&logoColor=white)

| [Pertemuan 01: Profil Diri](https://kxrumii.my.id/tugas/pertemuan-1/) | [Pertemuan 06: Task Manager](https://kxrumii.my.id/tugas/pertemuan-6/) |
|:---:|:---:|
| [![Halaman profil diri Task 1](docs/screenshots/pertemuan-1.webp)](https://kxrumii.my.id/tugas/pertemuan-1/) | [![Task Manager Task 6 dalam mode Daftar](docs/screenshots/pertemuan-6.webp)](https://kxrumii.my.id/tugas/pertemuan-6/) |
| [**Pertemuan 07: Showreel**](https://kxrumii.my.id/tugas/pertemuan-7/) | [**Pertemuan 08: Music Archive**](https://kxrumii.my.id/tugas/pertemuan-8/) |
| [![Showreel Task 7 dalam tampilan spiral](docs/screenshots/pertemuan-7.webp)](https://kxrumii.my.id/tugas/pertemuan-7/) | [![Halaman Archive Task 8 dengan jajaran album](docs/screenshots/pertemuan-8.webp)](https://kxrumii.my.id/tugas/pertemuan-8/) |

Ini website pribadiku. Isinya profil, eksperimen-eksperimen kecil, dan tugas kuliah yang aku kerjain sambil belajar. Dibikin pakai Astro dan terus kutambah-tambah seiring aku nemu hal baru.

Di repo yang sama ada juga aplikasi untuk mata kuliah Pengembangan Aplikasi Web (PAW). Tiap tugas kupisah supaya bisa pakai teknologi dan konfigurasi yang cocok buat masing-masing.

Website: [kxrumii.my.id](https://kxrumii.my.id/)

## Isi repository

### Website utama

Website personal yang dibangun dengan Astro dan Tailwind CSS. Di sini ada halaman utama dan halaman yang menghubungkan semua tugas serta eksperimen. Transisi antarhalamannya pakai paket internal `@kxrumii/transition-bridge` di `packages/`.

### Tugas PAW

| Pertemuan | Teknologi | Isi | Tautan |
|---|---|---|---|
| 01 | HTML5, Tailwind CSS | Halaman profil diri dengan HTML5 semantik | [README](apps/pertemuan-1/README.md) · [Demo](https://kxrumii.my.id/tugas/pertemuan-1/) |
| 06 | TypeScript, Vite | Aplikasi pengelola daftar tugas kuliah | [README](apps/pertemuan-6/README.md) · [Demo](https://kxrumii.my.id/tugas/pertemuan-6/) |
| 07 | React, TypeScript, Vite | Showreel karya editku (spiral dan list) | [README](apps/pertemuan-7/README.md) · [Demo](https://kxrumii.my.id/tugas/pertemuan-7/) |
| 08 | React Router, TypeScript, Vite | Music Archive: katalog piringan hitam dengan pemutar album | [README](apps/pertemuan-8/README.md) · [Demo](https://kxrumii.my.id/tugas/pertemuan-8/) |

Source code tiap tugas ada di folder `apps/` masing-masing.

## Teknologi

- Astro untuk website utama.
- Tailwind CSS buat styling.
- React buat antarmuka berbasis komponen.
- TypeScript buat semua aplikasi berbasis JavaScript.
- Vite sebagai dev server dan build tool aplikasi tugas.
- React Router buat navigasi antarhalaman.
- npm Workspaces supaya banyak aplikasi dan paket bisa hidup dalam satu repo.

## Menjalankan project

Pastikan Node.js dan npm sudah terpasang. Project ini pakai Node.js `26.13.1` dan npm `12.2.3`.

Clone repo lalu masuk ke foldernya:

```bash
git clone https://github.com/Kxrumii/kxrumii.my.id.git
cd kxrumii.my.id
```

Aktifkan versi Node.js yang dipakai project, lalu install dependency:

```bash
nvm use
npm ci
```

### Development

Website utama:

```bash
npm run dev
```

Aplikasi tugas dijalankan satu-satu:

```bash
npm run dev:t1
npm run dev:t6
npm run dev:t7
npm run dev:t8
```

Tiap aplikasi punya dev server sendiri, jadi nggak perlu menyalakan yang lain.

### Build

Cek TypeScript dulu, baru build semuanya:

```bash
npm run check
npm run build
```

Hasil build ada di folder `dist/`. Mau lihat hasilnya di lokal:

```bash
npm run preview
```

### Favicon

Favicon dibuat dari satu skrip supaya konsisten:

```bash
npm run favicons
```

Semua halaman pakai ikon yang sama dengan halaman utama, yaitu huruf "F" monospace hijau. Cuma Task 7 yang punya ikon sendiri, logo "F" tanda tangan yang sama dengan logo di halamannya. Skrip ini (`scripts/build-favicons.mjs`, butuh ImageMagick `magick` di PATH buat file `.ico`) menulis `public/favicon.svg`, `public/favicon.ico`, dan ikon data-URI di `index.html` Task 1, Task 6 (aplikasi dan halaman dokumentasi), Task 7, dan Task 8.

## Struktur repository

```text
kxrumii.my.id/
├── apps/
│   ├── pertemuan-1/
│   ├── pertemuan-6/
│   ├── pertemuan-7/
│   └── pertemuan-8/
├── docs/
│   ├── deployment/
│   └── screenshots/
├── packages/
│   └── transition-bridge/
├── public/
├── scripts/
├── src/
├── .github/
│   └── workflows/
├── .nvmrc
├── package.json
└── package-lock.json
```

Website utama ada di `src/`, source code aplikasi tugas ada di `apps/`, dan paket transisi antarhalaman yang dipakai semuanya ada di `packages/transition-bridge/`. Folder `public/tugas/` dibuat otomatis waktu build, jadi nggak perlu diisi manual.

## Halaman website

| URL | Halaman |
|---|---|
| `/` | Beranda |
| `/profil/` | Profil diri (dialihkan ke `/tugas/pertemuan-1/`) |
| `/tugas/` | Arsip tugas PAW |
| `/tugas/pertemuan-1/` | Tugas HTML5 |
| `/tugas/pertemuan-6/` | Aplikasi TypeScript |
| `/tugas/pertemuan-7/` | Showreel karya edit (spiral dan list) |
| `/tugas/pertemuan-8/` | Music Archive (arsip musik dan pemutar album) |

## Deployment

Production-nya jalan di home server pribadi. Hasil build statis disajikan Nginx, dan Cloudflare Tunnel yang menyambungkan server ke domain publik.

Build nggak kujalankan di server karena hardware dan toolchain-nya kurang cocok. Servernya Intel Core i3-3210 (Ivy Bridge) dengan RAM 8 GB dan nggak mendukung AVX2. Waktu dicoba, salah satu komponen native compiler Astro (`@astrojs/compiler-rs`) kena `Illegal instruction` di server, padahal build yang sama jalan lancar di laptop. Penyebab pastinya belum ketemu, tapi cukup jelas bahwa server ini belum cocok buat toolchain build yang kupakai sekarang.

Jadi build kulakukan di laptop atau GitHub Actions runner. Hasilnya berupa file statis yang dikirim ke server, diekstrak ke folder release sendiri, lalu diaktifkan dengan memindahkan symlink `current`. Release sebelumnya tetap disimpan, jadi kalau ada masalah tinggal pindahkan symlink-nya balik. Dengan begitu server nggak perlu kompilasi apa-apa dan fokus melayani website.

Task 7 dan Task 8 adalah SPA, jadi Nginx butuh fallback ke `index.html` masing-masing. Contoh config-nya ada di [`docs/deployment/nginx-spa-fallback.conf`](docs/deployment/nginx-spa-fallback.conf).

Source code dan perubahan disimpan di GitHub. GitHub Actions juga menjalankan pengecekan otomatis tiap ada pull request.

## Catatan

Project ini masih berkembang, dan sebagian tugas juga belum final. Isi dan fiturnya bisa berubah seiring aku belajar hal baru di kuliah dan di web.
