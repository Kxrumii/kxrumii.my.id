import { useEffect, useRef, type RefObject } from 'react';

interface ShelfControlOptions {
  onStep: (direction: 1 | -1) => void;
  onOpen?: () => void;
  enabled?: boolean;
}

const WHEEL_THRESHOLD = 60;
const DRAG_STEP_PX = 90;
const WHEEL_COOLDOWN_MS = 140;

/**
 * Kontrol rak: scroll/trackpad, drag/swipe, dan panah keyboard menggeser satu
 * rilisan per langkah. Enter membuka rilisan yang sedang fokus.
 */
export function useShelfControls(target: RefObject<HTMLElement | null>, { onStep, onOpen, enabled = true }: ShelfControlOptions) {
  const handlers = useRef({ onStep, onOpen });
  handlers.current = { onStep, onOpen };

  useEffect(() => {
    const element = target.current;
    if (!element || !enabled) return;

    let wheelSum = 0;
    let lastWheelStep = 0;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      wheelSum += event.deltaMode === 1 ? delta * 32 : delta;
      const now = performance.now();
      if (Math.abs(wheelSum) >= WHEEL_THRESHOLD && now - lastWheelStep > WHEEL_COOLDOWN_MS) {
        handlers.current.onStep(wheelSum > 0 ? 1 : -1);
        wheelSum = 0;
        lastWheelStep = now;
      }
    };

    let dragStart: number | null = null;
    let dragged = false;
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      dragStart = event.clientX;
      dragged = false;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (dragStart === null) return;
      const dx = event.clientX - dragStart;
      if (Math.abs(dx) >= DRAG_STEP_PX) {
        handlers.current.onStep(dx < 0 ? 1 : -1);
        dragStart = event.clientX;
        dragged = true;
      }
    };
    const onPointerUp = () => {
      dragStart = null;
    };
    // Klik setelah drag jangan dianggap memilih sleeve.
    const onClickCapture = (event: MouseEvent) => {
      if (dragged) {
        event.stopPropagation();
        event.preventDefault();
        dragged = false;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (document.querySelector('dialog[open]')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
        event.preventDefault();
        handlers.current.onStep(1);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
        event.preventDefault();
        handlers.current.onStep(-1);
      } else if (event.key === 'Enter' && event.target === document.body) {
        handlers.current.onOpen?.();
      }
    };

    element.addEventListener('wheel', onWheel, { passive: false });
    element.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    element.addEventListener('click', onClickCapture, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      element.removeEventListener('click', onClickCapture, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [target, enabled]);
}
