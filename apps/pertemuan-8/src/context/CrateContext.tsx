import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useResource, type Resource } from '../hooks/useResource';
import { fetchCrate, peekCrate } from '../services/musicbrainz';
import type { ReleaseSummary } from '../types';

interface CrateValue extends Resource<ReleaseSummary[]> {
  releases: ReleaseSummary[];
  byId: Map<string, ReleaseSummary>;
}

const CrateContext = createContext<CrateValue | null>(null);

const load = () => fetchCrate();
const peek = () => peekCrate();

/** Server state crate dimuat sekali di root, lalu dipakai rak, Index, detail, dan loader. */
export function CrateProvider({ children }: { children: ReactNode }) {
  const { status, data, error, retry } = useResource('crate', load, peek);
  const value = useMemo<CrateValue>(() => {
    const releases = data ?? [];
    return { status, data, error, retry, releases, byId: new Map(releases.map((release) => [release.id, release])) };
  }, [status, data, error, retry]);
  return <CrateContext.Provider value={value}>{children}</CrateContext.Provider>;
}

export function useCrate(): CrateValue {
  const value = useContext(CrateContext);
  if (!value) throw new Error('useCrate harus dipakai di dalam <CrateProvider>.');
  return value;
}
