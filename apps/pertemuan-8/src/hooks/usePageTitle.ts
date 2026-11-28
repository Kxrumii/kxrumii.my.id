import { useEffect } from 'react';

const SUFFIX = 'Arsip Musik — Pertemuan 8';

export function usePageTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · ${SUFFIX}` : SUFFIX;
  }, [title]);
}
