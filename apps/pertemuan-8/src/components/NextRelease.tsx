import { useRef } from 'react';
import { useRecordNavigate } from '../hooks/useRecordNavigate';
import type { ReleaseSummary } from '../types';
import { padIndex } from '../utils/format';
import { RecordSleeve } from './RecordSleeve';

/** Ajakan ke rilisan berikutnya di ujung halaman detail. */
export function NextRelease({ release, total }: { release: ReleaseSummary; total: number }) {
  const open = useRecordNavigate();
  const sleeveRef = useRef<HTMLDivElement>(null);
  const to = `/catalog/${release.id}`;
  return (
    <a
      href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
      className="next-release"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        event.preventDefault();
        open(to, sleeveRef.current);
      }}
    >
      <span className="label">Rilisan berikutnya · {padIndex(release.order + 1, total)}</span>
      <span className="next-release__title">{release.title}</span>
      <span className="next-release__artist">{release.artist}</span>
      <div ref={sleeveRef} className="next-release__record">
        <RecordSleeve id={release.id} title={release.title} artist={release.artist} size={500} />
      </div>
    </a>
  );
}
