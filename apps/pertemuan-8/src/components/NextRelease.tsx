import { Link } from 'react-router';
import type { ReleaseSummary } from '../types';
import { padIndex } from '../utils/format';
import { VinylDisc } from './VinylDisc';

/** Ajakan ke rilisan berikutnya di crate, di ujung halaman detail. */
export function NextRelease({ release, total }: { release: ReleaseSummary; total: number }) {
  return (
    <Link to={`/catalog/${release.id}`} className="next-release">
      <span className="eyebrow">Rilisan berikutnya · {padIndex(release.order + 1, total)}</span>
      <span className="next-release__title">{release.title}</span>
      <span className="next-release__artist">{release.artist}</span>
      <VinylDisc id={release.id} spinning className="next-release__disc" />
    </Link>
  );
}
