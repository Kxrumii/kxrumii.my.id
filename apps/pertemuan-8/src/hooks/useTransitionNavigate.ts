import { useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { crate } from '../data/crate';
import { directionBetween, heroIdFor, involvesDetail, pageKind, resolveTarget, type Direction } from '../utils/transition';
import { lastRecord } from './lastRecord';
import { prefersReducedMotion } from './useReducedMotion';

/** Nama view transition untuk sleeve dan judul album yang berpindah antarhalaman. */
const HERO = 'record-hero';
const TITLE = 'record-title';

type ViewTransition = { finished: Promise<void>; skipTransition: () => void };
type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void | Promise<void>) => ViewTransition;
};

/** Batas tunggu commit rute baru; lewat dari ini transisi jalan dengan apa yang sudah ada. */
const COMMIT_TIMEOUT_MS = 600;
/** Mode leave: lama halaman lama memudar (harus sama dengan `page-leave` di CSS)… */
const LEAVE_MS = 240;
/** …dan lama scroll tetap dikunci setelah halaman baru tiba (animasi masuk). */
const ARRIVE_LOCK_MS = 650;

/** Urutan album di crate = urutan default Catalog, buat menghitung halaman pagination. */
const orderOf = (id: string) => crate.findIndex((entry) => entry.id === id);

export interface GoOptions {
  /** Default: dihitung dari kedalaman halaman asal dan tujuan. */
  direction?: Direction;
  /** Elemen yang diklik/dipakai sebagai sumber hero (mis. sleeve). Default: dicari lewat `data-hero-id`. */
  source?: Element | null;
  replace?: boolean;
}

let running: ViewTransition | null = null;
let leaving = false;

/** Setelah transisi selesai, input scroll tetap ditahan sampai sepi sekian lama (ekor momentum trackpad)… */
const SCROLL_QUIET_MS = 180;
/** …tapi nggak lebih lama dari ini. */
const SCROLL_TAIL_MAX_MS = 900;
const SCROLL_KEYS = new Set(['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ']);

/**
 * Kunci scroll selama transisi. Titik mendarat sleeve dan judul dipotret di awal transisi; kalau halaman
 * baru ikut ter-scroll (wheel/momentum yang masih jalan, mis. waktu pindah ke album berikutnya), keduanya
 * mendarat di posisi lama lalu meloncat. Input ditangkap di fase capture dan nggak diteruskan, jadi jajaran
 * Archive juga nggak ikut bergeser. Mengembalikan fungsi pelepas.
 */
function lockScroll(): () => void {
  let unlocking = false;
  let released = false;
  let quiet = 0;
  let tail = 0;
  const release = () => {
    if (released) return;
    released = true;
    window.clearTimeout(quiet);
    window.clearTimeout(tail);
    window.removeEventListener('wheel', block, true);
    window.removeEventListener('touchmove', block, true);
    window.removeEventListener('keydown', onKey, true);
  };
  function block(event: Event) {
    event.preventDefault();
    event.stopPropagation();
    if (unlocking) {
      window.clearTimeout(quiet);
      quiet = window.setTimeout(release, SCROLL_QUIET_MS);
    }
  }
  function onKey(event: KeyboardEvent) {
    const target = event.target as HTMLElement | null;
    if (SCROLL_KEYS.has(event.key) && !target?.closest('input, textarea, select, [contenteditable="true"]')) block(event);
  }
  window.addEventListener('wheel', block, { capture: true, passive: false });
  window.addEventListener('touchmove', block, { capture: true, passive: false });
  window.addEventListener('keydown', onKey, true);
  return () => {
    unlocking = true;
    quiet = window.setTimeout(release, SCROLL_QUIET_MS);
    tail = window.setTimeout(release, SCROLL_TAIL_MAX_MS);
  };
}

/** Elemen ada di layar (paling nggak sebagian), jadi pantas jadi titik awal atau akhir penerbangan. */
function onScreen(element: Element): boolean {
  const rect = element.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
}

