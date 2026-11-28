export type ReleaseType = 'album' | 'ep' | 'single' | 'other';

/** Kategori crate: lagu Barat, J-pop, atau Indonesia. */
export type Region = 'west' | 'jp' | 'id';

/** Satu entri kurasi di crate: cuma ID MusicBrainz plus info yang nggak ada di API. */
export interface CrateEntry {
  /** MBID release-group. */
  id: string;
  region: Region;
  /** Judul track yang mau disorot (dicocokkan tanpa beda huruf besar/kecil). */
  featuredTrack?: string;
  /** ID video YouTube resmi yang sudah dicek lewat oEmbed. */
  youtubeId?: string;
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
  region: Region | null;
  tags: string[];
  /** Nama artis versi Latin kalau nama aslinya bukan huruf Latin (mis. "Kessoku Band"). */
  artistLatin: string | null;
  /** Alias artis dari MusicBrainz, cuma dipakai buat pencarian. */
  aliases: string[];
  /** Urutan di crate, dipakai buat sort default. */
  order: number;
  featuredTrack: string | null;
  youtubeId: string | null;
}

export interface Track {
  id: string;
  /** Nomor di sleeve, misalnya "A1" atau "3". */
  number: string;
  /** Sisi piringan ("A", "B", …) kalau nomornya pakai huruf. */
  side: string | null;
  title: string;
  lengthMs: number | null;
  featured: boolean;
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
}

export type SortKey = 'crate' | 'title-asc' | 'title-desc' | 'artist-asc' | 'year-desc' | 'year-asc';

export interface CatalogParams {
  q: string;
  region: Region | 'all';
  type: ReleaseType | 'all';
  /** Tahun awal dekade, misalnya 1990. */
  decade: number | null;
  sort: SortKey;
  page: number;
}

export interface NoteInput {
  rating: number;
  text: string;
}

export interface SavedRelease {
  id: string;
  title: string;
  artist: string;
  year: number | null;
  savedAt: string;
  note: (NoteInput & { updatedAt: string }) | null;
}
