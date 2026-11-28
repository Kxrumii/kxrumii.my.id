import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';
import type { NoteInput, ReleaseSummary, SavedRelease } from '../types';

const STORAGE_KEY = 'p8:collection:v1';

type Items = Record<string, SavedRelease>;

type Action =
  | { type: 'toggle'; release: ReleaseSummary }
  | { type: 'remove'; id: string }
  | { type: 'note'; release: ReleaseSummary; note: NoteInput }
  | { type: 'clear-note'; id: string };

const now = () => new Date().toISOString();

function toSaved(release: ReleaseSummary): SavedRelease {
  return { id: release.id, title: release.title, artist: release.artist, year: release.year, savedAt: now(), note: null };
}

function reducer(items: Items, action: Action): Items {
  switch (action.type) {
    case 'toggle': {
      if (items[action.release.id]) {
        const { [action.release.id]: _removed, ...rest } = items;
        return rest;
      }
      return { ...items, [action.release.id]: toSaved(action.release) };
    }
    case 'remove': {
      const { [action.id]: _removed, ...rest } = items;
      return rest;
    }
    case 'note': {
      // Nulis catatan otomatis menyimpan rilisannya ke koleksi.
      const base = items[action.release.id] ?? toSaved(action.release);
      return { ...items, [action.release.id]: { ...base, note: { ...action.note, text: action.note.text.trim(), updatedAt: now() } } };
    }
    case 'clear-note': {
      const item = items[action.id];
      return item ? { ...items, [action.id]: { ...item, note: null } } : items;
    }
  }
}

function readStorage(): Items {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Items = {};
    for (const [id, value] of Object.entries(parsed as Record<string, Partial<SavedRelease>>)) {
      if (value && typeof value.title === 'string' && typeof value.artist === 'string') {
        out[id] = {
          id,
          title: value.title,
          artist: value.artist,
          year: typeof value.year === 'number' ? value.year : null,
          savedAt: typeof value.savedAt === 'string' ? value.savedAt : now(),
          note: value.note && typeof value.note.text === 'string' && typeof value.note.rating === 'number' ? value.note : null,
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

interface CollectionValue {
  /** Urut dari yang terakhir disimpan. */
  saved: SavedRelease[];
  count: number;
  isSaved: (id: string) => boolean;
  get: (id: string) => SavedRelease | undefined;
  toggle: (release: ReleaseSummary) => void;
  remove: (id: string) => void;
  saveNote: (release: ReleaseSummary, note: NoteInput) => void;
  clearNote: (id: string) => void;
}

const CollectionContext = createContext<CollectionValue | null>(null);

/** Global state: koleksi rilisan + catatan, dibagi header, detail, dan halaman Koleksi. */
export function CollectionProvider({ children }: { children: ReactNode }) {
  const [items, dispatch] = useReducer(reducer, undefined, readStorage);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Mode privat / storage penuh: koleksi tetap jalan selama tab terbuka.
    }
  }, [items]);

  const toggle = useCallback((release: ReleaseSummary) => dispatch({ type: 'toggle', release }), []);
  const remove = useCallback((id: string) => dispatch({ type: 'remove', id }), []);
  const saveNote = useCallback((release: ReleaseSummary, note: NoteInput) => dispatch({ type: 'note', release, note }), []);
  const clearNote = useCallback((id: string) => dispatch({ type: 'clear-note', id }), []);

  const value = useMemo<CollectionValue>(() => {
    const saved = Object.values(items).sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    return {
      saved,
      count: saved.length,
      isSaved: (id) => id in items,
      get: (id) => items[id],
      toggle,
      remove,
      saveNote,
      clearNote,
    };
  }, [items, toggle, remove, saveNote, clearNote]);

  return <CollectionContext.Provider value={value}>{children}</CollectionContext.Provider>;
}

export function useCollection(): CollectionValue {
  const value = useContext(CollectionContext);
  if (!value) throw new Error('useCollection harus dipakai di dalam <CollectionProvider>.');
  return value;
}
