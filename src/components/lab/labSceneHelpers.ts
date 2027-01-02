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
  { p: 0.30, cam: [-0.62, 0.22, 6.95], look: [0.0, -0.04, 0.0], mesh: [-1.38, 0.06, -1.15], scale: 0.78 },
  { p: 0.60, cam: [0.0, 0.02, 6.85], look: [0.0, -0.06, 0.0], mesh: [0.0, -0.20, 0.0], scale: 0.62 },
  { p: 0.78, cam: [0.0, 0.02, 6.85], look: [0.0, -0.06, 0.0], mesh: [0.0, -0.20, 0.0], scale: 0.62 },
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
 * Generates a Cinema4D-style darkroom studio IBL environment map via PMREM.
 * Razor-crisp overhead & angled softbox light strips against pure black so machined
 * titanium/obsidian PBR cubes catch authentic hardware reflections without flat plastic shading.
 */
export function createLabStudioEnvironment(
  renderer: THREE.WebGLRenderer
): THREE.WebGLRenderTarget | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#040407');

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    const addSoftbox = (
      w: number,
      h: number,
      hex: string,
      intensity: number,
      pos: [number, number, number]
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const mat = new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex).multiplyScalar(intensity),
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(0, 0, 0);
      envScene.add(mesh);
      geos.push(geo);
      mats.push(mat);
    };

    // High-contrast overhead key softbox blade
    addSoftbox(14, 2.6, '#FFFFFF', 4.6, [-1.5, 9.5, 3.2]);
    // Crisp left architectural vertical edge strip
    addSoftbox(2.2, 13, '#F4F2ED', 3.4, [-9.5, 1.5, 4.5]);
    // Subtle cool steel right fill strip
    addSoftbox(3.5, 11, '#8CA8D8', 1.7, [10.0, -0.5, 2.5]);
    // Restrained warm ember back-rim slit
    addSoftbox(2.4, 9, '#FF5424', 1.9, [5.5, -3.5, -9.0]);
    // Soft low bounce preventing dead-black undersides
    addSoftbox(16, 4, '#2A2D38', 1.1, [0, -9.0, 2.0]);

    const envRT = pmrem.fromScene(envScene, 0.028);
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    pmrem.dispose();
    return envRT;
  } catch {
    return null;
  }
}

/**
 * Builds a single anti-aliased anodized titanium 3D torus gimbal ring (replaces jagged 1px lines).
 */
export function createArchitecturalHalo(): {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  geometries: THREE.BufferGeometry[];
} {
  const group = new THREE.Group();
  const geo = new THREE.TorusGeometry(1.76, 0.0055, 12, 160);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xd4d0c8,
    metalness: 0.9,
    roughness: 0.25,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(geo, mat);
  ring.rotation.set(Math.PI * 0.43, 0.18, 0);
  group.add(ring);

  return { group, materials: [mat], geometries: [geo] };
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
