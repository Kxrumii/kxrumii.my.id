import { useCallback } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { prefersReducedMotion } from './useReducedMotion';

export const HERO_TRANSITION = 'record-hero';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => unknown;
};

/**
 * Navigasi ke detail rilisan dengan View Transitions API: sleeve yang diklik
 * "terbang" ke posisi hero di halaman detail. Browser tanpa dukungan (atau
 * reduced motion) cukup navigasi biasa.
 */
export function useRecordNavigate() {
  const navigate = useNavigate();
  return useCallback(
    (to: string, source?: Element | null) => {
      const doc = document as ViewTransitionDocument;
      if (!doc.startViewTransition || prefersReducedMotion()) {
        navigate(to);
        return;
      }
      // Nama transisi harus unik: lepas dari hero lama, pasang di sleeve sumber.
      document.querySelectorAll<HTMLElement>('[data-record-hero]').forEach((element) => {
        if (element !== source) element.style.viewTransitionName = 'none';
      });
      const record = source?.querySelector<HTMLElement>('.record') ?? (source as HTMLElement | null);
      if (record) record.style.viewTransitionName = HERO_TRANSITION;
      doc.startViewTransition(() => flushSync(() => navigate(to)));
    },
    [navigate],
  );
}
