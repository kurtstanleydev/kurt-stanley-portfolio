import * as THREE from 'three';
import { DUST_FRAGMENT, DUST_VERTEX, MEDIA_FRAGMENT, MEDIA_VERTEX } from './labShaders';

export interface CameraKeyframe {
  p: number;
  cam: [number, number, number];
  look: [number, number, number];
  mesh: [number, number, number];
  scale: number;
}

export const DESKTOP_KEYS: readonly CameraKeyframe[] = [
  { p: 0.0, cam: [0.0, 0.16, 6.25], look: [0.12, 0.0, 0.0], mesh: [1.38, -0.02, -0.35], scale: 0.86 },
  { p: 0.28, cam: [-0.62, 0.22, 6.95], look: [0.0, -0.04, 0.0], mesh: [-1.38, 0.06, -1.15], scale: 0.78 },
  { p: 0.62, cam: [0.48, -0.26, 6.45], look: [0.0, 0.04, 0.0], mesh: [1.22, -0.10, -0.7], scale: 0.88 },
  { p: 0.85, cam: [0.0, 0.18, 6.05], look: [0.0, 0.0, 0.0], mesh: [0.28, 0.06, -0.45], scale: 0.88 },
  { p: 1.0, cam: [0.0, 0.10, 5.95], look: [0.0, -0.02, 0.0], mesh: [0.34, 0.04, -0.25], scale: 0.90 },
];

export const MOBILE_KEYS: readonly CameraKeyframe[] = [
  { p: 0.0, cam: [0.0, 0.10, 7.85], look: [0.0, 0.10, 0.0], mesh: [0.0, 1.06, -0.35], scale: 0.74 },
  { p: 0.35, cam: [0.0, 0.10, 8.60], look: [0.0, 0.0, 0.0], mesh: [0.0, 0.62, -1.45], scale: 0.60 },
  { p: 0.68, cam: [0.0, -0.08, 8.55], look: [0.0, 0.0, 0.0], mesh: [0.04, 0.36, -1.25], scale: 0.62 },
  { p: 1.0, cam: [0.0, 0.04, 8.15], look: [0.0, 0.0, 0.0], mesh: [0.0, -0.04, -0.55], scale: 0.68 },
];

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export interface SampledPose {
  camX: number;
  camY: number;
  camZ: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  meshX: number;
  meshY: number;
  meshZ: number;
  scale: number;
}

export function createPoseScratch(): SampledPose {
  return {
    camX: 0,
    camY: 0,
    camZ: 5.4,
    lookX: 0,
    lookY: 0,
    lookZ: 0,
    meshX: 0,
    meshY: 0,
    meshZ: 0,
    scale: 1,
  };
}

export function sampleKeysInto(
  keys: readonly CameraKeyframe[],
  progress: number,
  out: SampledPose
): SampledPose {
  const p = Math.max(0, Math.min(1, progress));
  let a = keys[0];
  let b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) {
    if (p >= keys[i].p && p <= keys[i + 1].p) {
      a = keys[i];
      b = keys[i + 1];
      break;
    }
  }
  const span = Math.max(0.0001, b.p - a.p);
  const raw = (p - a.p) / span;
  const t = raw * raw * (3 - 2 * raw);
  out.camX = lerp(a.cam[0], b.cam[0], t);
  out.camY = lerp(a.cam[1], b.cam[1], t);
  out.camZ = lerp(a.cam[2], b.cam[2], t);
  out.lookX = lerp(a.look[0], b.look[0], t);
  out.lookY = lerp(a.look[1], b.look[1], t);
  out.lookZ = lerp(a.look[2], b.look[2], t);
  out.meshX = lerp(a.mesh[0], b.mesh[0], t);
  out.meshY = lerp(a.mesh[1], b.mesh[1], t);
  out.meshZ = lerp(a.mesh[2], b.mesh[2], t);
  out.scale = lerp(a.scale, b.scale, t);
  return out;
}

