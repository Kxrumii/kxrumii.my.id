import type { CSSProperties } from 'react';
import type { ReleaseSummary } from '../types';
import { LANGUAGE_LABEL } from '../utils/catalog';
import { padIndex, typeLabel } from '../utils/format';

interface RecordNotesProps {
  release: ReleaseSummary;
  index: number;
  total: number;
  /** Teks cuma muncul saat sorotan hover penuh. */
  visible: boolean;
}

/**
 * Catatan kecil yang muncul di sekeliling piringan fokus saat di-hover: nomor dan tahun di kiri atas,
 * format dan wilayah di kiri bawah, genre dan lagu pilihan di kanan piringan, ajakan buka di bawah.
 * Posisinya relatif ke titik fokus jajaran (CSS), muncul bergantian lewat `--i`.
 */
export function RecordNotes({ release, index, total, visible }: RecordNotesProps) {
  const note = (i: number) => ({ '--i': i }) as CSSProperties;
  return (
    <div className={`notes${visible ? ' is-visible' : ''}`} aria-hidden={!visible}>
      <p className="notes__item notes__item--number" style={note(0)}>
        <span className="mono">No. {padIndex(index + 1, total)} / {total}</span>
        <span className="notes__year">{release.year ?? '—'}</span>
      </p>
      <p className="notes__item notes__item--format mono" style={note(1)}>
        {typeLabel(release.type)}
        {release.language && <> · {LANGUAGE_LABEL[release.language]}</>}
        {release.artistLatin && <><br />{release.artistLatin}</>}
      </p>
      <div className="notes__item notes__item--side" style={note(2)}>
        {release.tags.length > 0 && <p className="notes__tags">{release.tags.join(' / ')}</p>}
        {release.featuredTrack && (
          <p className="notes__featured">
            <span className="mono">Featured</span> {release.featuredTrack}
          </p>
        )}
      </div>
      <p className="notes__item notes__item--open mono" style={note(3)}>
        Open record <span aria-hidden="true">→</span>
      </p>
    </div>
  );
}
