import { useEffect, type CSSProperties } from 'react';
import { useCoverPalette } from '../hooks/useCoverPalette';
import { useNextRecord } from '../hooks/useNextRecord';
import { useTransitionNavigate } from '../hooks/useTransitionNavigate';
import { prefetchReleaseDetail } from '../services/musicbrainz';
import type { ReleaseSummary } from '../types';
import { padIndex } from '../utils/format';
import { enterIndex } from '../utils/transition';
import { RecordSleeve } from './RecordSleeve';

const RING = 2 * Math.PI * 46;

/**
 * Ujung halaman detail: album berikutnya. Terus scroll (atau ↓) di dasar halaman mengisi ring; sambil
 * terisi, piringan album berikutnya keluar dari sleeve dan berputar, dan warna album itu menyebar dari
 * ring. Penuh → halaman naik keluar dan album berikutnya "jatuh" ke turntable. Bisa juga langsung diklik.
 * Semua gerak dibaca dari `--progress` yang ditulis useNextRecord, jadi React nggak render ulang per frame.
 */
export function NextRecord({ release, total }: { release: ReleaseSummary; total: number }) {
  const to = `/catalog/${release.id}`;
  const { ring, percent } = useNextRecord(to);
  const go = useTransitionNavigate();
  const palette = useCoverPalette(release.id);

  // Begitu bagian ini kelihatan, detail album berikutnya diambil duluan.
  useEffect(() => {
    const node = ring.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      prefetchReleaseDetail(release.id);
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ring, release.id]);

  return (
    <section
      ref={ring}
      className="next-record"
      aria-label="Next record"
      data-stage="idle"
      data-enter=""
      style={{ ...enterIndex(6), '--ring': RING, '--next-bg': palette.bg, '--next-accent': palette.accent } as CSSProperties}
    >
      <span className="next-record__wash" aria-hidden="true" />
      <p className="label next-record__label">
        <span data-for="idle">Keep scrolling · next record</span>
        <span data-for="going" aria-hidden="true">Keep going…</span>
        <span data-for="drop" aria-hidden="true">Dropping the needle</span>
      </p>
      <a
        href={`${import.meta.env.BASE_URL}catalog/${release.id}`}
        className="next-record__link"
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
          event.preventDefault();
          go(to, { direction: 'next' });
        }}
      >
        <span className="next-record__ring" aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" className="next-record__track" />
            <circle cx="50" cy="50" r="46" className="next-record__fill" />
          </svg>
          <span className="next-record__sleeve">
            <RecordSleeve id={release.id} title={release.title} artist={release.artist} size={250} hoverOut />
          </span>
        </span>
        <span className="next-record__meta">
          <span className="mono">
            No. {padIndex(release.order + 1, total)} / {total}
            <span ref={percent} className="next-record__percent" aria-hidden="true" />
          </span>
          <span className="next-record__title">{release.title}</span>
          <span className="next-record__artist">{release.artist}</span>
        </span>
      </a>
    </section>
  );
}