export function createPlaceholderTexture(): THREE.DataTexture {
  const data = new Uint8Array([14, 14, 18, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface HoverMediaController {
  mesh: THREE.Mesh;
  uniforms: {
    uTexCurrent: { value: THREE.Texture };
    uTexPrev: { value: THREE.Texture };
    uMix: { value: number };
    uOpacity: { value: number };
    uVelocity: { value: THREE.Vector2 };
    uTime: { value: number };
    uPlaneAspect: { value: number };
    uCurrentAspect: { value: number };
    uPrevAspect: { value: number };
  };
  loadUrl: (url: string, applyIfActive?: boolean) => void;
  setActiveUrl: (url: string | null) => void;
  getActiveUrl: () => string | null;
  dispose: () => void;
}

export function createHoverMediaController(
  isDisposed: () => boolean
): HoverMediaController {
  const planeWidth = 1.58;
  const planeHeight = 0.99;
  const fallbackTex = createPlaceholderTexture();
  const geo = new THREE.PlaneGeometry(planeWidth, planeHeight, 28, 18);
  const uniforms = {
    uTexCurrent: { value: fallbackTex as THREE.Texture },
    uTexPrev: { value: fallbackTex as THREE.Texture },
    uMix: { value: 1 },
    uOpacity: { value: 0 },
    uVelocity: { value: new THREE.Vector2(0, 0) },
    uTime: { value: 0 },
    uPlaneAspect: { value: planeWidth / planeHeight },
    uCurrentAspect: { value: 16 / 10 },
    uPrevAspect: { value: 16 / 10 },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: MEDIA_VERTEX,
    fragmentShader: MEDIA_FRAGMENT,
    uniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 10;
  mesh.visible = false;

  const loader = new THREE.TextureLoader();
  const cache = new Map<string, { tex: THREE.Texture; aspect: number }>();
  const pending = new Set<string>();
  let activeUrl: string | null = null;

  const activateTexture = (tex: THREE.Texture, aspect: number) => {
    uniforms.uTexPrev.value = uniforms.uTexCurrent.value;
    uniforms.uPrevAspect.value = uniforms.uCurrentAspect.value;
    uniforms.uTexCurrent.value = tex;
    uniforms.uCurrentAspect.value = aspect;
    uniforms.uMix.value = 0;
  };

  const loadUrl = (url: string, applyIfActive = true) => {
    const cached = cache.get(url);
    if (cached) {
      if (applyIfActive) activateTexture(cached.tex, cached.aspect);
      return;
    }
    if (pending.has(url)) return;
    pending.add(url);
    loader.load(
      url,
      (tex) => {
        pending.delete(url);
        if (isDisposed()) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const img = tex.image as { width?: number; height?: number } | undefined;
        const aspect = img && img.width && img.height ? img.width / img.height : 16 / 10;
        cache.set(url, { tex, aspect });
        if (applyIfActive && activeUrl === url) activateTexture(tex, aspect);
      },
      undefined,
      () => {
        pending.delete(url);
      }
    );
  };

  return {
    mesh,
    uniforms,
    loadUrl,
    setActiveUrl(url) {
      activeUrl = url;
    },
    getActiveUrl() {
      return activeUrl;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      fallbackTex.dispose();
      for (const entry of cache.values()) entry.tex.dispose();
      cache.clear();
    },
  };
}

export function createDustField(isCoarsePointer: boolean, pixelRatio: number) {
  const dustCount = isCoarsePointer ? 55 : 130;
  const positions = new Float32Array(dustCount * 3);
  const scales = new Float32Array(dustCount);
  const phases = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 9;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 2.2;
    scales[i] = 0.7 + Math.random() * 1.4;
    phases[i] = Math.random() * Math.PI * 2;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

  const uniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: pixelRatio },
  };
  const material = new THREE.ShaderMaterial({
    vertexShader: DUST_VERTEX,
    fragmentShader: DUST_FRAGMENT,
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  return { points, geometry, material, uniforms };
}

/**
 * Builds an architectural dual-ring orbital wireframe cage that emerges around
 * the liquid-obsidian sculpture during the Practice chapter.
 */
export function createArchitecturalHalo(): {
  group: THREE.Group;
  materials: THREE.LineBasicMaterial[];
  geometries: THREE.BufferGeometry[];
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.LineBasicMaterial[] = [];

  const ringSpecs = [
    { radius: 2.05, tiltX: Math.PI * 0.42, tiltY: 0.25, color: 0xf4f2ed },
    { radius: 2.38, tiltX: -Math.PI * 0.34, tiltY: -0.45, color: 0xff4d1c },
  ];

  for (const spec of ringSpecs) {
    const pts: THREE.Vector3[] = [];
    const segs = 96;
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * spec.radius, Math.sin(a) * spec.radius, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: spec.color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    line.rotation.set(spec.tiltX, spec.tiltY, 0);
    group.add(line);
    geometries.push(geo);
    materials.push(mat);
  }

  const ico = new THREE.IcosahedronGeometry(1.92, 1);
  const edges = new THREE.EdgesGeometry(ico);
  ico.dispose();
  const cageMat = new THREE.LineBasicMaterial({
    color: 0xaab4c8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const cage = new THREE.LineSegments(edges, cageMat);
  group.add(cage);
  geometries.push(edges);
  materials.push(cageMat);

  return { group, materials, geometries };
}

export function scheduleIdlePreload(urls: string[], onLoad: (url: string) => void): () => void {
  const unique = Array.from(new Set(urls)).filter(Boolean);
  if (unique.length === 0) return () => {};

  let cancelled = false;
  const timers: number[] = [];
  let idleId: number | null = null;

  const run = () => {
    if (cancelled) return;
    unique.forEach((url, idx) => {
      const tid = window.setTimeout(() => {
        if (!cancelled) onLoad(url);
      }, idx * 75);
      timers.push(tid);
    });
  };

  const winIdle = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (winIdle.requestIdleCallback) {
    idleId = winIdle.requestIdleCallback(run, { timeout: 1400 });
  } else {
    timers.push(window.setTimeout(run, 500));
  }

  return () => {
    cancelled = true;
    timers.forEach((id) => window.clearTimeout(id));
    if (idleId !== null && winIdle.cancelIdleCallback) {
      winIdle.cancelIdleCallback(idleId);
    }
  };
}
