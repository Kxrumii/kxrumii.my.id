/** Kontrak antara React dan scene Three.js. File ini sengaja nggak meng-import three. */
export interface StageRecord {
  id: string;
  title: string;
  artist: string;
}

export type StageScene =
  | { mode: 'shelf'; records: readonly StageRecord[]; focus: number }
  | {
      mode: 'detail';
      hero: StageRecord | null;
      heroEl: HTMLElement | null;
      next: StageRecord | null;
      nextEl: HTMLElement | null;
    }
  | { mode: 'hidden' };

export const HIDDEN: StageScene = { mode: 'hidden' };

export interface StageApi {
  setScene(scene: StageScene): void;
  /** Tahan kamera close-up di label piringan utama (selama loader). */
  holdIntro(ringPx: number): void;
  /** Lepas kamera dari close-up ke posisi normal. */
  playIntro(): Promise<void>;
  /** ID rilisan di bawah titik layar (mode rak), atau null. */
  pick(clientX: number, clientY: number): string | null;
  setReducedMotion(value: boolean): void;
  dispose(): void;
}

export interface StageOptions {
  canvas: HTMLCanvasElement;
  reducedMotion: boolean;
  onFirstFrame: () => void;
  onContextLost: () => void;
}
