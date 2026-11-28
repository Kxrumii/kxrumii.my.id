import type { CSSProperties } from 'react';
import { useNextRecord } from '../hooks/useNextRecord';
import { useRecordNavigate } from '../hooks/useRecordNavigate';
import type { ReleaseSummary } from '../types';
import { padIndex } from '../utils/format';
import { RecordSleeve } from './RecordSleeve';

const RING = 2 * Math.PI * 46;

/**
 * Ujung halaman detail: album berikutnya. Terus scroll (atau ↓) di dasar halaman mengisi ring; penuh →
 * pindah ke album berikutnya. Bisa juga langsung diklik.
 */
export function NextRecord({ release, total }: { release: ReleaseSummary; total: number }) {
  const to = `/catalog/${release.id}`;
  const { ring, source } = useNextRecord(to);
  const open = useRecordNavigate();
  return (
    <section ref={ring} className="next-record" aria-label="Next record" style={{ '--ring': RING } as CSSProperties}>
      <p className="label">Keep scrolling · next record</p>
      <a
        href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
        className="next-record__link"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          open(to, source.current);
        }}
      >
        <span className="next-record__ring" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" className="next-record__track" />
            <circle cx="50" cy="50" r="46" className="next-record__fill" />
          </svg>
          <span ref={source} className="next-record__sleeve">
            <RecordSleeve id={release.id} title={release.title} artist={release.artist} size={250} hoverOut />
          </span>
        </span>
        <span className="next-record__meta">
          <span className="mono">No. {padIndex(release.order + 1, total)} / {total}</span>
          <span className="next-record__title">{release.title}</span>
          <span className="next-record__artist">{release.artist}</span>
        </span>
      </a>
    </section>
  );
}
