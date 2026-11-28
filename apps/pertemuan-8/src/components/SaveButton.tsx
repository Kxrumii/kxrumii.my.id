import { useCollection } from '../context/CollectionContext';
import type { ReleaseSummary } from '../types';

export function SaveButton({ release, large = false }: { release: ReleaseSummary; large?: boolean }) {
  const { isSaved, toggle } = useCollection();
  const saved = isSaved(release.id);
  return (
    <button
      type="button"
      className={large ? 'cta' : `text-link${saved ? ' is-on' : ''}`}
      aria-pressed={saved}
      onClick={() => toggle(release)}
    >
      {saved ? (large ? 'Tersimpan' : '● Tersimpan') : large ? 'Simpan' : 'Simpan'}
    </button>
  );
}
