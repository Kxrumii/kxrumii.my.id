import { useEffect, useRef } from 'react';
import { useStage } from '../context/StageContext';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { supportsWebGL2 } from '../hooks/useWebGLSupport';

/**
 * Kanvas tetap di belakang semua rute. Three.js di-import dinamis; kalau
 * WebGL2 nggak ada, import gagal, atau context hilang, app pindah ke rak CSS.
 */
export function StageCanvas() {
  const ref = useRef<HTMLCanvasElement>(null);
  const { setStage, setMode, setFrameReady, sceneRef, mode } = useStage();
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !supportsWebGL2()) {
      setMode('fallback');
      return;
    }
    let alive = true;
    let api: { dispose(): void } | null = null;
    import('../scene/stage')
      .then(({ createStage }) => {
        if (!alive) return;
        const stage = createStage({
          canvas,
          reducedMotion: reducedRef.current,
          onFirstFrame: () => setFrameReady(true),
          onContextLost: () => {
            setStage(null);
            setMode('fallback');
          },
        });
        api = stage;
        stage.setScene(sceneRef.current);
        setStage(stage);
        setMode('webgl');
      })
      .catch(() => alive && setMode('fallback'));
    return () => {
      alive = false;
      api?.dispose();
      setStage(null);
    };
  }, [setMode, setStage, setFrameReady, sceneRef]);

  const { stage } = useStage();
  useEffect(() => stage?.setReducedMotion(reduced), [stage, reduced]);

  if (mode === 'fallback') return null;
  return <canvas ref={ref} className="stage-canvas" aria-hidden="true" />;
}
