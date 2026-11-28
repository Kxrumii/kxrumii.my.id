import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  approach,
  clamp,
  decay,
  MAX_VELOCITY,
  normalizeWheel,
  rubberBand,
  SNAP_BELOW,
  springSettled,
  stepSpring,
  WHEEL_GAIN,
  type SpringState,
} from '../utils/motion';
import { pose, poseTransform, ROW, type Pose } from '../utils/rowPose';

/*
 * Engine jajaran Archive. Satu posisi kontinu `p` (dalam satuan sleeve) digerakkan wheel/trackpad (inertia),
 * drag (langsung, lalu momentum), atau tombol/panah (spring). Tiap frame transform semua sleeve ditulis
 * langsung ke DOM; React cuma re-render saat sleeve fokus berganti. Hover, putaran vinyl, dan veil gelap
 * juga dihitung di loop yang sama, jadi semuanya bisa diinterupsi di tengah jalan tanpa patah.
 * Loop berhenti sendiri begitu semuanya diam.
 */

/** Durasi masuknya jajaran setelah loader (per sleeve) dan jeda antar-sleeve. */
export const INTRO_MS = 900;
export const INTRO_STAGGER_MS = 80;
export const INTRO_TOTAL_MS = INTRO_MS + ROW.radius * INTRO_STAGGER_MS;

const DRAG_THRESHOLD_PX = 6;
const DRAG_FLING = 0.55;
const MAX_DRAG_VELOCITY = 5;
const HOVER_STIFFNESS = 150;
const HOVER_DAMPING = 22;
/** Kecepatan putar (°/detik): ±27 rpm, sedikit lebih pelan dari 33⅓ supaya terasa tenang. */
const SPIN_DEG_PER_S = 160;
const SPIN_UP_RATE = 2.2;
/** Perlambatan saat hover selesai (°/s²): ±0,7 detik dari 33⅓ rpm sampai diam. */
const SPIN_DOWN_ACCEL = 300;
const VEIL_MAX = 0.72;
const SETTLE_DELAY_MS = 300;

interface ItemNodes {
  el: HTMLElement;
  vinyl: HTMLElement | null;
  disc: HTMLElement | null;
  shade: HTMLElement | null;
  /** Nilai terakhir yang ditulis: style cuma disentuh kalau nilainya berubah. */
  last: { transform: string; vinyl: string; shade: string; disc: string };
}


export interface RowMotionOptions {
  count: number;
  initialIndex: number;
  reducedMotion: boolean;
  /** Input diabaikan (mis. selama loader). */
  paused: boolean;
  /** true selama loader: sleeve fokus di tengah layar, sisanya menunggu di luar layar. */
  intro: boolean;
  /** Indeks bulat terdekat berubah (buat judul kiri atas dan jendela render). */
  onActiveChange: (index: number) => void;
  /** Gerakan berhenti di indeks ini (buat URL state). */
  onSettle: (index: number) => void;
  /** Sorotan hover penuh aktif/nonaktif (buat teks detail di sekitar piringan). */
  onHoverChange: (hovering: boolean) => void;
}

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function blendPose(from: Pose, to: Pose, t: number): Pose {
  return {
    ...to,
    x: mix(from.x, to.x, t),
    y: mix(from.y, to.y, t),
    z: mix(from.z, to.z, t),
    rotX: mix(from.rotX, to.rotX, t),
    rotY: mix(from.rotY, to.rotY, t),
    rotZ: mix(from.rotZ, to.rotZ, t),
    vinyl: mix(from.vinyl, to.vinyl, t),
    dim: mix(from.dim, to.dim, t),
  };
}

