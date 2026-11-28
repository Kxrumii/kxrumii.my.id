import { Link } from 'react-router';
import type { ReleaseSummary } from '../types';
import { REGION_LABEL } from '../utils/catalog';
import { padIndex, typeLabel } from '../utils/format';
import { SaveButton } from './SaveButton';
import { SleeveArt } from './SleeveArt';

/** Satu baris di Index: nomor crate, cover kecil, judul, artis, tahun, format. */
export function ReleaseRow({ release, total }: { release: ReleaseSummary; total: number }) {
  return (
    <li className="release-row">
      <Link to={`/catalog/${release.id}`} className="release-row__link">
        <span className="release-row__index">{padIndex(release.order + 1, total)}</span>
        <SleeveArt id={release.id} title={release.title} artist={release.artist} size={250} className="release-row__art" />
        <span className="release-row__title">{release.title}</span>
        <span className="release-row__artist">
          {release.artist}
          {release.artistLatin && <small>{release.artistLatin}</small>}
        </span>
        <span className="release-row__meta">{release.region ? REGION_LABEL[release.region] : '—'}</span>
        <span className="release-row__meta">{typeLabel(release.type)}</span>
        <span className="release-row__year">{release.year ?? '—'}</span>
      </Link>
      <SaveButton release={release} compact />
    </li>
  );
}
