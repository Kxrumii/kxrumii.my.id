# PAW Task 7: Showreel Fahrii (React + Vite)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

← [Kembali ke README utama](../../README.md)

Ini showreel-ku sebagai editor, tempat aku nunjukin karya editan. Ada galeri **spiral 3D** dan mode **list**, dibangun dengan **React 19 + Vite 8 + TypeScript (strict) + React Router 7**. Aplikasinya jalan di `basename="/tugas/pertemuan-7"` sebagai workspace npm `@kxrumii/pertemuan-7`, dan hasil build-nya masuk ke `public/tugas/pertemuan-7/`.

## Screenshot

| Spiral | List saat di-hover |
|:---:|:---:|
| ![Kartu karya di heliks spiral dengan caption karya aktif di kiri bawah](docs/screenshots/spiral.webp) | ![Daftar judul karya dengan sampul muncul di belakang judul yang di-hover](docs/screenshots/list.webp) |
| **Halaman karya** | **Menu** |
| ![Halaman Love Letter From Violet Evergarden dengan preview video dan tombol play](docs/screenshots/proyek.webp) | ![Panel menu putih berisi works, about, dan ikon sosial](docs/screenshots/menu.webp) |

## Fitur

| Bagian | Isi |
|---|---|
| Gate | Hitungan 0 sampai 100, lalu berubah jadi logo **F tanda tangan**. Hurufnya punya bar atas yang bergelombang, batang yang melingkar di bawah lalu mengayun balik melintang, dan palang pendek. Logonya "ditulis" goresan demi goresan saat hitungan mencapai 100. Di bawahnya ada teks "Fahrii ✳ showreel / editor", lalu pilihan **enter with sound** atau **enter without sound**. Latarnya transparan, jadi trail ASCII sudah kelihatan. Setelah memilih, teks larut dan logo F terbang (FLIP) ke kiri atas. Bintang muncul menyebar dari titik itu, lalu chrome dan spiral masuk bertahap. Nggak ada panel yang naik. |
| Background | Satu canvas 2D permanen (bukan WebGL) dengan tiga lapis: **pixel stars** (berkelip bertingkat pada tick 16 fps, ada bintang jatuh), **ASCII wake** (jejak karakter yang mengikuti kursor, panjang dan terangnya tergantung kecepatan), dan **ripple** saat klik di area kosong. |
| Chrome | Logo F di kiri atas (tag "Fahrii" muncul saat hover; klik sekali balik ke beranda, tiga klik cepat balik ke portal tugas), switch **spiral • list**, tombol **menu** yang membesar jadi panel putih dengan ikon sosial yang sama kayak footer Pertemuan 1, dan tombol suara. Di halaman proyek, menu memberi tempat buat tombol close, dan logo serta tombol suara berbalik warna (`mix-blend-mode: difference`). |
| Spiral | Heliks vertikal dengan CSS 3D. Bisa digerakkan pakai wheel, drag, atau panah, dan ada inersia serta snap. Cuma sisi depan heliks yang kelihatan, dan jaraknya dijamin **nggak overlap** (lihat bagian Tes). Caption karya aktif ada di **kiri bawah**, rata kiri. |
| List | Judul rata tengah, dengan index dan kategori di **atas** judul. Saat hover, judul lain meredup dan sampul muncul membesar lalu mengikuti kursor. Pindah ke judul lain, sampul berikutnya membesar menutupi sampul sebelumnya. Keluar dari judul, sampul masih ikut kursor sekitar 0,6 detik (jadi gerakan melengkung ke judul lain nggak bikin sampul tertahan), lalu mengecil dan hilang. |
| Spiral ↔ list | Waktu pindah, kartu mengecil menjauh (stagger dari depan) atau judul naik keluar dari mask, baru tampilan berikutnya masuk. |
| Proyek `/work/:slug` | Kartu putih dengan tombol close, preview setinggi layar berupa **loop bisu** karya, judul 5 kolom plus deskripsi 3 kolom dengan reveal, dan styleframes kiri/kanan yang membesar saat di-scroll. Sesudahnya ada layar **next project** dengan tag "see the case" / "scroll". **Terus scroll di dasar** halaman untuk buka karya berikutnya, atau **terus scroll ke atas di puncak** halaman untuk buka karya sebelumnya (pil "previous · judul" plus bar). Halaman sebelumnya terbuka di bagian dasarnya. Ada cooldown setelah tiba supaya momentum trackpad nggak berantai. Transisinya fade + geser + skala, arahnya menyesuaikan next/prev, dan nggak ada wipe yang berkedip. |
| Player | Overlay layar penuh: poster blur di belakang, video dalam bingkai sesuai rasio aslinya, dan pil kontrol putih (play/pause, mute, scrubber 4 still, close). Videonya embed YouTube *nocookie* tanpa kontrol bawaan, dikendalikan lewat `postMessage` (`video/youtubeBridge.ts`), tanpa script tambahan. Iframe sengaja dibuat lebih tinggi dari bingkai lalu dipotong, jadi judul, "More videos", dan logo YouTube jatuh di luar area yang kelihatan. Tombolnya: Space/K, M, ←/→, Esc. Musik diam selama player terbuka. |
| About | Intro singkat soal situs ini (sampul karya terselip di sela kata), tautan sosial (ikon + handle), dan kredit. |
| Suara | Satu `AudioContext` lazy. BGM **Shelter** di-loop penuh dengan crossfade 2 detik. SFX-nya prosedural, buat hover, klik, menu, switch, trail, ripple, bintang muncul, bintang jatuh, dan next. |

