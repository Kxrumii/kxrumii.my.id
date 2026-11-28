import { useEffect, useRef } from 'react';
import { useStage } from '../context/StageContext';
import type { StageScene } from '../scene/types';

/**
 * Halaman menyatakan apa yang tampil di panggung 3D. `build` dipanggil di
 * dalam effect (setelah DOM ter-commit), jadi ref elemen sudah terisi.
 * `key` menentukan kapan scene dianggap berubah. Scene terakhir disimpan di
 * context, jadi kalau three baru siap belakangan, scene ini tetap dipakai.
 */
export function useStageScene(build: () => StageScene | null, key: string): void {
  const { stage, sceneRef } = useStage();
  const buildRef = useRef(build);
  buildRef.current = build;

  useEffect(() => {
    const scene = buildRef.current();
    if (!scene) return;
    sceneRef.current = scene;
    stage?.setScene(scene);
  }, [stage, key, sceneRef]);
}
