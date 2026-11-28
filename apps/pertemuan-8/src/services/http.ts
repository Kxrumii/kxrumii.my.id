/**
 * Klien HTTP kecil buat MusicBrainz:
 * - request diantrekan minimal 1,1 detik (batas resmi ±1 request/detik per IP);
 * - 503/429 ("server sibuk") dicoba ulang dengan jeda makin panjang;
 * - hasil disimpan di memori + sessionStorage, dan request yang sama digabung.
 */
export type ApiErrorKind = 'busy' | 'not-found' | 'network' | 'timeout' | 'http' | 'parse';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;

  constructor(kind: ApiErrorKind, message: string, status: number | null = null) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    switch (error.kind) {
      case 'busy':
        return 'MusicBrainz is busy right now. Wait a moment and try again.';
      case 'not-found':
        return 'This release could not be found on MusicBrainz.';
      case 'network':
        return 'Could not reach MusicBrainz. Check your connection and try again.';
      case 'timeout':
        return 'MusicBrainz took too long to answer. Please try again.';
      default:
        return `Could not load the data (${error.status ?? error.kind}).`;
    }
  }
  return 'Something unexpected went wrong.';
}

const MIN_GAP_MS = 1100;
const TIMEOUT_MS = 15000;
const RETRIES = 2;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const STORAGE_PREFIX = 'p8:mb:';

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

let gate: Promise<void> = Promise.resolve();
let lastStart = 0;

function takeSlot(): Promise<void> {
  const slot = gate.then(async () => {
    const wait = lastStart + MIN_GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();
  });
  gate = slot.catch(() => undefined);
  return slot;
}

const memory = new Map<string, unknown>();
const inflight = new Map<string, Promise<unknown>>();

function readStored(url: string): unknown {
  try {
    const raw = sessionStorage.getItem(STORAGE_PREFIX + url);
    if (!raw) return undefined;
    const { at, data } = JSON.parse(raw) as { at: number; data: unknown };
    return Date.now() - at < CACHE_TTL_MS ? data : undefined;
  } catch {
    return undefined;
  }
}

function store(url: string, data: unknown): void {
  memory.set(url, data);
  try {
    sessionStorage.setItem(STORAGE_PREFIX + url, JSON.stringify({ at: Date.now(), data }));
  } catch {
    // Storage penuh atau diblokir: cache memori sudah cukup.
  }
}

/** Ambil hasil yang sudah tersimpan tanpa request (buat state awal yang sinkron). */
export function peekJson<T>(url: string): T | undefined {
  if (memory.has(url)) return memory.get(url) as T;
  const stored = readStored(url);
  if (stored !== undefined) memory.set(url, stored);
  return stored as T | undefined;
}

async function fetchOnce(url: string): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(url, { headers: { Accept: 'application/json' }, signal: controller.signal });
  } catch (error) {
    throw controller.signal.aborted
      ? new ApiError('timeout', 'Request timed out')
      : new ApiError('network', error instanceof Error ? error.message : 'Network error');
  } finally {
    clearTimeout(timer);
  }
}

async function request<T>(url: string): Promise<T> {
  let lastError: ApiError = new ApiError('http', 'Unknown error');
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    if (attempt > 0) await sleep(1500 * 2 ** (attempt - 1));
    await takeSlot();
    let response: Response;
    try {
      response = await fetchOnce(url);
    } catch (error) {
      lastError = error as ApiError;
      continue;
    }
    if (response.ok) {
      try {
        return (await response.json()) as T;
      } catch {
        throw new ApiError('parse', 'Invalid JSON', response.status);
      }
    }
    if (response.status === 503 || response.status === 429) {
      lastError = new ApiError('busy', 'Service busy', response.status);
      continue;
    }
    if (response.status === 404 || response.status === 400) {
      throw new ApiError('not-found', 'Not found', response.status);
    }
    throw new ApiError('http', `HTTP ${response.status}`, response.status);
  }
  throw lastError;
}

/** GET JSON dengan cache. Komponen yang sudah unmount cukup mengabaikan hasilnya. */
export function getJson<T>(url: string): Promise<T> {
  const cached = peekJson<T>(url);
  if (cached !== undefined) return Promise.resolve(cached);
  const pending = inflight.get(url);
  if (pending) return pending as Promise<T>;
  const task = request<T>(url)
    .then((data) => {
      store(url, data);
      return data;
    })
    .finally(() => inflight.delete(url));
  inflight.set(url, task);
  return task;
}
