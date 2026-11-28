import { Link } from 'react-router';
import type { ReleaseSummary } from '../types';
import { REGION_LABEL } from '../utils/catalog';
import { padIndex, typeLabel } from '../utils/format';
import { MetaList } from './MetaList';
import { SaveButton } from './SaveButton';

interface InfoPanelProps {
  release: ReleaseSummary;
  index: number;
  total: number;
  onPlay?: () => void;
}

/** Panel keterangan rilisan yang sedang difokuskan di rak. */
export function InfoPanel({ release, index, total, onPlay }: InfoPanelProps) {
  return (
    <section className="info-panel" aria-live="polite" aria-atomic="true">
      <p className="info-panel__count">
        <span>{padIndex(index + 1, total)}</span> / {padIndex(total, total)}
      </p>
      <h1 className="info-panel__title" key={release.id}>{release.title}</h1>
      <p className="info-panel__artist">
        {release.artist}
        {release.artistLatin && <small>{release.artistLatin}</small>}
      </p>
      <MetaList
        items={[
          { label: 'Tahun', value: release.year },
          { label: 'Format', value: typeLabel(release.type) },
          { label: 'Wilayah', value: release.region ? REGION_LABEL[release.region] : null },
          { label: 'Genre', value: release.tags.slice(0, 2).join(', ') },
          { label: 'Track pilihan', value: release.featuredTrack ? `★ ${release.featuredTrack}` : null },
        ]}
      />
      <div className="info-panel__actions">
        <Link to={`/catalog/${release.id}`} className="btn btn--solid">
          Buka rilisan <span aria-hidden="true">↗</span>
        </Link>
        {release.youtubeId && onPlay && (
          <button type="button" className="btn" onClick={onPlay}>
            <span aria-hidden="true">▶</span> Putar
          </button>
        )}
        <SaveButton release={release} />
      </div>
    </section>
  );
}
