/**
 * Panggung vinyl Three.js. Satu kanvas tetap di belakang semua rute; tiap
 * rilisan jadi satu objek (sleeve + piringan) yang berpindah pose dengan
 * mulus saat scene berganti (rak → detail → rilisan berikutnya).
 *
 * Modul ini di-import dinamis, jadi three nggak masuk bundle awal.
 */
import {
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Texture,
  Vector2,
  WebGLRenderer,
} from 'three';
import { loadCover } from '../services/coverArt';
import {
  CAMERA_Z,
  DISC_RADIUS,
  discPose,
  easeInOutCubic,
  easeOutExpo,
  fovFor,
  heroPose,
  hiddenPose,
  labelCloseUp,
  mixPose,
  shelfPose,
  type Pose,
  type Viewport,
} from './layout';
import { discTexture, drawDisc, fallbackSleeve, LABEL_RATIO, shadowTexture, sheenTexture } from './textures';
import type { StageApi, StageOptions, StageRecord, StageScene } from './types';

const SLEEVE_DEPTH = 0.02;
const TRANSITION_MS = 900;
const INTRO_MS = 1700;
/** Satu putaran 33⅓ rpm = 1,8 detik. */
const SPIN_RAD_PER_MS = (Math.PI * 2) / 1800;
/** Sleeve sejauh ini dari fokus nggak dirender di rak. */
const SHELF_RADIUS = 6;

interface RecordView {
  record: StageRecord;
  group: Group;
  sleeve: Mesh<BoxGeometry, MeshBasicMaterial[]>;
  disc: Mesh<CircleGeometry, MeshBasicMaterial>;
  sheen: Mesh<CircleGeometry, MeshBasicMaterial>;
  shadow: Mesh<PlaneGeometry, MeshBasicMaterial>;
  discCanvas: HTMLCanvasElement;
  discMap: CanvasTexture;
  coverMap: Texture | null;
  from: Pose;
  current: Pose;
  /** Progres transisi 0..1 dari `from` ke target. */
  t: number;
  angle: number;
  active: boolean;
  /** Target terakhir; dipakai buat pose "pergi" saat rilisan keluar dari scene. */
  last: Pose;
}

