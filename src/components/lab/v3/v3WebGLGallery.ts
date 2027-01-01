import * as THREE from 'three';

const PLATE_VERT = /* glsl */ `
  uniform float uScrollVel;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uTime;
  uniform float uMixWave;
  uniform float uReveal;

  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Smooth scroll-velocity parabolic bow (settles 100% razor-flat on rest)
    float arch = sin(uv.x * 3.14159265);
    float velWarp = clamp(uScrollVel, -0.95, 0.95);
    pos.y += arch * velWarp * 0.032;
    pos.z += arch * abs(velWarp) * 0.055;

    // Tactile cursor-reactive 3D plane tilt + concentric liquid wave ripple on hover
    vec2 centeredHover = (uHoverUv - 0.5) * 2.0;
    vec2 localPt = uv - 0.5;
    float tiltZ = (localPt.x * centeredHover.x + localPt.y * centeredHover.y) * 0.068 * uHover;
    float dist = distance(uv, uHoverUv);
    float ripple = sin(dist * 17.0 - uTime * 5.6) * exp(-dist * 4.2) * uHover;

    // Liquid swell during gallery frame crossfade & subtle entrance settle
    float swapSwell = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265) * uMixWave * 0.075;
    float introWave = (1.0 - uReveal) * sin(uv.x * 3.14159265) * 0.04;
    pos.z += ripple * 0.058 + tiltZ + uHover * 0.04 + swapSwell + introWave;

    vWave = ripple + uMixWave * 0.38;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PLATE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform sampler2D uTexPrev;
  uniform float uMix;
  uniform float uMixWave;
  uniform float uReady;
  uniform float uReveal;
  uniform float uHover;
  uniform float uDim;
  uniform vec2 uHoverUv;
  uniform float uScrollVel;
  uniform float uParallax;
  uniform float uPlaneAspect;
  uniform float uImgAspect;
  uniform float uPrevImgAspect;

  varying vec2 vUv;
  varying float vWave;

  // Upper-weighted cover mapping so web app screenshots frame hero headers cleanly
  vec2 coverUv(vec2 uv, float imgAspect, float planeAspect) {
    vec2 outUv = uv;
    if (imgAspect > planeAspect) {
      float s = planeAspect / imgAspect;
      outUv.x = (uv.x - 0.5) * s + 0.5;
    } else {
      float s = imgAspect / planeAspect;
      float anchorY = 0.85;
      float minY = 0.0;
      float maxY = 1.0 - s;
      float offset = clamp(anchorY * (1.0 - s), minY, maxY);
      outUv.y = uv.y * s + offset;
    }
    return outUv;
  }

  vec3 sampleChromatic(sampler2D tex, vec2 uv, float ca) {
    float r = texture2D(tex, clamp(uv + vec2(ca, 0.0), vec2(0.002), vec2(0.998))).r;
    float g = texture2D(tex, clamp(uv, vec2(0.002), vec2(0.998))).g;
    float b = texture2D(tex, clamp(uv - vec2(ca, 0.0), vec2(0.002), vec2(0.998))).b;
    return vec3(r, g, b);
  }

  void main() {
    float introZoom = mix(0.89, 1.0, uReveal);
    float zoom = mix(0.96, 0.905, uHover) * introZoom;
    vec2 zoomedUv = (vUv - 0.5) * zoom + 0.5;
    zoomedUv.y += clamp(uParallax, -1.0, 1.0) * 0.024;

    vec2 rippleDir = normalize(vUv - uHoverUv + vec2(0.0001));
    vec2 swapDisp = vec2(
      sin(vUv.y * 9.0 + uMix * 6.28318) * 0.016,
      cos(vUv.x * 7.5 - uMix * 6.28318) * 0.012
    ) * uMixWave;
    vec2 warpedUv = zoomedUv + rippleDir * vWave * 0.011 + swapDisp;

    vec2 uvCur = coverUv(warpedUv, uImgAspect, uPlaneAspect);
    float ca = min(abs(uScrollVel) * 0.0014 + abs(vWave) * 0.0052 + uMixWave * 0.004, 0.008);
    vec3 col = sampleChromatic(uTex, uvCur, ca);

    if (uMix < 0.999) {
      vec2 uvPrev = coverUv(warpedUv - swapDisp * 0.65, uPrevImgAspect, uPlaneAspect);
      vec3 prevCol = sampleChromatic(uTexPrev, uvPrev, ca);
      float wipeEdge = smoothstep(
        clamp(uMix * 1.24 - 0.12, 0.0, 1.0) - 0.16,
        clamp(uMix * 1.24 - 0.12, 0.0, 1.0) + 0.16,
        vUv.x + sin(vUv.y * 5.0) * 0.06
      );
      float blend = mix(uMix, 1.0 - wipeEdge, 0.42);
      col = mix(prevCol, col, clamp(blend, 0.0, 1.0));
    }

    // Studio glass sheen centered on hovered cursor
    float spec = exp(-pow(distance(vUv, uHoverUv) * 2.4, 2.0)) * uHover * 0.13;
    col += vec3(1.0, 0.985, 0.96) * spec;

    // Synchronized spotlight focus: softly veil sibling plates when another plate is focused
    if (uDim > 0.001) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 muted = mix(col, vec3(lum), uDim * 0.28);
      col = mix(muted, vec3(0.925, 0.918, 0.894), uDim * 0.26);
    }

    // Subtle entrance curtain unmask from bottom-up + rounded architectural mask
    float revealEdge = smoothstep(
      clamp(1.0 - uReveal * 1.18, -0.18, 1.0),
      clamp(1.0 - uReveal * 1.18, -0.18, 1.0) + 0.16,
      vUv.y
    );
    float revealAlpha = mix(revealEdge, 1.0, smoothstep(0.86, 1.0, uReveal));

    // Aspect-corrected architectural rounded-box SDF (zero horizontal side inset, circular corners)
    vec2 halfSize = vec2(uPlaneAspect * 0.5, 0.5);
    vec2 pBox = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
    float cornerR = 0.026;
    vec2 q = abs(pBox) - (halfSize - vec2(cornerR));
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cornerR;
    float alphaMask = 1.0 - smoothstep(-0.0022, 0.0022, sdf);

    float border = smoothstep(-0.0055, -0.001, sdf) * alphaMask;
    col = mix(col, vec3(0.08, 0.08, 0.10), border * 0.22);

    gl_FragColor = vec4(col, alphaMask * uReady * revealAlpha);
  }
`;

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

  for (const item of items) {
    if (!item.imageUrl) continue;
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

    loadTexture(item.imageUrl, (ct) => applyTextureToEntry(entry, item.imageUrl, ct));
  }

  let cachedSlots: HTMLElement[] = [];
  let lastDomScanAt = 0;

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
      for (const entry of entries.values()) entry.mesh.visible = false;
      return;
    }

    const now = performance.now();
    const staleDom =
      cachedSlots.length === 0 ||
      !cachedSlots.every((el) => el.isConnected) ||
      now - lastDomScanAt > 120;
    if (staleDom) {
      lastDomScanAt = now;
      cachedSlots = Array.from(document.querySelectorAll<HTMLElement>('[data-v3-plate]'));
    }

    const planeZ = 0;
    const dist = Math.max(0.5, camera.position.z - planeZ);
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const visW = visH * camera.aspect;
    const seen = new Set<string>();
    const activeEntries: PlateEntry[] = [];
    let anyHovered = false;

    for (const el of cachedSlots) {
      const id = el.dataset.v3Plate;
      if (!id) continue;
      const entry = entries.get(id);
      if (!entry) continue;
      seen.add(id);

      // Support live gallery frame switching directly on the WebGL plate
      const wantedSrc = el.dataset.v3PlateSrc;
      if (wantedSrc && wantedSrc !== entry.requestedSrc) {
        entry.requestedSrc = wantedSrc;
        loadTexture(wantedSrc, (ct) => applyTextureToEntry(entry, wantedSrc, ct));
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

      // Trigger smooth aperture reveal once the plate enters the viewport
      if (!entry.revealed && rect.top < viewportH * 0.98) {
        entry.revealed = true;
      }

      entry.mesh.visible = true;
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
  };

  return {
    group,
    sync,
    dispose() {
      disposed = true;
      pendingLoads.clear();
      sharedGeo.dispose();
      placeholderTex.dispose();
      for (const ct of textureCache.values()) {
        ct.tex.dispose();
      }
      textureCache.clear();
      for (const entry of entries.values()) {
        entry.material.dispose();
      }
      entries.clear();
    },
  };
}
