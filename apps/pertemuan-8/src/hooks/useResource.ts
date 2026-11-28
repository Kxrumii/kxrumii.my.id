import { useCallback, useEffect, useRef, useState } from 'react';

export type ResourceStatus = 'loading' | 'success' | 'error';

export interface Resource<T> {
  status: ResourceStatus;
  data: T | undefined;
  error: unknown;
  retry: () => void;
}

interface Snapshot<T> {
  key: string | null;
  attempt: number;
  status: ResourceStatus;
  data: T | undefined;
  error: unknown;
}

function initial<T>(key: string | null, attempt: number, peek?: () => T | undefined): Snapshot<T> {
  const cached = key === null ? undefined : peek?.();
  return cached === undefined
    ? { key, attempt, status: 'loading', data: undefined, error: null }
    : { key, attempt, status: 'success', data: cached, error: null };
}

/**
 * Server state generik: loading → success/error, plus retry.
 * `key` menentukan kapan data dianggap beda; `peek` dipakai kalau data sudah
 * ada di cache, jadi nggak ada kedip loading pas balik ke halaman yang sama.
 */
export function useResource<T>(key: string | null, load: () => Promise<T>, peek?: () => T | undefined): Resource<T> {
  const [snapshot, setSnapshot] = useState<Snapshot<T>>(() => initial(key, 0, peek));
  const loadRef = useRef(load);
  loadRef.current = load;

  // Key berubah: reset state saat render (pola "adjust state on prop change").
  let current = snapshot;
  if (snapshot.key !== key) {
    current = initial(key, 0, peek);
    setSnapshot(current);
  }

  const { status, attempt } = current;
  useEffect(() => {
    if (key === null || status !== 'loading') return;
    let alive = true;
    loadRef.current().then(
      (data) => alive && setSnapshot({ key, attempt, status: 'success', data, error: null }),
      (error: unknown) => alive && setSnapshot({ key, attempt, status: 'error', data: undefined, error }),
    );
    return () => {
      alive = false;
    };
  }, [key, attempt, status]);

  const retry = useCallback(() => {
    setSnapshot((prev) => ({ ...prev, attempt: prev.attempt + 1, status: 'loading', error: null }));
  }, []);

  return { status: current.status, data: current.data, error: current.error, retry };
}