export function createStage({ canvas, reducedMotion, onFirstFrame, onContextLost }: StageOptions): StageApi {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = SRGBColorSpace;

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.05, 200);
  camera.position.set(0, 0, CAMERA_Z);

  const sleeveGeometry = new BoxGeometry(1, 1, SLEEVE_DEPTH);
  const discGeometry = new CircleGeometry(DISC_RADIUS, 128);
  const shadowGeometry = new PlaneGeometry(1, 1);
  const sheenMap = sheenTexture();
  const shadowMap = shadowTexture();

  const views = new Map<string, RecordView>();
  let current: StageScene = { mode: 'hidden' };
  let viewport: Viewport = { width: window.innerWidth, height: window.innerHeight };
  let reduced = reducedMotion;
  let disposed = false;
  let firstFrame = false;
  let sceneSet = false;

  // Intro: kamera ditahan close-up di label, lalu dilepas ke posisi normal.
  let introRing: number | null = null;
  let introStart: number | null = null;
  let introResolve: (() => void) | null = null;

  function createView(record: StageRecord): RecordView {
    const group = new Group();
    const front = new MeshBasicMaterial({ color: 0xffffff, transparent: true });
    const back = new MeshBasicMaterial({ color: 0x141413, transparent: true });
    const edge = new MeshBasicMaterial({ color: 0x1a1a18, transparent: true });
    const sleeve = new Mesh(sleeveGeometry, [edge, edge, edge, edge, front, back]);
    sleeve.userData.id = record.id;

    const discCanvas = drawDisc(null, record.id, null);
    const discMap = discTexture(discCanvas);
    const disc = new Mesh(discGeometry, new MeshBasicMaterial({ map: discMap, transparent: true }));
    disc.position.z = -SLEEVE_DEPTH * 0.75;

    const sheen = new Mesh(
      discGeometry,
      new MeshBasicMaterial({ map: sheenMap, transparent: true, blending: AdditiveBlending, depthWrite: false }),
    );
    sheen.position.z = disc.position.z + 0.001;

    const shadow = new Mesh(
      shadowGeometry,
      new MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false, opacity: 0.6 }),
    );
    shadow.position.set(0.04, -0.08, -0.06);
    shadow.scale.setScalar(1.45);

    group.add(shadow, disc, sheen, sleeve);
    group.visible = false;
    scene.add(group);

    const hidden: Pose = { x: 0, y: 0, z: 0, ry: 0, s: 1, out: 0, shade: 1, sleeve: 1, alpha: 0, spin: 0 };
    const view: RecordView = {
      record,
      group,
      sleeve,
      disc,
      sheen,
      shadow,
      discCanvas,
      discMap,
      coverMap: null,
      from: hidden,
      current: hidden,
      t: 1,
      angle: Math.random() * Math.PI * 2,
      active: false,
      last: hidden,
    };

    loadCover(record.id, 500).then((image) => {
      if (disposed) return;
      if (image) {
        const map = new Texture(image);
        map.colorSpace = SRGBColorSpace;
        map.anisotropy = 4;
        map.needsUpdate = true;
        view.coverMap = map;
        drawDisc(view.discCanvas, record.id, image);
        view.discMap.needsUpdate = true;
      } else {
        view.coverMap = fallbackSleeve(record.id, record.title, record.artist);
      }
      front.map = view.coverMap;
      front.needsUpdate = true;
    });
    // Sampai cover datang, sleeve depan tetap gelap.
    front.color.set(0x1d1d1b);
    return view;
  }

  function viewFor(record: StageRecord): RecordView {
    let view = views.get(record.id);
    if (!view) {
      view = createView(record);
      views.set(record.id, view);
    }
    return view;
  }

  /** Target pose tiap rilisan di scene sekarang; dihitung ulang tiap frame (DOM bisa scroll). */
  function targets(): Map<string, Pose> {
    const out = new Map<string, Pose>();
    const active = current;
    if (active.mode === 'shelf') {
      active.records.forEach((record, index) => {
        const offset = index - active.focus;
        if (Math.abs(offset) <= SHELF_RADIUS) out.set(record.id, shelfPose(offset, viewport));
      });
    } else if (active.mode === 'detail') {
      if (active.hero && active.heroEl) out.set(active.hero.id, heroPose(active.heroEl.getBoundingClientRect(), viewport));
      if (active.next && active.nextEl && active.next.id !== active.hero?.id) {
        out.set(active.next.id, discPose(active.nextEl.getBoundingClientRect(), viewport));
      }
    }
    return out;
  }

  function records(scene: StageScene): StageRecord[] {
    if (scene.mode === 'shelf') {
      return scene.records.filter((_, index) => Math.abs(index - scene.focus) <= SHELF_RADIUS);
    }
    if (scene.mode === 'detail') return [scene.hero, scene.next].filter((record): record is StageRecord => record !== null);
    return [];
  }

  /** Rilisan utama: yang jadi titik close-up intro. */
  function primary(): RecordView | undefined {
    if (current.mode === 'shelf') {
      const record = current.records[current.focus];
      return record ? views.get(record.id) : undefined;
    }
    if (current.mode === 'detail' && current.hero) return views.get(current.hero.id);
    return undefined;
  }

  function setScene(next: StageScene): void {
    // Sebelum frame pertama atau selama loader menahan intro: langsung di tempat, tanpa animasi.
    const snap = !firstFrame || (introRing !== null && introStart === null);
    sceneSet = true;
    current = next;
    const wanted = new Set(records(next).map((record) => record.id));
    for (const record of records(next)) viewFor(record);
    const goal = targets();
    for (const view of views.values()) {
      const isWanted = wanted.has(view.record.id);
      if (!isWanted && !view.active) continue;
      const target = goal.get(view.record.id);
      // Rilisan baru masuk: muncul di tempat tujuan (fade-in), bukan terbang dari (0,0).
      if (!view.active && target) view.current = { ...target, alpha: 0, spin: 0 };
      view.from = view.current;
      view.t = snap ? 1 : 0;
      if (snap && target) view.current = target;
      view.active = isWanted;
      view.group.visible = true;
    }
  }

  function applyPose(view: RecordView, pose: Pose): void {
    const { group } = view;
    group.position.set(pose.x, pose.y, pose.z);
    group.rotation.set(0, pose.ry, 0);
    group.scale.setScalar(Math.max(pose.s, 0.0001));
    view.disc.position.x = pose.out;
    view.sheen.position.x = pose.out;
    view.disc.rotation.z = -view.angle;

    const alpha = Math.max(0, Math.min(1, pose.alpha));
    const sleeveAlpha = alpha * pose.sleeve;
    const [edge, , , , front, back] = view.sleeve.material;
    front.opacity = sleeveAlpha;
    back.opacity = sleeveAlpha;
    edge.opacity = sleeveAlpha;
    if (view.coverMap) front.color.setScalar(pose.shade);
    view.sleeve.visible = sleeveAlpha > 0.01;
    view.disc.material.opacity = alpha;
    view.disc.material.color.setScalar(0.55 + 0.45 * pose.shade);
    view.sheen.material.opacity = alpha * 0.9 * pose.shade;
    view.shadow.material.opacity = sleeveAlpha * 0.55;
    group.visible = alpha > 0.005;
    // Yang paling depan digambar terakhir supaya transparansi rapi.
    group.renderOrder = Math.round(pose.z * 100);
  }

  function updateCamera(now: number): void {
    camera.fov = fovFor(viewport);
    camera.aspect = viewport.width / viewport.height;
    camera.updateProjectionMatrix();

    const rest = { x: 0, y: 0, z: CAMERA_Z };
    const focus = primary();
    if (introRing === null || !focus) {
      camera.position.set(rest.x, rest.y, rest.z);
      camera.rotation.set(0, 0, 0);
      if (introResolve && introStart !== null) finishIntro();
      return;
    }
    const close = labelCloseUp(focus.current, introRing, LABEL_RATIO);
    let t = 0;
    if (introStart !== null) t = reduced ? 1 : Math.min(1, (now - introStart) / INTRO_MS);
    const k = easeInOutCubic(t);
    camera.position.set(close.x + (rest.x - close.x) * k, close.y + (rest.y - close.y) * k, close.z + (rest.z - close.z) * k);
    // Sedikit roll yang meluruh, biar tarikan mundurnya terasa seperti kamera tangan.
    camera.rotation.set(0, 0, (1 - k) * -0.14);
    if (t >= 1) finishIntro();
  }

  function finishIntro(): void {
    introRing = null;
    introStart = null;
    camera.rotation.set(0, 0, 0);
    introResolve?.();
    introResolve = null;
  }

  let last = performance.now();
  let frame = 0;

  function render(now: number): void {
    frame = requestAnimationFrame(render);
    const dt = Math.min(64, now - last);
    last = now;

    const goal = targets();
    for (const view of views.values()) {
      if (!view.active && view.t >= 1 && view.current.alpha <= 0) {
        view.group.visible = false;
        continue;
      }
      const target = goal.get(view.record.id) ?? hiddenPose(view.last);
      if (view.active) view.last = target;
      if (view.t < 1) view.t = reduced ? 1 : Math.min(1, view.t + dt / TRANSITION_MS);
      view.current = view.t >= 1 ? target : mixPose(view.from, target, easeOutExpo(view.t));
      if (!reduced) view.angle += SPIN_RAD_PER_MS * dt * view.current.spin;
      applyPose(view, view.current);
    }

    updateCamera(now);
    renderer.render(scene, camera);
    if (!firstFrame && sceneSet) {
      firstFrame = true;
      onFirstFrame();
    }
  }

  function resize(): void {
    viewport = { width: window.innerWidth, height: window.innerHeight };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(viewport.width, viewport.height, false);
  }

  function onVisibility(): void {
    cancelAnimationFrame(frame);
    if (!document.hidden && !disposed) {
      last = performance.now();
      frame = requestAnimationFrame(render);
    }
  }

  function onLost(event: Event): void {
    event.preventDefault();
    onContextLost();
  }

  resize();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', onLost);
  frame = requestAnimationFrame(render);

  const raycaster = new Raycaster();
  const pointer = new Vector2();

  return {
    setScene,
    holdIntro(ringPx) {
      if (introStart === null) introRing = ringPx;
    },
    playIntro() {
      if (introRing === null) return Promise.resolve();
      return new Promise<void>((resolve) => {
        introResolve = resolve;
        introStart = performance.now();
      });
    },
    pick(clientX, clientY) {
      if (current.mode !== 'shelf') return null;
      pointer.set((clientX / viewport.width) * 2 - 1, -(clientY / viewport.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const sleeves = [...views.values()].filter((view) => view.active && view.group.visible).map((view) => view.sleeve);
      const hit = raycaster.intersectObjects(sleeves, false)[0];
      return (hit?.object.userData.id as string | undefined) ?? null;
    },
    setReducedMotion(value) {
      reduced = value;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      introResolve?.();
      for (const view of views.values()) {
        view.discMap.dispose();
        view.coverMap?.dispose();
        for (const material of new Set(view.sleeve.material)) material.dispose();
        view.disc.material.dispose();
        view.sheen.material.dispose();
        view.shadow.material.dispose();
      }
      sleeveGeometry.dispose();
      discGeometry.dispose();
      shadowGeometry.dispose();
      sheenMap.dispose();
      shadowMap.dispose();
      renderer.dispose();
    },
  };
}
