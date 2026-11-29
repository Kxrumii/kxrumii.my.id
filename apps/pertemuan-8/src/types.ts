export type ReleaseType = 'album' | 'ep' | 'single' | 'other';

/** Kategori crate berdasarkan bahasa lagunya: Inggris, Jepang, atau Indonesia. */
export type Language = 'en' | 'ja' | 'id';

/** Satu entri kurasi di crate: cuma ID MusicBrainz plus info yang nggak ada di API. */
export interface CrateEntry {
  /** MBID release-group. */
  id: string;
  language: Language;
  /** Judul track yang mau disorot (dicocokkan tanpa beda huruf besar/kecil). */
  featuredTrack?: string;
  /** MBID release (edisi) yang dipakai sebagai tracklist, menggantikan pilihan otomatis `pickPressing`. */
  release?: string;
  /** Judul edisi dari release MusicBrainz di atas (mis. "Hopes and Fears 20"), ditampilkan sebagai judul. */
  edition?: string;
}

/** Satu preview lagu resmi (cuplikan ±30 detik) dari iTunes Search API. */
export interface PreviewItem {
  /** URL audio preview (AAC) di CDN Apple. */
  url: string;
  /** Judul lagu apa adanya di iTunes. */
  title: string;
  /** Judul lagu MusicBrainz yang dipasangkan saat kurasi (judul, atau urutan + durasi yang cocok). */
  track?: string;
  /** Halaman lagu di Apple Music, buat "Listen in full". */
  listenUrl: string;
}

export interface AlbumPreviews {
  /** ID koleksi (album) di iTunes. */
  collectionId: number;
  /** Halaman album di Apple Music. */
  collectionUrl: string;
  /** Storefront tempat album ini dicari (US, JP, ID). */
  country: string;
  items: PreviewItem[];
}

export interface ReleaseSummary {
  id: string;
  title: string;
  artist: string;
  /** Tanggal rilis pertama apa adanya dari API (YYYY, YYYY-MM, atau YYYY-MM-DD). */
  date: string | null;
  year: number | null;
  type: ReleaseType;
  /** `null` untuk rilisan di luar crate (dibuka langsung lewat URL). */
  language: Language | null;
  tags: string[];
  /** Nama artis versi Latin kalau nama aslinya bukan huruf Latin (mis. "Kessoku Band"). */
  artistLatin: string | null;
  /** Alias artis dari MusicBrainz, cuma dipakai buat pencarian. */
  aliases: string[];
  /** Urutan di crate, dipakai buat sort default. */
  order: number;
  featuredTrack: string | null;
  /** Judul semua lagu (dari playlist yang dikurasi), buat pencarian judul lagu tanpa request tambahan. */
  trackTitles: string[];
}

export interface Track {
  id: string;
  /** Nomor di sleeve, misalnya "A1" atau "3". */
  number: string;
  /** Sisi piringan ("A", "B", …) kalau nomornya pakai huruf. */
  side: string | null;
  /** Nomor disc kalau rilisannya lebih dari satu medium tanpa nomor sisi. */
  disc: number | null;
  title: string;
  lengthMs: number | null;
  featured: boolean;
  /** Preview resmi lagu ini (±30 detik, dari iTunes), `null` kalau nggak ada. */
  previewUrl: string | null;
  /** Halaman lagu di Apple Music buat dengar versi penuh. */
  listenUrl: string | null;
}

export interface Pressing {
  id: string;
  format: string | null;
  country: string | null;
  date: string | null;
  label: string | null;
  catalogNumber: string | null;
}

export interface ReleaseDetail extends ReleaseSummary {
  genres: string[];
  pressing: Pressing;
  /** Jumlah rilisan official berformat vinyl di release-group ini. */
  vinylPressings: number;
  tracks: Track[];
  totalMs: number | null;
  /** Halaman album di Apple Music (buat "Listen in full"). */
  albumUrl: string | null;
}

export type SortKey = 'crate' | 'title-asc' | 'title-desc' | 'artist-asc' | 'year-desc' | 'year-asc';

export interface CatalogParams {
  q: string;
  language: Language | 'all';
  type: ReleaseType | 'all';
  /** Tahun awal dekade, misalnya 1990. */
  decade: number | null;
  sort: SortKey;
  page: number;
}

