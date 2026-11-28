import { Link } from 'react-router';
import type { ReleaseSummary } from '../types';
import { REGION_LABEL } from '../utils/catalog';
import { typeLabel } from '../utils/format';
import { MetaList } from './MetaList';
import { SaveButton } from './SaveButton';

interface InfoPanelProps {
  release: ReleaseSummary;
  onPlay?: () => void;
}

/** Kartu kecil di kiri atas: judul rilisan fokus dan kreditnya. */
export function InfoPanel({ release, onPlay }: InfoPanelProps) {
  return (
    <section className="info-card" aria-live="polite" aria-atomic="true">
      <h1 className="info-card__title" key={release.id}>{release.title}</h1>
      <MetaList
        className="meta-list--card"
        items={[
          { label: 'Artis', value: release.artistLatin ? `${release.artist} (${release.artistLatin})` : release.artist },
          { label: 'Tahun', value: release.year },
          { label: 'Wilayah', value: release.region ? REGION_LABEL[release.region] : null },
          { label: 'Format', value: typeLabel(release.type) },
          { label: 'Track pilihan', value: release.featuredTrack },
        ]}
      />
      <div className="info-card__actions">
        <Link to={`/catalog/${release.id}`} className="text-link">Buka rilisan</Link>
        {release.youtubeId && onPlay && (
          <button type="button" className="text-link" onClick={onPlay}>Putar</button>
        )}
        <SaveButton release={release} />
      </div>
    </section>
  );
}
