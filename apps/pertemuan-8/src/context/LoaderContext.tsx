import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type LoaderPhase = 'loading' | 'handoff' | 'done';

interface LoaderValue {
  phase: LoaderPhase;
  /** Label status di tengah nav selama loader jalan. */
  status: string | null;
  setPhase: (phase: LoaderPhase) => void;
  setStatus: (status: string | null) => void;
}

const LoaderContext = createContext<LoaderValue | null>(null);

/** Global state loader: dibagi komponen Loader, nav, dan jajaran Archive. */
export function LoaderProvider({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<LoaderPhase>('loading');
  const [status, setStatus] = useState<string | null>('Warming up');
  const value = useMemo(() => ({ phase, status, setPhase, setStatus }), [phase, status]);
  return <LoaderContext.Provider value={value}>{children}</LoaderContext.Provider>;
}

export function useLoader(): LoaderValue {
  const value = useContext(LoaderContext);
  if (!value) throw new Error('useLoader harus dipakai di dalam <LoaderProvider>.');
  return value;
}
