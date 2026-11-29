export function formatDuration(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms) || ms <= 0) return '—';
  const totalSeconds = Math.round(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${ss}` : `${minutes}:${ss}`;
}

export function padIndex(index: number, total: number): string {
  const width = Math.max(2, String(total).length);
  return String(index).padStart(width, '0');
}

const TYPE_LABEL = { album: 'Album', ep: 'EP', single: 'Single', other: 'Release' } as const;

export function typeLabel(type: keyof typeof TYPE_LABEL): string {
  return TYPE_LABEL[type];
}