export function useRowMotion(options: RowMotionOptions) {
  const opts = useRef(options);
  opts.current = options;
  const stage = useRef<HTMLDivElement | null>(null);
  const veil = useRef<HTMLDivElement | null>(null);
  const items = useRef(new Map<number, ItemNodes>());
  const s = useRef({
    p: 0,
    v: 0,
    target: null as number | null,
    snapBias: 0,
    dragging: false,
    dragged: false,
    startX: 0,
    startP: 0,
    lastX: 0,
    lastT: 0,
    hoverWanted: false,
    hover: { value: 0, velocity: 0 } as SpringState,
    hoverOn: false,
    angle: 0,
    omega: 0,
    /** Sleeve yang piringannya sedang berputar (tetap sama walau fokus pindah saat melambat). */
    spinIndex: -1,
    wasMoving: false,
    introStart: null as number | null,
    size: 360,
    width: 1,
    height: 1,
    /** Titik fokus di stage (pecahan lebar/tinggi), dibaca dari CSS --ax/--ay. */
    ax: 0.42,
    ay: 0.57,
    active: -1,
    raf: 0,
    lastFrame: 0,
    settleTimer: 0,
    settledAt: -1,
  });

  const maxIndex = () => Math.max(0, opts.current.count - 1);
  const nearest = () => clamp(Math.round(s.current.p), 0, maxIndex());

  const isSettled = () => {
    const st = s.current;
    return !st.dragging && st.target === null && Math.abs(st.v) < 0.02 && Math.abs(st.p - Math.round(st.p)) < 0.004;
  };

  /** Pose akhir satu sleeve, termasuk fase intro setelah loader. */
  const poseFor = (index: number, now: number): Pose => {
    const st = s.current;
    const d = index - st.p;
    const focus = index === nearest();
    const final = pose(d, focus ? st.hover.value : 0);
    const { intro, reducedMotion } = opts.current;
    if (!intro && st.introStart === null) return final;
    // Posisi tunggu: sleeve fokus rata di tengah layar, sisanya jauh di luar layar sepanjang diagonal.
    const away = Math.sign(d) * 4.5;
    const waiting: Pose =
      Math.abs(d) < 0.5
        ? {
            ...final,
            x: ((0.5 - st.ax) * st.width) / st.size,
            y: ((0.5 - st.ay) * st.height) / st.size,
            z: -280,
            rotX: 0,
            rotY: 0,
            rotZ: 0,
            vinyl: 0,
            dim: 0,
          }
        : { ...final, x: final.x + away * Math.cos((ROW.angle * Math.PI) / 180), y: final.y - away * Math.sin((ROW.angle * Math.PI) / 180) };
    if (intro || st.introStart === null) return waiting;
    if (reducedMotion) return final;
    const t = clamp((now - st.introStart - Math.abs(d) * INTRO_STAGGER_MS) / INTRO_MS, 0, 1);
    return blendPose(waiting, final, easeOutCubic(t));
  };

  /*
   * Tulis pose satu sleeve. Sengaja TANPA z-index: mengubah urutan tumpuk tiap frame memaksa seluruh stage
   * di-repaint (terukur: 2 paint selebar layar per frame). Karena sleeve nggak pernah overlap, urutannya
   * statis di CSS. Semua yang ditulis di sini cuma transform/opacity layer sendiri, jadi murni compositor.
   */
  const writeItem = (index: number, nodes: ItemNodes, now: number) => {
    const st = s.current;
    const last = nodes.last;
    const p = poseFor(index, now);
    const transform = poseTransform(p, st.size);
    if (transform !== last.transform) nodes.el.style.transform = last.transform = transform;
    const vinyl = `translate3d(${(p.vinyl * st.size).toFixed(1)}px, 0, 0)`;
    if (nodes.vinyl && vinyl !== last.vinyl) nodes.vinyl.style.transform = last.vinyl = vinyl;
    const shade = p.dim.toFixed(3);
    if (nodes.shade && shade !== last.shade) nodes.shade.style.opacity = last.shade = shade;
    const disc = `rotate(${(index === st.spinIndex ? st.angle : 0).toFixed(1)}deg)`;
    if (nodes.disc && disc !== last.disc) nodes.disc.style.transform = last.disc = disc;
  };
  const lastVeil = useRef('');

  const render = useCallback((now = performance.now()) => {
    const st = s.current;
    for (const [index, nodes] of items.current) writeItem(index, nodes, now);
    const veilOpacity = (VEIL_MAX * st.hover.value).toFixed(3);
    if (veil.current && veilOpacity !== lastVeil.current) veil.current.style.opacity = lastVeil.current = veilOpacity;
    const active = nearest();
    if (active !== st.active) {
      st.active = active;
      st.hoverWanted = false;
      opts.current.onActiveChange(active);
    }
  }, []);

  const scheduleSettle = () => {
    const st = s.current;
    window.clearTimeout(st.settleTimer);
    st.settleTimer = window.setTimeout(() => {
      const index = nearest();
      if (index !== st.settledAt) {
        st.settledAt = index;
        opts.current.onSettle(index);
      }
    }, SETTLE_DELAY_MS);
  };

  const frame = useCallback((now: number) => {
    const st = s.current;
    st.raf = 0;
    const dt = clamp((now - (st.lastFrame || now)) / 1000, 0, 0.05);
    st.lastFrame = now;
    const max = maxIndex();

    // 1. Posisi.
    if (!st.dragging) {
      if (st.target !== null) {
        const next = stepSpring({ value: st.p, velocity: st.v }, st.target, dt);
        st.p = next.value;
        st.v = next.velocity;
        if (springSettled(next, st.target)) {
          st.p = st.target;
          st.v = 0;
          st.target = null;
        }
      } else if (Math.abs(st.v) < SNAP_BELOW || st.p < 0 || st.p > max) {
        const goal = clamp(Math.round(st.p + 0.35 * st.snapBias), 0, max);
        const next = stepSpring({ value: st.p, velocity: st.v }, goal, dt);
        st.p = next.value;
        st.v = next.velocity;
        if (springSettled(next, goal)) {
          st.p = goal;
          st.v = 0;
          st.snapBias = 0;
        }
      } else {
        st.v = decay(st.v, dt);
        st.p += st.v * dt;
      }
    }

    // 2. Hover: cuma boleh penuh kalau jajaran diam.
    const hoverTarget = st.hoverWanted && isSettled() && !opts.current.intro && st.introStart === null ? 1 : 0;
    st.hover = stepSpring(st.hover, hoverTarget, dt, HOVER_STIFFNESS, HOVER_DAMPING);
    if (springSettled(st.hover, hoverTarget, 0.002)) st.hover = { value: hoverTarget, velocity: 0 };
    const hoverOn = hoverTarget === 1;
    if (hoverOn !== st.hoverOn) {
      st.hoverOn = hoverOn;
      opts.current.onHoverChange(hoverOn);
    }

    // 3. Putaran vinyl: naik pelan ke 33⅓ rpm, lalu melambat dengan perlambatan tetap sampai diam
    //    (berhenti di sudut mana pun, seperti piringan asli).
    if (hoverOn && !opts.current.reducedMotion) {
      if (st.omega === 0 && st.spinIndex !== nearest()) {
        st.spinIndex = nearest();
        st.angle = 0;
      }
      st.omega = approach(st.omega, SPIN_DEG_PER_S, dt, SPIN_UP_RATE);
      st.angle = (st.angle + st.omega * dt) % 360;
    } else if (st.omega > 0) {
      st.omega = Math.max(0, st.omega - SPIN_DOWN_ACCEL * dt);
      st.angle = (st.angle + st.omega * dt) % 360;
    }

    const introRunning = st.introStart !== null && now - st.introStart < INTRO_TOTAL_MS;
    if (st.introStart !== null && !introRunning) st.introStart = null;

    render(now);

    const moving = st.dragging || st.target !== null || st.v !== 0 || st.p !== Math.round(st.p);
    const busy = moving || st.hover.value !== hoverTarget || st.hover.velocity !== 0 || st.omega > 0 || hoverOn || introRunning;
    if (!moving && st.wasMoving) scheduleSettle();
    st.wasMoving = moving;
    if (busy && document.visibilityState === 'visible') st.raf = requestAnimationFrame(frame);
  }, [render]);

  const kick = useCallback(() => {
    const st = s.current;
    if (opts.current.reducedMotion) {
      if (st.target !== null) st.p = st.target;
      st.target = null;
      st.v = 0;
      st.hover = { value: st.hoverWanted && !opts.current.intro ? 1 : 0, velocity: 0 };
      const hoverOn = st.hover.value === 1;
      if (hoverOn !== st.hoverOn) {
        st.hoverOn = hoverOn;
        opts.current.onHoverChange(hoverOn);
      }
      st.introStart = null;
      render();
      scheduleSettle();
      return;
    }
    if (!st.raf) {
      st.lastFrame = 0;
      st.raf = requestAnimationFrame(frame);
    }
  }, [frame, render]);

  const goTo = useCallback(
    (index: number) => {
      const st = s.current;
      if (opts.current.count <= 0) return;
      st.target = clamp(Math.round(index), 0, maxIndex());
      st.snapBias = 0;
      kick();
    },
    [kick],
  );

  const step = useCallback(
    (direction: 1 | -1) => {
      const st = s.current;
      if (opts.current.paused) return;
      goTo((st.target ?? Math.round(st.p)) + direction);
    },
    [goTo],
  );

  const setHover = useCallback(
    (hovering: boolean) => {
      s.current.hoverWanted = hovering;
      kick();
    },
    [kick],
  );

  const consumeDrag = useCallback(() => {
    const dragged = s.current.dragged;
    s.current.dragged = false;
    return dragged;
  }, []);

  /** Ref per sleeve; sleeve yang baru di-mount langsung ditulis pose-nya biar nggak sempat muncul di posisi default. */
  const itemRef = useCallback(
    (index: number) => (node: HTMLElement | null) => {
      if (!node) return;
      // Ref callback dipanggil ulang tiap render; elemen yang sama dipakai lagi beserta cache-nya.
      if (items.current.get(index)?.el === node) return;
      const nodes: ItemNodes = {
        el: node,
        vinyl: node.querySelector<HTMLElement>('.record__vinyl'),
        disc: node.querySelector<HTMLElement>('.record__disc'),
        shade: node.querySelector<HTMLElement>('.record__shade'),
        last: { transform: '', vinyl: '', shade: '', disc: '' },
      };
      items.current.set(index, nodes);
      writeItem(index, nodes, performance.now());
    },
    [],
  );

  const stageRef = useCallback((node: HTMLDivElement | null) => {
    stage.current = node;
  }, []);
  const veilRef = useCallback((node: HTMLDivElement | null) => {
    veil.current = node;
  }, []);

  // Posisi awal: dibaca sekali per daftar.
  useLayoutEffect(() => {
    const st = s.current;
    st.p = clamp(Math.round(options.initialIndex), 0, Math.max(0, options.count - 1));
    st.v = 0;
    st.target = null;
    st.active = -1;
    st.settledAt = Math.round(st.p);
    render();
    return () => {
      cancelAnimationFrame(st.raf);
      st.raf = 0;
      window.clearTimeout(st.settleTimer);
    };
  }, [options.count]);

  // Loader selesai → jajaran meluncur masuk.
  const wasIntro = useRef(options.intro);
  useEffect(() => {
    if (wasIntro.current && !options.intro) {
      s.current.introStart = options.reducedMotion ? null : performance.now();
      kick();
      render();
    }
    wasIntro.current = options.intro;
  }, [options.intro, options.reducedMotion, kick, render]);

  // Ukuran sleeve dan stage (CSS yang menentukan, engine mengikuti).
  useLayoutEffect(() => {
    const node = stage.current;
    if (!node) return;
    const measure = () => {
      const st = s.current;
      const css = getComputedStyle(node);
      st.ax = Number.parseFloat(css.getPropertyValue('--ax')) || st.ax;
      st.ay = Number.parseFloat(css.getPropertyValue('--ay')) || st.ay;
      const probe = node.querySelector<HTMLElement>('.row__item');
      st.size = probe?.offsetWidth || st.size;
      st.width = node.clientWidth || 1;
      st.height = node.clientHeight || 1;
      render();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [options.count, render]);

  // Input: wheel (non-passive biar halaman nggak ikut scroll), drag, panah keyboard, visibilitas tab.
  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    const st = s.current;
    const px = () => st.size * 0.9;

    const onWheel = (event: WheelEvent) => {
      if (opts.current.paused) return;
      const delta = normalizeWheel(event.deltaX, event.deltaY, event.deltaMode, window.innerHeight);
      if (delta === 0) return;
      event.preventDefault();
      if (opts.current.reducedMotion) {
        if (Math.abs(delta) > 20) step(delta > 0 ? 1 : -1);
        return;
      }
      st.target = null;
      st.v = clamp(st.v + delta * WHEEL_GAIN, -MAX_VELOCITY, MAX_VELOCITY);
      st.snapBias = Math.sign(delta);
      kick();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (opts.current.paused || (event.pointerType === 'mouse' && event.button !== 0)) return;
      st.dragging = true;
      st.dragged = false;
      st.startX = event.clientX;
      st.lastX = event.clientX;
      st.lastT = event.timeStamp;
      st.startP = st.p;
    };
    const onPointerMove = (event: PointerEvent) => {
      if (!st.dragging) return;
      const dx = event.clientX - st.startX;
      if (!st.dragged) {
        if (Math.abs(dx) <= DRAG_THRESHOLD_PX) return;
        st.dragged = true;
        st.target = null;
        st.hoverWanted = false;
        node.setPointerCapture?.(event.pointerId);
      }
      const dt = Math.max((event.timeStamp - st.lastT) / 1000, 0.001);
      st.v = clamp((-(event.clientX - st.lastX) / dt / px()) * DRAG_FLING, -MAX_DRAG_VELOCITY, MAX_DRAG_VELOCITY);
      st.lastX = event.clientX;
      st.lastT = event.timeStamp;
      st.p = rubberBand(st.startP - dx / px(), 0, maxIndex());
      kick();
    };
    const onPointerUp = (event: PointerEvent) => {
      if (!st.dragging) return;
      st.dragging = false;
      if (node.hasPointerCapture?.(event.pointerId)) node.releasePointerCapture(event.pointerId);
      if (!st.dragged) return;
      st.snapBias = Math.sign(st.v);
      if (opts.current.reducedMotion) st.target = nearest();
      kick();
    };
    const onKey = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (opts.current.paused || event.altKey || event.metaKey || event.ctrlKey) return;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') step(1);
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') step(-1);
      else return;
      event.preventDefault();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') kick();
    };

    node.addEventListener('wheel', onWheel, { passive: false });
    node.addEventListener('pointerdown', onPointerDown);
    node.addEventListener('pointermove', onPointerMove);
    node.addEventListener('pointerup', onPointerUp);
    node.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      node.removeEventListener('wheel', onWheel);
      node.removeEventListener('pointerdown', onPointerDown);
      node.removeEventListener('pointermove', onPointerMove);
      node.removeEventListener('pointerup', onPointerUp);
      node.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [options.count, kick, step]);

  return useMemo(
    () => ({ stageRef, veilRef, itemRef, step, goTo, setHover, consumeDrag }),
    [stageRef, veilRef, itemRef, step, goTo, setHover, consumeDrag],
  );
}