## Logo dan favicon

Logo F tanda tangan digambar dari path di `src/logo/signature.ts`. Path yang sama dipakai buat animasi tulis di gate, logo di chrome, dan favicon Task 7. Halaman lain pakai favicon halaman utama (huruf F monospace hijau). Semua favicon dibuat dengan `npm run favicons` dari root repo (`scripts/build-favicons.mjs`, butuh ImageMagick `magick` untuk file `.ico`).

## Musik (Shelter): file-nya nggak ada di repo

"Shelter (Official Piano Version)" (Porter Robinson & Madeon) itu file punyaku dan nggak pernah di-commit.

- **Development:** taruh file di `apps/pertemuan-7/local-media/shelter.webm`. Foldernya sudah di-exclude lewat `.git/info/exclude`.
- **Production:** aplikasi memutar `/tugas/pertemuan-7/media/shelter.webm`. File itu kutaruh sendiri di server (`<webroot>/tugas/pertemuan-7/media/shelter.webm`) dan sudah ada sejak deploy 29 November 2026. Karena tiap deploy membuat folder release baru, file ini (beserta preview loop) harus ikut disalin ke release berikutnya.
- Kalau file nggak ada (404, atau SPA mengembalikan `index.html`), status musik jadi `unavailable`. Situsnya tetap jalan tanpa musik dan cuma SFX yang bunyi.

## Karya dan media

