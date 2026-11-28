import type { Ref } from 'react';
import { Link } from 'react-router';
import type { ReleaseSummary } from '../types';
import { padIndex } from '../utils/format';
import { VinylDisc } from './VinylDisc';

/** Ajakan ke rilisan berikutnya di crate, di ujung halaman detail. */
interface NextReleaseProps {
  release: ReleaseSummary;
  total: number;
  /** Wadah piringan; posisinya dipakai panggung 3D. */
  discRef?: Ref<HTMLDivElement>;
}

export function NextRelease({ release, total, discRef }: NextReleaseProps) {
  return (
    <Link to={`/catalog/${release.id}`} className="next-release">
      <span className="eyebrow">Rilisan berikutnya · {padIndex(release.order + 1, total)}</span>
      <span className="next-release__title">{release.title}</span>
      <span className="next-release__artist">{release.artist}</span>
      <div ref={discRef} className="next-release__disc">
        <VinylDisc id={release.id} spinning />
      </div>
    </Link>
  );
}
