import * as THREE from 'three';
import { PLATE_FRAG, PLATE_VERT } from './v3GalleryShaders';

export interface V3GalleryItem {
  id: string;
  imageUrl: string;
}

interface CachedTexture {
  tex: THREE.Texture;
  aspect: number;
}

interface PlateEntry {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: {
    uTex: { value: THREE.Texture };
    uTexPrev: { value: THREE.Texture };
    uMix: { value: number };
    uMixWave: { value: number };
    uReady: { value: number };
    uReveal: { value: number };
    uHover: { value: number };
    uDim: { value: number };
    uHoverUv: { value: THREE.Vector2 };
    uScrollVel: { value: number };
    uParallax: { value: number };
    uPlaneAspect: { value: number };
    uImgAspect: { value: number };
    uPrevImgAspect: { value: number };
    uTime: { value: number };
  };
  currentSrc: string;
  requestedSrc: string;
  ready: boolean;
  revealed: boolean;
  hoverTarget: number;
  hoverUvTarget: THREE.Vector2;
}

export interface V3WebGLGallery {
  group: THREE.Group;
  sync: (params: {
    dt: number;
    elapsed: number;
    scrollVel: number;
    camera: THREE.PerspectiveCamera;
    viewportW: number;
    viewportH: number;
    pointerClientX: number;
    pointerClientY: number;
    pointerActive: boolean;
    active: boolean;
  }) => void;
  dispose: () => void;
}

