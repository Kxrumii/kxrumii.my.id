import { useEffect, useRef, useState } from 'react';
import { InfoPanel } from '../components/InfoPanel';
import { RecordNotes } from '../components/RecordNotes';
import { RecordRow } from '../components/RecordRow';
import { StatusView } from '../components/StatusView';
import { TransitionLink } from '../components/TransitionLink';
import { useCrate } from '../context/CrateContext';
import { useLoader } from '../context/LoaderContext';
import { useArchiveFocus } from '../hooks/useArchiveFocus';
import { usePageTitle } from '../hooks/usePageTitle';
import { rememberRecord } from '../hooks/lastRecord';
import { useTransitionNavigate } from '../hooks/useTransitionNavigate';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useImagesReady } from '../hooks/useImagesReady';
import { useRowMotion } from '../hooks/useRowMotion';
import { errorMessage } from '../services/http';
import { prefetchReleaseDetail } from '../services/musicbrainz';
import { loadCover } from '../services/coverArt';
import { padIndex } from '../utils/format';
import { enterIndex } from '../utils/transition';

/** Berapa sleeve di tiap sisi fokus yang cover-nya disiapkan duluan (lebih jauh dari yang dirender). */
const PRELOAD_RADIUS = 6;

/** Halaman utama: jajaran sleeve yang digeser kontinu, judul album fokus di kiri atas. */
export function ArchivePage() {
  const { status, error, retry, releases } = useCrate();
  const { index: urlIndex, setIndex } = useArchiveFocus(releases);
  const { phase } = useLoader();
  const reduced = useReducedMotion();
  const go = useTransitionNavigate();
  // Local state: sleeve fokus (dari engine) dan apakah sorotan hover sedang penuh.
  const [active, setActive] = useState(urlIndex);
  const [hovering, setHovering] = useState(false);
  // Teks notes cuma kelihatan saat hover (jajaran diam), jadi isinya diperbarui saat gerakan berhenti saja.
  const [notesIndex, setNotesIndex] = useState(urlIndex);
  const settled = useRef(urlIndex);
  // Datang dari detail (mode leave): jajaran memutar ulang intro meluncur masuk, setelah cover di sekitar
  // fokus siap (kalau nggak, sleeve meluncur dengan cover kosong).
  const [arrived] = useState(() => document.documentElement.dataset.arrive === 'archive');
  const shell = useRef<HTMLDivElement>(null);
  const coversReady = useImagesReady(
    shell,
    '.row__item.is-focus img, .row__item.is-focus + .row__item img, .row__item:has(+ .row__item.is-focus) img',
    arrived,
  );
  const holding = arrived && !coversReady;

  const motion = useRowMotion({
    count: releases.length,
    initialIndex: urlIndex,
    reducedMotion: reduced,
    paused: phase !== 'done' || holding,
    intro: phase === 'loading' || holding,
    onActiveChange: (index) => {
      setActive(index);
      // Langsung dicatat (bukan nunggu settle), biar link Archive/Catalog selalu ke album yang terlihat.
      rememberRecord(releases[index]?.id ?? null);
    },
    onSettle: (index) => {
      settled.current = index;
      rememberRecord(releases[index]?.id ?? null);
      setNotesIndex(index);
      setIndex(index);
    },
    onHoverChange: (on) => {
      setHovering(on);
      // Sorotan hover = kemungkinan besar dibuka: detailnya diambil duluan biar halaman detail langsung siap.
      if (on) prefetchReleaseDetail(releases[settled.current]?.id);
    },
  });

  // URL berubah dari luar (Back/Forward): jajaran ikut bergeser.
  useEffect(() => {
    if (urlIndex === settled.current) return;
    settled.current = urlIndex;
    motion.goTo(urlIndex);
  }, [urlIndex, motion]);

  // Cover di sekitar fokus di-decode duluan, biar nggak di-decode di tengah gerakan.
  useEffect(() => {
    for (let i = Math.max(0, active - PRELOAD_RADIUS); i <= Math.min(releases.length - 1, active + PRELOAD_RADIUS); i += 1) {
      void loadCover(releases[i].id, 500);
      void loadCover(releases[i].id, 250);
    }
  }, [active, releases]);

  const shown = releases[Math.min(active, releases.length - 1)];
  usePageTitle(shown ? `${shown.title} — ${shown.artist}` : null);

  if (status === 'error') {
    return (
      <div className="archive archive--status">
        <StatusView
          kind="error"
          title="The archive could not be opened."
          message={errorMessage(error)}
          action={<button type="button" className="cta cta--small" onClick={retry}>Try again</button>}
        />
      </div>
    );
  }

  if (status === 'loading' || !shown) {
    return (
      <div className="archive archive--status">
        <StatusView kind="loading" title="Pulling records…" message="Fetching releases from MusicBrainz." />
      </div>
    );
  }

  return (
    <div ref={shell} className={`archive${hovering ? ' is-hover' : ''}`} data-preparing={holding || undefined}>
      <div ref={motion.stageRef} className="archive__stage">
        <RecordRow
          releases={releases}
          active={active}
          motion={motion}
          onOpen={(index, source) => go(`/catalog/${releases[index].id}`, { source })}
        />
        <div ref={motion.veilRef} className="archive__veil" aria-hidden="true" />
        {releases[notesIndex] && (
          <RecordNotes release={releases[notesIndex]} index={notesIndex} total={releases.length} visible={hovering && notesIndex === active} />
        )}
      </div>

      <InfoPanel release={shown} />

      <div className="archive__controls" data-enter="" style={enterIndex(2)}>
        <span className="archive__hint mono">Scroll · Drag · ← →</span>
        <span className="archive__index mono" aria-label={`Record ${active + 1} of ${releases.length}`}>
          {padIndex(active + 1, releases.length)} / {releases.length}
        </span>
        <button type="button" className="text-link" disabled={active === 0} onClick={() => motion.step(-1)}>
          ← Prev
        </button>
        <button type="button" className="text-link" disabled={active === releases.length - 1} onClick={() => motion.step(1)}>
          Next →
        </button>
        <TransitionLink to="/catalog" className="text-link">View all</TransitionLink>
      </div>
    </div>
  );
}