- **Data:** `src/data/works.ts` berisi 9 karya. Judulnya diambil dari judul YouTube atau nama file, lalu kukoreksi. Enam karya ada di YouTube. Tiga lainnya (ILUSI GARIS KEMISKINAN, Rahmatan Lil Alamin, Sundays) belum ada, jadi sementara menampilkan "video segera hadir".
- **Detail karya:** Deskripsi gak ngambil dari Youtube (manual). Tahun masih kosong (`null`) kecuali A Signal From Outer Space (2024). Kategorinya `mograph`, `edit`, `film` (Rahmatan Lil Alamin), dan `video` (ILUSI GARIS KEMISKINAN, UIN ONE FOR ALL).
- **Sampul (di-commit):** `public/works/<slug>/cover.webp`. Untuk karya yang ada di YouTube, sampulnya adalah thumbnail YouTube (maxres, atau sd/hq dengan letterbox dipotong jadi 16:9). Sisanya diambil dari frame videonya.
- **Styleframes (di-commit):** `public/works/<slug>/f1.webp` dan seterusnya. Cara pilihnya, berurutan: gambar sendiri di `local-media/frames/<slug>/` (png, jpg, atau webp, diurutkan berdasarkan nama) menang duluan. Kalau nggak ada, dipakai timestamp di array `frames` pada daftar WORKS di `tools/media.mjs`. Kalau itu juga kosong, skrip memilih tiga momen paling detail dari 11 titik waktu, jadi nggak pernah frame hitam. Karya yang nggak punya video lokal tapi ada di YouTube (UIN ONE FOR ALL) pakai frame otomatis YouTube (hq1–hq3) yang dipotong jadi 16:9, dan nggak punya loop preview (`preview: false`). Kalau jumlah styleframe sebuah karya bukan 3, set `frames: n` di `src/data/works.ts`.
- **Preview loop (nggak di-commit):** loop bisu 6 detik 720p di `local-media/previews/<slug>.mp4` (sekitar 0,2 sampai 1,6 MB per karya). Di production, file-nya ada di `<webroot>/tugas/pertemuan-7/media/previews/<slug>.mp4` (sudah diunggah bersama Shelter). Kalau file nggak ada, preview menampilkan sampul.
- **Membuat ulang:** `node apps/pertemuan-7/tools/media.mjs`. Flag yang tersedia: `--stills` (sampul dan styleframe saja), `--covers` (cuma thumbnail YouTube, nggak butuh video lokal), dan `--only <slug>` (satu karya saja, bisa digabung dengan flag lain). Butuh `ffmpeg`. Video sumbernya ada di `local-media/`, yang nggak ikut git.
- **Menambah link unlisted:** isi `youtubeVideoId` karya itu di `works.ts`, terus tambahin `youtube: '<id>'` di daftar WORKS `tools/media.mjs` biar sampulnya ikut pakai thumbnail YouTube (`--covers --only <slug>`).

## Bukti React

- **Komponen + props:** 22 komponen di `src/components/`, antara lain `Logo`, `LogoMark`, `SocialIcon`, `SocialLinks`, `PillButton`, `RollingLabel`, `WorkCover`, `StarField`, `SpiralView`, `ListView`, `ViewSwitch`, `SoundButton`, `TransitionLink`, `Menu`, `Loader`, dan `project/*` (`ProjectPreview`, `ProjectInfos`, `ProjectStyleframes`, `VideoPlayer`, `NextProject`, `PrevProject`).
- **State:**
  - `Layout`: fase `gate → entering → entered`, origin bintang, `menuOpen`
  - `WorksPage`: view dan fase keluar
  - `SpiralView`: karya aktif
  - `ListView`: tumpukan sampul yang di-hover dan status tampil/sembunyi preview
  - `ProjectPreview`: player terbuka dan status loop preview
  - `VideoPlayer`: status putar, mute, dan waktu
  - `Loader`: progres dan fase
  - suara: lewat `useSyncExternalStore`
- **Custom hooks:** `useSpiral`, `useEdgeNavigation` (terus scroll ke karya berikutnya/sebelumnya), `useSound`, `usePageTitle`, `useReducedMotion`.
- **Event handler:** wheel, pointer (drag/trail/ripple), keyboard, touch, hover, dan klik.
- **Conditional rendering:** gate, menu per route, video atau sampul, styleframes, kontak, 404.
- **List rendering dengan key:** kartu spiral, baris list, ikon sosial, styleframes, dan potongan teks About.

## Struktur