/** Elemen pertama dengan id itu yang nggak tersembunyi, di layar atau nggak. */
function findAny(attribute: 'data-hero-id' | 'data-title-id', id: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[${attribute}="${CSS.escape(id)}"]`);
  for (const element of candidates) if (!element.closest('[aria-hidden="true"]')) return element;
  return null;
}

function find(attribute: 'data-hero-id' | 'data-title-id', id: string): HTMLElement | null {
  const candidates = document.querySelectorAll<HTMLElement>(`[${attribute}="${CSS.escape(id)}"]`);
  for (const element of candidates) if (!element.closest('[aria-hidden="true"]') && onScreen(element)) return element;
  return null;
}

function name(element: HTMLElement | null, value: string): void {
  if (!element) return;
  element.style.viewTransitionName = value;
  element.dataset.vtNamed = '';
}

/**
 * Tunggu sampai rute baru ter-commit. React Router menjalankan navigasi di dalam `startTransition`, jadi
 * `flushSync` nggak cukup: DOM baru baru ada beberapa task kemudian. `.route` di RootLayout di-key per
 * pathname, jadi elemennya berganti tepat saat halaman baru ter-commit (layout effect sudah jalan).
 */
function routeCommitted(previous: Element | null): Promise<void> {
  return new Promise((resolve) => {
    const main = document.querySelector('.app-main');
    let timer = 0;
    const observer = new MutationObserver(() => {
      if (document.querySelector('.route') !== previous) done();
    });
    function done() {
      observer.disconnect();
      window.clearTimeout(timer);
      resolve();
    }
    if (!main || document.querySelector('.route') !== previous) {
      done();
      return;
    }
    observer.observe(main, { childList: true });
    timer = window.setTimeout(done, COMMIT_TIMEOUT_MS);
  });
}

function clearNames(): void {
  document.querySelectorAll<HTMLElement>('[data-vt-named]').forEach((element) => {
    element.style.viewTransitionName = '';
    delete element.dataset.vtNamed;
  });
}

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * Mode "leave" (semua perpindahan yang melibatkan detail): halaman lama memudar cepat sesuai arah
 * (`<html data-leave>`), lalu halaman baru masuk lewat animasinya sendiri (detail: turntable naik, sleeve
 * meluncur, piringan jatuh ke platter; Archive: jajaran meluncur masuk). Tanpa View Transition dan tanpa
 * elemen yang terbang, jadi ringan: cuma opacity/transform.
 */
async function leave(go: () => void, direction: Direction, toKind: string): Promise<void> {
  leaving = true;
  const root = document.documentElement;
  const unlockScroll = lockScroll();
  root.dataset.leave = direction;
  // Dibaca halaman tujuan saat mount (mis. Archive memutar intro jajaran).
  root.dataset.arrive = toKind;
  try {
    await wait(LEAVE_MS);
    const previousRoute = document.querySelector('.route');
    go();
    await routeCommitted(previousRoute);
    window.scrollTo(0, 0);
  } finally {
    // Dilepas di task yang sama dengan commit: halaman lama sudah hilang, yang baru mulai dari animasi masuknya.
    delete root.dataset.leave;
    delete root.dataset.arrive;
    leaving = false;
    window.setTimeout(unlockScroll, ARRIVE_LOCK_MS);
  }
}

/** Mode "morph" (Archive ↔ Catalog, 404): View Transition dengan cover dan judul yang terbang. */
function morph(doc: ViewTransitionDocument, go: () => void, to: string, id: string | null, explicit: HTMLElement | null, direction: Direction): void {
  running?.skipTransition();
  clearNames();
  if (id) {
    name(explicit && onScreen(explicit) ? explicit : find('data-hero-id', id), HERO);
    name(find('data-title-id', id), TITLE);
  }
  const root = document.documentElement;
  root.dataset.vt = direction;
  root.dataset.vtTo = pageKind(to);

  const previousRoute = document.querySelector('.route');
  const unlockScroll = lockScroll();
  const transition = doc.startViewTransition!(async () => {
    clearNames();
    go();
    await routeCommitted(previousRoute);
    window.scrollTo(0, 0);
    // Sisi baru: DOM tujuan sudah ter-commit (termasuk pose jajaran Archive, ditulis di layout effect).
    if (!id) return;
    // Baris tujuan di Catalog yang ada di bawah layar digulir ke tengah dulu, biar cover selalu punya
    // tempat mendarat.
    const row = findAny('data-hero-id', id);
    if (row && !onScreen(row)) row.scrollIntoView({ block: 'center' });
    const hero = find('data-hero-id', id);
    const title = find('data-title-id', id);
    name(hero, HERO);
    name(title, TITLE);
    // Blok yang membungkus elemen tujuan nggak ikut animasi masuk, biar posisi akhirnya nggak bergeser.
    for (const element of [hero, title]) element?.closest<HTMLElement>('[data-enter], .info-card__entry')?.classList.add('is-vt-target');
  });
  running = transition;
  transition.finished.finally(() => {
    unlockScroll();
    if (running !== transition) return;
    running = null;
    clearNames();
    delete root.dataset.vt;
    delete root.dataset.vtTo;
  });
}

/**
 * Semua navigasi di dalam app lewat sini, supaya tiap perpindahan halaman punya gerak yang sama.
 * - Album acuan ditentukan saat klik: sumber yang diklik → album di path → sleeve fokus Archive → album
 *   terakhir yang dilihat. Tujuan polos dilengkapi dengan album itu (`resolveTarget`): Archive membuka
 *   album itu, Catalog membuka halaman tempat barisnya ada.
 * - Ke atau dari detail: mode leave. Archive ↔ Catalog: mode morph.
 * - Tanpa dukungan View Transition atau dengan reduced motion: navigasi biasa, isi halaman tetap masuk
 *   berurutan lewat CSS.
 */
export function useTransitionNavigate() {
  const navigate = useNavigate();
  const location = useLocation();
  // Lewat ref supaya fungsi navigasinya stabil (nggak berganti tiap `?r=` di Archive berubah).
  const fromRef = useRef('');
  fromRef.current = `${location.pathname}${location.search}`;

  return useCallback(
    (to: string, options: GoOptions = {}) => {
      if (leaving) return;
      const doc = document as ViewTransitionDocument;
      const from = fromRef.current;
      const explicit = options.source?.closest<HTMLElement>('[data-hero-id]') ?? options.source?.querySelector<HTMLElement>('[data-hero-id]') ?? null;
      const focus = document.querySelector<HTMLElement>('.row__item.is-focus [data-hero-id]');
      const id = explicit?.dataset.heroId ?? heroIdFor(from, to) ?? focus?.dataset.heroId ?? lastRecord();
      const target = resolveTarget(to, id, orderOf);
      const go = () => navigate(target, { replace: options.replace });

      // Halaman yang sama (cuma query berubah, mis. ganti fokus atau pagination): nggak perlu transisi halaman.
      const samePage = target.split(/[?#]/)[0] === from.split(/[?#]/)[0];
      if (samePage || prefersReducedMotion()) {
        go();
        return;
      }
      const direction = options.direction ?? directionBetween(from, target);
      if (involvesDetail(from, target)) {
        void leave(go, direction, pageKind(target));
        return;
      }
      if (!doc.startViewTransition) {
        go();
        return;
      }
      morph(doc, go, target, id, explicit, direction);
    },
    [navigate],
  );
}
