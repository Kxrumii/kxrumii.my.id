import { useCallback } from 'react';
import { fetchReleaseDetail, peekReleaseDetail } from '../services/musicbrainz';
import type { ReleaseDetail } from '../types';
import { useResource, type Resource } from './useResource';

/** Detail satu rilisan (server state) berdasarkan MBID di URL. */
export function useRelease(id: string | undefined): Resource<ReleaseDetail> {
  const load = useCallback(() => fetchReleaseDetail(id ?? ''), [id]);
  const peek = useCallback(() => (id ? peekReleaseDetail(id) : undefined), [id]);
  return useResource(id ? `release:${id}` : null, load, peek);
}