```text
src/
  assets/      fonts/ (Inter Tight, OFL)
  audio/       sound.ts (engine + SFX), music.ts (Shelter), loopPlan.ts (jadwal crossfade, murni), useSound.ts
  background/  pixelStars.ts (adaptasi @uicapsule), asciiWake.ts, ripple.ts (semua murni)
  components/  Layout, Loader, StarField, Logo/LogoMark, Menu, SocialLinks/SocialIcon, SoundButton, PillButton,
               RollingLabel, ViewSwitch, TransitionLink, WorkCover, SpiralView, ListView, project/...
  data/        works.ts, profile.ts
  hooks/       useEdgeNavigation.ts, usePageTitle.ts, useReducedMotion.ts
  logo/        signature.ts (path logo F, dipakai juga buat favicon)
  pages/       WorksPage, ProjectPage, AboutPage, NotFoundPage
  spiral/      geometry.ts (pose + proyeksi layar, murni), useSpiral.ts
  styles/      tokens, base, background, loader, chrome, works, pages, motion
  utils/       works.ts, interleave.ts, nextProgress.ts, clickStreak.ts, previewStack.ts
  video/       youtubeBridge.ts (protokol postMessage YouTube, murni)
  transition.ts  navigasi antarhalaman dengan transisi berarah
tools/         media.mjs (still + preview, ffmpeg), timestamp.mjs (parser timestamp)
tests/         spiral, works, background, loopPlan, nextProgress, edge, youtubeBridge, timestamp, clickStreak, previewStack (node --test)
```

## Tes

Ada 70 tes yang lulus.

- **Spiral tanpa overlap:** `projectCard()` memproyeksikan setiap kartu yang kelihatan dengan rantai transform yang sama seperti di CSS (konstanta kamera cuma ada di `geometry.ts`, hook-nya yang menuliskan ke DOM). Uji separating-axis memastikan nggak ada dua kartu yang beririsan pada 4 ukuran viewport, 4 jumlah karya, dan 97 posisi.
- **Background:** densitas, grid 5 px, regenerasi 15%, twinkle bertingkat, bintang jatuh, trail yang meluruh dan dibatasi, serta ripple. Semuanya pakai RNG ber-seed.
- **Loop musik:** tiap fade-in tepat bertepatan dengan fade-out sebelumnya, dan kurvanya equal-power.
- **Next progress:** normalisasi wheel, akumulasi, pengurasan, dan deteksi dasar halaman.
- **Tepi halaman:** deteksi dasar/puncak halaman dan arah next/previous, termasuk jeda setelah tiba.
- **Preview list:** tumpukan sampul saat hover (layer baru membesar di atas, maksimal 3 layer).
- **Data karya:** slug unik, file sampul dan styleframe benar-benar ada, tahun dan peran yang belum diketahui tetap `null`.
- **YouTube bridge:** URL embed, format pesan, filter origin, dan pembacaan status putar.
- **Klik beruntun:** tiga klik cepat di logo terdeteksi, klik lambat nggak.
- **Timestamp:** parser timestamp untuk `frames` di `tools/media.mjs`.

## Menjalankan

```bash
npm run check --workspace=@kxrumii/pertemuan-7
npm test --workspace=@kxrumii/pertemuan-7
npm run build --workspace=@kxrumii/pertemuan-7
npm run dev --workspace=@kxrumii/pertemuan-7 -- --port 5177 --strictPort
```

**Deploy (Nginx):** aplikasi ini SPA dengan `basename`, jadi butuh fallback. Config lengkapnya ada di [`docs/deployment/nginx-spa-fallback.conf`](../../docs/deployment/nginx-spa-fallback.conf).

```nginx
location = /tugas/pertemuan-7 { return 301 /tugas/pertemuan-7/; }
location ^~ /tugas/pertemuan-7/ { try_files $uri $uri/ /tugas/pertemuan-7/index.html; }
```

## Yang belum selesai

Aplikasinya sudah online di [kxrumii.my.id/tugas/pertemuan-7](https://kxrumii.my.id/tugas/pertemuan-7/), lengkap dengan Shelter dan preview loop. Yang masih kurang:

1. Menambahkan link unlisted untuk tiga karya yang belum ada di YouTube.
