import { useTransitionNavigate } from '../hooks/useTransitionNavigate';
import type { ReleaseSummary } from '../types';
import { LANGUAGE_LABEL } from '../utils/catalog';
import { padIndex, typeLabel } from '../utils/format';
import { enterIndex } from '../utils/transition';
import { SleeveArt } from './SleeveArt';

/** Satu baris Catalog: nomor crate, cover kecil, judul serif, artis, wilayah, format, tahun. */
interface ReleaseRowProps {
  release: ReleaseSummary;
  total: number;
  /** Lagu yang cocok dengan pencarian (kalau yang cocok judul lagunya, bukan album/artis). */
  track?: string | null;
  /** Urutan masuk berurutan. */
  enter?: number;
}

export function ReleaseRow({ release, total, track = null, enter = 0 }: ReleaseRowProps) {
  const go = useTransitionNavigate();
  return (
    <li className="release-row" data-enter="" style={enterIndex(enter)}>
      <a
        href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
        className="release-row__link"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          // Thumbnail cover terbang ke turntable, judulnya ke judul liner notes.
          go(`/catalog/${release.id}`, { source: event.currentTarget.querySelector('[data-hero-id]') });
        }}
      >
        <span className="release-row__index">{padIndex(release.order + 1, total)}</span>
        <SleeveArt id={release.id} title={release.title} artist={release.artist} size={250} className="release-row__art" heroId={release.id} />
        <span className="release-row__title">
          <span className="release-row__name" data-title-id={release.id}>{release.title}</span>
          {track && <small className="release-row__track mono">Track · {track}</small>}
        </span>
        <span className="release-row__artist">
          {release.artist}
          {release.artistLatin && <small>{release.artistLatin}</small>}
        </span>
        <span className="release-row__meta">{release.language ? LANGUAGE_LABEL[release.language] : '—'}</span>
        <span className="release-row__meta">{typeLabel(release.type)}</span>
        <span className="release-row__year">{release.year ?? '—'}</span>
      </a>
    </li>
  );
}
