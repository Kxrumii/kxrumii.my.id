import { useRecordNavigate } from '../hooks/useRecordNavigate';
import type { ReleaseSummary } from '../types';
import { REGION_LABEL } from '../utils/catalog';
import { padIndex, typeLabel } from '../utils/format';
import { SleeveArt } from './SleeveArt';

/** Satu baris Catalog: nomor crate, cover kecil, judul serif, artis, wilayah, format, tahun. */
export function ReleaseRow({ release, total, track = null }: { release: ReleaseSummary; total: number; track?: string | null }) {
  const open = useRecordNavigate();
  return (
    <li className="release-row">
      <a
        href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
        className="release-row__link"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          // Thumbnail cover ikut "terbang" ke posisi hero di halaman detail.
          open(`/catalog/${release.id}`, event.currentTarget.querySelector('.release-row__art'));
        }}
      >
        <span className="release-row__index">{padIndex(release.order + 1, total)}</span>
        <SleeveArt id={release.id} title={release.title} artist={release.artist} size={250} className="release-row__art" />
        <span className="release-row__title">
          {release.title}
          {track && <small className="release-row__track mono">Track · {track}</small>}
        </span>
        <span className="release-row__artist">
          {release.artist}
          {release.artistLatin && <small>{release.artistLatin}</small>}
        </span>
        <span className="release-row__meta">{release.region ? REGION_LABEL[release.region] : '—'}</span>
        <span className="release-row__meta">{typeLabel(release.type)}</span>
        <span className="release-row__year">{release.year ?? '—'}</span>
      </a>
    </li>
  );
}
