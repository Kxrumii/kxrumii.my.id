import { useCollection } from '../context/CollectionContext';
import type { ReleaseSummary } from '../types';

export function SaveButton({ release, compact = false }: { release: ReleaseSummary; compact?: boolean }) {
  const { isSaved, toggle } = useCollection();
  const saved = isSaved(release.id);
  return (
    <button
      type="button"
      className={`btn ${saved ? 'btn--on' : ''} ${compact ? 'btn--compact' : ''}`}
      aria-pressed={saved}
      onClick={() => toggle(release)}
    >
      <span aria-hidden="true">{saved ? '●' : '+'}</span>
      {saved ? 'Tersimpan' : 'Simpan'}
    </button>
  );
}
