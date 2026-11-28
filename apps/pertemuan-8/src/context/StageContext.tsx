import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import type { StageApi, StageScene } from '../scene/types';

/** pending = three belum dimuat; webgl = scene aktif; fallback = rak CSS. */
export type StageMode = 'pending' | 'webgl' | 'fallback';
export type LoaderPhase = 'loading' | 'handoff' | 'done';

interface StageValue {
  stage: StageApi | null;
  mode: StageMode;
  frameReady: boolean;
  loaderPhase: LoaderPhase;
  loaderStatus: string | null;
  /** Scene terakhir yang diminta halaman; dipakai kalau stage baru siap belakangan. */
  sceneRef: React.MutableRefObject<StageScene>;
  setStage: (stage: StageApi | null) => void;
  setMode: (mode: StageMode) => void;
  setFrameReady: (ready: boolean) => void;
  setLoaderPhase: (phase: LoaderPhase) => void;
  setLoaderStatus: (status: string | null) => void;
}

const StageContext = createContext<StageValue | null>(null);

/** Global state panggung 3D: dibagi kanvas, loader, nav, dan halaman. */
export function StageProvider({ children }: { children: ReactNode }) {
  const [stage, setStage] = useState<StageApi | null>(null);
  const [mode, setMode] = useState<StageMode>('pending');
  const [frameReady, setFrameReady] = useState(false);
  const [loaderPhase, setLoaderPhase] = useState<LoaderPhase>('loading');
  const [loaderStatus, setLoaderStatus] = useState<string | null>('Menyetem jarum');
  const sceneRef = useRef<StageScene>({ mode: 'hidden' });

  const value = useMemo<StageValue>(
    () => ({
      stage,
      mode,
      frameReady,
      loaderPhase,
      loaderStatus,
      sceneRef,
      setStage,
      setMode,
      setFrameReady,
      setLoaderPhase,
      setLoaderStatus,
    }),
    [stage, mode, frameReady, loaderPhase, loaderStatus],
  );
  return <StageContext.Provider value={value}>{children}</StageContext.Provider>;
}

export function useStage(): StageValue {
  const value = useContext(StageContext);
  if (!value) throw new Error('useStage harus dipakai di dalam <StageProvider>.');
  return value;
}
