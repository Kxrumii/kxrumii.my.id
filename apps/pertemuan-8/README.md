# PAW Task 8: Music Archive (React Router)

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![React Router](https://img.shields.io/badge/React_Router-7-CA4245?logo=reactrouter&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)

← [Kembali ke README utama](../../README.md)

Ini website arsip musik. Di website ini ada vinyl 18 album yang bisa digeser, dibuka, lalu diputar lagu per lagu di atas turntable. Isinya 6 album Barat, 6 J-pop, dan 6 Indonesia. Aplikasinya dibangun dengan **React 19 + React Router 7 + Vite 8 + TypeScript (strict)**, jalan di `basename="/tugas/pertemuan-8"` sebagai workspace npm `@kxrumii/pertemuan-8`, dan hasil build-nya masuk ke `public/tugas/pertemuan-8/`.

Alur dan tata letak halaman Archive kuambil dari rancangan A24 Film Library di a24.raviklaassens.com: satu jajaran diagonal, satu item jadi fokus, judulnya di kiri atas, lalu masuk ke detail. Bedanya, di sini isinya album, bukan film. Logo, teks, gambar, font, dan kode dari situs itu nggak kusalin. Semua data album datang dari API publik (lihat bagian Data dan API).

## Screenshot

| Archive | Archive saat di-hover |
|:---:|:---:|
| ![Jajaran piringan di halaman Archive](docs/screenshots/archive.webp) | ![Sleeve fokus disorot, vinyl berputar, detail muncul di sekelilingnya](docs/screenshots/archive-hover.webp) |
| **Catalog: cari judul lagu** | **Detail: turntable saat memutar** |
| ![Pencarian "wildflower" menemukan HIT ME HARD AND SOFT](docs/screenshots/catalog-search.webp) | ![Turntable memutar WILDFLOWER, warna halaman mengikuti cover](docs/screenshots/detail-playing.webp) |

## Fitur

| Bagian | Isi |
|---|---|
| Loader | Hitungan 0 sampai 100 dari progres yang beneran terjadi: font, data album dari MusicBrainz, dan cover yang tampil pertama. Di 100, sleeve yang menunggu di tengah layar meluncur ke posisinya di jajaran, dan sleeve lain masuk dari luar layar. Elemennya sama, jadi nggak ada potongan. |
| Archive `/` | Jajaran sleeve diagonal yang digeser pakai scroll, trackpad, drag, atau ←/→. Gerakannya kontinu (inersia + pegas), memakai fisika yang sama dengan spiral Task 7. Sleeve yang jadi fokus otomatis mengeluarkan vinyl-nya. Cuma sleeve fokus yang bisa di-hover: sleeve-nya menoleh sedikit ke kanan, vinyl berputar, sisa halaman meredup, lalu muncul catatan di sekelilingnya (nomor, tahun, format, genre, lagu featured). Klik sleeve lain = geser ke sleeve itu. Kiri atas cuma berisi judul album dan artisnya. |
| Catalog `/catalog` | Daftar 18 album dengan pencarian, filter (bahasa, format, dekade), urutan, dan halaman (6 album per halaman). Pencariannya juga mencocokkan judul lagu, jadi "wildflower" memunculkan HIT ME HARD AND SOFT dengan keterangan "Track · WILDFLOWER". Semua parameternya tersimpan di URL. |
| Detail `/catalog/:releaseId` | Turntable di kiri, liner notes di kanan (label, nomor katalog, pressing, jumlah pressing vinyl, durasi, genre, tracklist per sisi atau per disc). Tekan play atau klik lagu: tonearm turun, piringan berputar, dan tonearm bergeser ke dalam mengikuti posisi lagu di album. Piringan bisa di-drag memutar buat maju-mundur. Lagu yang lagi diputar tersimpan di URL (`?t=A5`). Warna halaman diambil dari cover album. Selama datanya masih dimuat, piringan berputar pelan, lampunya berkedip, dan tracklist menampilkan status loading. Begitu datanya datang, status itu keluar dan lagu-lagunya masuk satu per satu. |
| Album berikutnya | Di dasar halaman detail ada album berikutnya. Terus scroll ke bawah buat mengisi ring-nya. Sambil ring terisi, vinyl album itu keluar dari sleeve-nya dan warnanya pelan-pelan menyebar. Begitu penuh, halaman naik keluar dan album itu "jatuh" ke turntable. Detailnya sudah diambil duluan, jadi biasanya langsung siap. Polanya sama dengan "next project" di Task 7. |
| Pindah halaman | Semua perpindahan halaman nyambung, dari loader sampai album berikutnya. Antara Archive dan Catalog, cover album yang sedang dilihat terbang jadi barisnya di list (Catalog langsung membuka halaman tempat album itu ada) dan sebaliknya, lewat View Transitions API. Ke dan dari detail, halaman lama memudar cepat, lalu turntable naik, sleeve meluncur dari kiri, dan piringannya jatuh ke platter sambil berputar. Balik ke Archive, jajarannya meluncur masuk lagi dengan album terakhir sebagai fokus. Animasinya baru mulai setelah cover-nya siap, jadi nggak ada sleeve kosong. |
| Aksesibilitas | Semua kontrol bisa dipakai lewat keyboard, progress bar punya `role="slider"`, dan `prefers-reduced-motion` mematikan inersia, putaran, transisi halaman, dan animasi masuk. |

## Penjelasan sesuai rubrik

### Routing

Ada empat route di `src/App.tsx`, semuanya di bawah `RootLayout` (nav, loader, footer):

| Route | Halaman | Jenis |
|---|---|---|
| `/` | `ArchivePage` | index route |
| `/catalog` | `CatalogPage` | nested di dalam `CatalogLayout` |
| `/catalog/:releaseId` | `ReleaseDetailPage` | dynamic route, nested di dalam `CatalogLayout` |
| `*` | `NotFoundPage` | 404 |

`CatalogLayout` membungkus Catalog dan Detail lewat `<Outlet />` sekaligus menampilkan breadcrumb di halaman detail. Pindah halaman pakai `NavLink`/`Link` atau `navigate()`, jadi nggak ada reload. Detail membaca ID album dari URL dengan `useParams`.

### State management

| Jenis | Di mana |
|---|---|
| Local state | `ArchivePage` (sleeve fokus, sorotan hover), `SearchBar` (isi input sebelum dikirim), `Turntable` (posisi scrub), `InfoPanel` (judul yang sedang keluar/masuk) |
| Global state (Context API) | `CrateContext` (daftar album, dipakai Archive, Catalog, Detail, dan loader), `LoaderContext` (fase loader, dibaca nav dan Archive), `PlayerContext` (lagu yang diputar, dibagi turntable, tracklist, dan transport) |
| Server state | `useResource` mengelola status `loading`/`success`/`error`, data, dan coba ulang, dipakai buat daftar album (`CrateContext`) dan detail album (`useRelease`) |
| URL state | `useCatalogParams` (`?q=&lang=&type=&decade=&sort=&page=`), `useArchiveFocus` (`?r=` album yang difokuskan di Archive), `PlayerContext` (`?t=` lagu yang diputar) |
| Form state | `SearchBar`: input controlled dengan validasi (kosong boleh; selain itu 2–60 karakter dan harus ada huruf/angka). Kalau nggak valid, pesannya muncul di bawah input dan pencarian nggak dikirim. |

### Data dan API

- **MusicBrainz** (`services/musicbrainz.ts`): judul, artis, tahun, genre, pressing, dan tracklist. Daftar album diambil sekaligus dengan satu query `rgid:(…)`. Untuk detail, aplikasi memilih satu pressing: vinyl official dulu, lalu fisik sebelum digital. Album yang edisinya kupatok (Hopes and Fears 20, Handwritten (Deluxe)) langsung pakai release itu.
- **Cover Art Archive** (`services/coverArt.ts`): cover album. CORS-nya terbuka, jadi cover juga bisa dibaca kanvas buat mengambil warna halaman.
- **Preview lagu**: cuplikan resmi ±30 detik dari iTunes Search API, diputar lewat elemen `<audio>` biasa, dengan tautan "Listen in full" ke Apple Music. Daftar URL-nya ada di `src/data/previews.ts` (lihat bagian Data dan kurasi). File audionya di-stream dari server Apple, jadi nggak ada file audio di repo.
- **`services/http.ts`**: semua `fetch` ke MusicBrainz lewat sini. Request diantrekan dengan jeda minimal 1,1 detik (aturan rate limit MusicBrainz), ada timeout 15 detik, coba ulang 2 kali kalau server sibuk (503/429), dan hasilnya disimpan di memori + `sessionStorage` selama 6 jam. Request yang sama digabung jadi satu.
- **Loading, error, kosong**: satu komponen `StatusView` dipakai di semua halaman. Kalau MusicBrainz gagal, ada pesan sesuai penyebabnya (sibuk, nggak ketemu, koneksi, timeout) dan tombol coba lagi. Kalau pencarian nggak menemukan apa-apa, muncul state kosong dengan tombol reset.

### Custom hooks

| Hook | Gunanya |
|---|---|
| `useResource` | Server state generik: fetch, status, data, error, coba ulang, plus baca cache biar halaman yang sudah pernah dibuka langsung tampil |
| `useRelease` | Detail satu album (dibangun di atas `useResource`) |
| `useCatalogParams` | Baca dan tulis parameter Catalog di URL, nilai yang aneh dibalikin ke default |
| `useArchiveFocus` | Album fokus di Archive lewat `?r=` |
| `useRowMotion` | Engine jajaran Archive: inersia, pegas, drag, hover, putaran vinyl, dan intro setelah loader. Transform ditulis langsung ke DOM, jadi React cuma render ulang saat album fokus berganti |
| `useAudioPlayer` | Satu elemen `<audio>` beserta status putarnya |
| `useCoverPalette` | Ambil warna dominan cover lalu jadikan palet halaman detail |
| `useNextRecord` | "Terus scroll ke album berikutnya" |
| `useTransitionNavigate` | Semua navigasi di dalam app: menentukan album acuan saat klik, cover yang terbang antara Archive dan Catalog, dan transisi ringan ke/dari detail |
| `useImagesReady` | Menahan animasi masuk sampai cover yang terlihat selesai di-decode |
| `useArrival` | Fase datangnya data di detail (loading, arriving, ready), buat animasi dari status loading ke tracklist |
| `usePreload` | Progres loader dari font, data, dan cover |
| `usePageTitle`, `useReducedMotion` | Judul tab dan preferensi reduced motion |

### Komponen reusable

Ada 20 komponen di `src/components/`, antara lain `RecordSleeve` (sleeve + vinyl, dipakai di Archive dan album berikutnya), `SleeveArt` (cover dengan cadangan tipografi kalau gambar gagal), `StatusView`, `MetaList`, `SearchBar`, `FilterSelect`, `Pagination`, `ReleaseRow`, `Tracklist`, `Turntable`, `Transport`, `NextRecord`, `RecordNotes`, dan `TransitionLink` (link yang pindah halaman lewat transisi yang sama).

### Struktur folder

```text
src/
  components/  komponen tampilan (RecordRow, RecordSleeve, Turntable, Transport, Tracklist, StatusView, …)
  context/     CrateContext, LoaderContext, PlayerContext
  data/        crate.ts (18 album yang kupilih), previews.ts (dibuat skrip kurasi)
  hooks/       custom hooks (lihat tabel di atas)
  pages/       ArchivePage, CatalogLayout, CatalogPage, ReleaseDetailPage, NotFoundPage
  services/    http.ts, musicbrainz.ts, mappers.ts, coverArt.ts (semua akses API ada di sini)
  utils/       logika murni: catalog (search/filter/sort/pagination), validation, rowPose, motion,
               palette, player, nextProgress, progress, format
scripts/       curate-previews.ts, featured-tracks.ts (dijalankan manual, nggak ikut build)
tests/         node --test
docs/          screenshot
```

Pembagiannya: `services/` cuma ngurus ambil dan ubah data API, `utils/` berisi logika murni yang bisa dites tanpa browser, `hooks/` dan `context/` menyambungkan keduanya ke React, sedangkan `components/` dan `pages/` cuma urusan tampilan.

## Data dan kurasi

- **Album** (`src/data/crate.ts`): ID MusicBrainz 18 album yang kupilih, urut per bahasa lagunya: Inggris, Jepang, lalu Indonesia. Urutan ini juga jadi "Archive order" di Catalog.
- **Preview** (`scripts/curate-previews.ts` → `src/data/previews.ts`): skrip ini mencari album yang sama di iTunes (storefront US, JP, atau ID sesuai bahasanya), lalu memasangkan tiap preview ke lagu MusicBrainz lewat judul, atau lewat urutan + durasi (selisih maksimal 3 detik) kalau judulnya beda bahasa. Lagu yang belum ketemu dicari satu per satu dengan syarat ketat (artis sama, judul sama, durasi cocok, bukan versi live atau remix). Hasilnya 250 dari 251 lagu punya preview. Cuma "Night Ambience" (NOAH) yang nggak ada.
- **Kenapa bukan YouTube:** awalnya player-nya pakai embed YouTube. Waktu kucek di browser, 183 dari 189 video lagu ditolak dengan error 150, artinya label melarang lagunya diputar di situs lain. Jadi aku pindah ke preview iTunes yang memang boleh diputar langsung.
- **Lagu featured** (`scripts/featured-tracks.ts`): tiap album punya satu lagu yang paling banyak didengar. Sumbernya peringkat popularitas lagu di Deezer. NOAH dan d'Masiv nggak ada di Deezer, jadi untuk dua album itu kupakai jumlah penonton terbanyak di playlist album resminya di YouTube. Lagu featured jadi lagu pertama yang diputar saat tombol play ditekan.

Kedua skrip dijalankan dari folder ini, misalnya `node scripts/curate-previews.ts --cache /tmp/previews-cache`. Skrip-skrip ini nggak ikut build.

## Tes

Ada 43 tes yang lulus (`node --test`).

- **Jajaran tanpa overlap:** pose tiap sleeve dihitung di `utils/rowPose.ts`, dan tes memastikan dua sleeve bertetangga nggak pernah bersentuhan di 1.100 posisi, baik saat diam maupun saat di-hover (sleeve menoleh + vinyl keluar penuh).
- **Fisika:** pegas konvergen, inersia meluruh, ujung daftar "melar", normalisasi wheel.
- **Catalog:** parsing URL, search (termasuk judul lagu), filter, sort, pagination.
- **Form:** validasi pencarian.
- **Transisi:** arah gerak antarhalaman, album acuan, dan tujuan yang dilengkapi (Archive ke album itu, Catalog ke halaman barisnya) di `utils/transition.ts`.
- **Data:** mapper MusicBrainz memakai fixture JSON asli, pemilihan pressing, nomor lagu multi-disc, pencocokan preview, dan tiap lagu featured benar-benar ada di tracklist albumnya.
- **Player dan warna:** helper seek/scrub, serta palet dari cover yang kontras teksnya minimal 7:1 dan aksennya minimal 4,5:1.

## Menjalankan

```bash
npm run check --workspace=@kxrumii/pertemuan-8
npm test --workspace=@kxrumii/pertemuan-8
npm run build --workspace=@kxrumii/pertemuan-8
npm run dev:t8
```

**Deploy (Nginx):** aplikasi ini SPA dengan `basename`, jadi butuh fallback. Config lengkapnya ada di [`docs/deployment/nginx-spa-fallback.conf`](../../docs/deployment/nginx-spa-fallback.conf).

```nginx
location = /tugas/pertemuan-8 { return 301 /tugas/pertemuan-8/; }
location ^~ /tugas/pertemuan-8/ { try_files $uri $uri/ /tugas/pertemuan-8/index.html; }
```