export function createV3WebGLGallery(items: V3GalleryItem[], isCoarse: boolean): V3WebGLGallery {
  const group = new THREE.Group();
  const sharedGeo = new THREE.PlaneGeometry(1, 1, isCoarse ? 14 : 28, isCoarse ? 10 : 22);

  const placeholderTex = new THREE.DataTexture(new Uint8Array([20, 20, 24, 255]), 1, 1);
  placeholderTex.colorSpace = THREE.SRGBColorSpace;
  placeholderTex.needsUpdate = true;

  const loader = new THREE.TextureLoader();
  const textureCache = new Map<string, CachedTexture>();
  const pendingLoads = new Map<string, Array<(ct: CachedTexture) => void>>();
  const entries = new Map<string, PlateEntry>();
  let disposed = false;

  const loadTexture = (src: string, onReady: (ct: CachedTexture) => void) => {
    const existing = textureCache.get(src);
    if (existing) {
      onReady(existing);
      return;
    }
    const queue = pendingLoads.get(src);
    if (queue) {
      queue.push(onReady);
      return;
    }
    pendingLoads.set(src, [onReady]);
    loader.load(src, (tex) => {
      const callbacks = pendingLoads.get(src) ?? [];
      pendingLoads.delete(src);
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      const img = tex.image as { width?: number; height?: number } | undefined;
      const aspect = img?.width && img?.height ? img.width / img.height : 16 / 10;
      const ct: CachedTexture = { tex, aspect };
      textureCache.set(src, ct);
      for (const cb of callbacks) cb(ct);
    });
  };

  const applyTextureToEntry = (entry: PlateEntry, src: string, ct: CachedTexture) => {
    if (entry.requestedSrc !== src) return;
    if (!entry.ready) {
      entry.uniforms.uTex.value = ct.tex;
      entry.uniforms.uTexPrev.value = ct.tex;
      entry.uniforms.uImgAspect.value = ct.aspect;
      entry.uniforms.uPrevImgAspect.value = ct.aspect;
      entry.uniforms.uMix.value = 1;
      entry.uniforms.uMixWave.value = 0;
      entry.currentSrc = src;
      entry.ready = true;
      return;
    }
    if (entry.currentSrc === src) return;
    entry.uniforms.uTexPrev.value = entry.uniforms.uTex.value;
    entry.uniforms.uPrevImgAspect.value = entry.uniforms.uImgAspect.value;
    entry.uniforms.uTex.value = ct.tex;
    entry.uniforms.uImgAspect.value = ct.aspect;
    entry.uniforms.uMix.value = 0;
    entry.currentSrc = src;
  };

  const deferredEntries: Array<{ entry: PlateEntry; src: string }> = [];
  items.forEach((item, idx) => {
    if (!item.imageUrl) return;
    const uniforms = {
      uTex: { value: placeholderTex as THREE.Texture },
      uTexPrev: { value: placeholderTex as THREE.Texture },
      uMix: { value: 1 },
      uMixWave: { value: 0 },
      uReady: { value: 0 },
      uReveal: { value: 0 },
      uHover: { value: 0 },
      uDim: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uScrollVel: { value: 0 },
      uParallax: { value: 0 },
      uPlaneAspect: { value: 16 / 10 },
      uImgAspect: { value: 16 / 10 },
      uPrevImgAspect: { value: 16 / 10 },
      uTime: { value: 0 },
    };
    const material = new THREE.ShaderMaterial({
      vertexShader: PLATE_VERT,
      fragmentShader: PLATE_FRAG,
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(sharedGeo, material);
    mesh.visible = false;
    mesh.renderOrder = 6;
    group.add(mesh);

    const entry: PlateEntry = {
      mesh,
      material,
      uniforms,
      currentSrc: '',
      requestedSrc: item.imageUrl,
      ready: false,
      revealed: false,
      hoverTarget: 0,
      hoverUvTarget: new THREE.Vector2(0.5, 0.5),
    };
    entries.set(item.id, entry);

    // Load lead plates immediately; stagger remaining plates on idle so Hero/Intro stays locked at 60 FPS
    if (idx < 2) {
      loadTexture(item.imageUrl, (ct) => applyTextureToEntry(entry, item.imageUrl, ct));
    } else {
      deferredEntries.push({ entry, src: item.imageUrl });
    }
  });

  const preloadTimers: number[] = [];
  let idlePreloadId: number | null = null;
  const winIdle = window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  if (deferredEntries.length > 0) {
    const startDeferred = () => {
      if (disposed) return;
      deferredEntries.forEach(({ entry, src }, i) => {
        preloadTimers.push(
          window.setTimeout(() => {
            if (!disposed && !entry.ready) loadTexture(src, (ct) => applyTextureToEntry(entry, src, ct));
          }, i * 85)
        );
      });
    };
    if (winIdle.requestIdleCallback) {
      idlePreloadId = winIdle.requestIdleCallback(startDeferred, { timeout: 1400 });
    } else {
      preloadTimers.push(window.setTimeout(startDeferred, 650));
    }
  }

  let workRoot: HTMLElement | null = null;
  let mutationObs: MutationObserver | null = null;
  let cachedSlots: HTMLElement[] = [];
  let slotsDirty = true;
  let anyMeshVisible = false;
  const seen = new Set<string>();
  const activeEntries: PlateEntry[] = [];

  const hideAllPlates = () => {
    if (!anyMeshVisible) return;
    for (const entry of entries.values()) entry.mesh.visible = false;
    anyMeshVisible = false;
  };

  const ensureWorkObserver = () => {
    if (workRoot && workRoot.isConnected) return workRoot;
    mutationObs?.disconnect();
    mutationObs = null;
    workRoot = document.getElementById('v3-work');
    slotsDirty = true;
    if (workRoot && typeof MutationObserver !== 'undefined') {
      mutationObs = new MutationObserver(() => {
        slotsDirty = true;
      });
      mutationObs.observe(workRoot, { childList: true, subtree: true });
    }
    return workRoot;
  };

  const sync: V3WebGLGallery['sync'] = ({
    dt,
    elapsed,
    scrollVel,
    camera,
    viewportW,
    viewportH,
    pointerClientX,
    pointerClientY,
    pointerActive,
    active,
  }) => {
    if (!active || viewportW <= 0 || viewportH <= 0) {
      hideAllPlates();
      return;
    }

    const root = ensureWorkObserver();
    if (!root) {
      hideAllPlates();
      return;
    }

    // Fast single-rect cull: skip per-plate layout queries completely while in Hero, Philosophy, or Footer
    const rootRect = root.getBoundingClientRect();
    if (rootRect.bottom < -220 || rootRect.top > viewportH + 220) {
      hideAllPlates();
      return;
    }

    if (slotsDirty) {
      slotsDirty = false;
      cachedSlots = Array.from(root.querySelectorAll<HTMLElement>('[data-v3-plate]'));
    }

    const planeZ = 0;
    const dist = Math.max(0.5, camera.position.z - planeZ);
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const visW = visH * camera.aspect;
    seen.clear();
    activeEntries.length = 0;
    let anyHovered = false;

    for (const el of cachedSlots) {
      const id = el.dataset.v3Plate;
      if (!id) continue;
      const entry = entries.get(id);
      if (!entry) continue;
      seen.add(id);

      const wantedSrc = el.dataset.v3PlateSrc;
      if (wantedSrc && wantedSrc !== entry.requestedSrc) {
        entry.requestedSrc = wantedSrc;
        loadTexture(wantedSrc, (ct) => applyTextureToEntry(entry, wantedSrc, ct));
      } else if (!entry.ready && entry.requestedSrc) {
        loadTexture(entry.requestedSrc, (ct) => applyTextureToEntry(entry, entry.requestedSrc, ct));
      }

      const rect = el.getBoundingClientRect();
      const inView =
        rect.width > 4 &&
        rect.height > 4 &&
        rect.bottom > -120 &&
        rect.top < viewportH + 120;

      if (!inView || !entry.ready) {
        entry.mesh.visible = false;
        continue;
      }

      if (el.dataset.v3Ready !== 'true') el.dataset.v3Ready = 'true';
      if (!entry.revealed && rect.top < viewportH * 0.98) entry.revealed = true;

      entry.mesh.visible = true;
      anyMeshVisible = true;
      activeEntries.push(entry);
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const worldX = camera.position.x + (cx / viewportW - 0.5) * visW;
      const worldY = camera.position.y - (cy / viewportH - 0.5) * visH;
      const worldW = (rect.width / viewportW) * visW;
      const worldH = (rect.height / viewportH) * visH;

      entry.mesh.position.set(worldX, worldY, planeZ);
      entry.mesh.scale.set(worldW, worldH, 1);

      const inside =
        pointerActive &&
        pointerClientX >= rect.left &&
        pointerClientX <= rect.right &&
        pointerClientY >= rect.top &&
        pointerClientY <= rect.bottom;

      entry.hoverTarget = inside ? 1 : 0;
      if (inside) {
        anyHovered = true;
        entry.hoverUvTarget.set(
          (pointerClientX - rect.left) / Math.max(1, rect.width),
          1 - (pointerClientY - rect.top) / Math.max(1, rect.height)
        );
      }

      const ease = Math.min(1, dt * 8.5);
      entry.uniforms.uReady.value = Math.min(1, entry.uniforms.uReady.value + dt * 5.2);

      const targetReveal = entry.revealed ? 1 : 0;
      entry.uniforms.uReveal.value += (targetReveal - entry.uniforms.uReveal.value) * Math.min(1, dt * 5.2);
      if (entry.revealed && entry.uniforms.uReveal.value > 0.992) {
        entry.uniforms.uReveal.value = 1;
      }

      // Advance GPU liquid-wave crossfade between frames
      if (entry.uniforms.uMix.value < 1) {
        entry.uniforms.uMix.value = Math.min(1, entry.uniforms.uMix.value + dt * 2.5);
      }
      const m = entry.uniforms.uMix.value;
      entry.uniforms.uMixWave.value = Math.sin(m * Math.PI);

      entry.uniforms.uHover.value += (entry.hoverTarget - entry.uniforms.uHover.value) * ease;
      entry.uniforms.uHoverUv.value.lerp(entry.hoverUvTarget, Math.min(1, dt * 11));

      const clampedVel =
        Math.abs(scrollVel) < 0.015
          ? 0
          : THREE.MathUtils.clamp(scrollVel * (isCoarse ? 1.35 : 1), -1.0, 1.0);
      entry.uniforms.uScrollVel.value += (clampedVel - entry.uniforms.uScrollVel.value) * Math.min(1, dt * 11);
      if (Math.abs(entry.uniforms.uScrollVel.value) < 0.004) entry.uniforms.uScrollVel.value = 0;

      const targetParallax = THREE.MathUtils.clamp((cy / viewportH - 0.5) * 2, -1, 1);
      entry.uniforms.uParallax.value += (targetParallax - entry.uniforms.uParallax.value) * Math.min(1, dt * 10);
      entry.uniforms.uPlaneAspect.value = rect.width / Math.max(1, rect.height);
      entry.uniforms.uTime.value = elapsed;
    }

    const dimRate = Math.min(1, dt * 7.5);
    for (const entry of activeEntries) {
      const targetDim = !isCoarse && anyHovered && entry.hoverTarget === 0 ? 1 : 0;
      entry.uniforms.uDim.value += (targetDim - entry.uniforms.uDim.value) * dimRate;
    }

    for (const [id, entry] of entries) {
      if (!seen.has(id)) entry.mesh.visible = false;
    }
    if (activeEntries.length === 0) anyMeshVisible = false;
  };

  return {
    group,
    sync,
    dispose() {
      disposed = true;
      preloadTimers.forEach((id) => window.clearTimeout(id));
      if (idlePreloadId !== null && winIdle.cancelIdleCallback) {
        winIdle.cancelIdleCallback(idlePreloadId);
      }
      mutationObs?.disconnect();
      pendingLoads.clear();
      sharedGeo.dispose();
      placeholderTex.dispose();
      for (const ct of textureCache.values()) ct.tex.dispose();
      textureCache.clear();
      for (const entry of entries.values()) entry.material.dispose();
      entries.clear();
    },
  };
}
