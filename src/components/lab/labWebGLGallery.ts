import * as THREE from 'three';

const PLATE_VERT = /* glsl */ `
  uniform float uScrollVel;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uTime;

  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Refined Lusion scroll-velocity parabolic bow (settles razor-flat at rest)
    float arch = sin(uv.x * 3.14159265);
    float velWarp = clamp(uScrollVel, -1.1, 1.1);
    pos.y += arch * velWarp * 0.032;
    pos.z += arch * abs(velWarp) * 0.055;

    // Cursor liquid-ripple wave across the hovered plate
    float dist = distance(uv, uHoverUv);
    float ripple = sin(dist * 16.0 - uTime * 5.2) * exp(-dist * 4.2) * uHover;
    pos.z += ripple * 0.055 + uHover * 0.04;

    vWave = ripple;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const PLATE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform float uReady;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uScrollVel;
  uniform float uPlaneAspect;
  uniform float uImgAspect;
  uniform float uOpacity;

  varying vec2 vUv;
  varying float vWave;

  vec2 coverUv(vec2 uv, float imgAspect, float planeAspect) {
    vec2 outUv = uv;
    if (imgAspect > planeAspect) {
      float s = planeAspect / imgAspect;
      outUv.x = (uv.x - 0.5) * s + 0.5;
    } else {
      float s = imgAspect / planeAspect;
      outUv.y = (uv.y - 0.5) * s + 0.5;
    }
    return outUv;
  }

  void main() {
    // Gentle hover zoom-in (1.0 -> 1.055) + liquid wave UV refraction
    float zoom = mix(1.0, 0.945, uHover);
    vec2 zoomedUv = (vUv - 0.5) * zoom + 0.5;
    vec2 rippleOffset = normalize(vUv - uHoverUv + vec2(0.0001)) * vWave * 0.014;
    vec2 uv = coverUv(zoomedUv + rippleOffset, uImgAspect, uPlaneAspect);

    // Subtle RGB edge dispersion strictly on active scroll motion or cursor ripple (0 at rest)
    float ca = min(abs(uScrollVel) * 0.0016 + abs(vWave) * 0.0055, 0.0075);
    float r = texture2D(uTex, clamp(uv + vec2(ca, 0.0), vec2(0.002), vec2(0.998))).r;
    float g = texture2D(uTex, clamp(uv, vec2(0.002), vec2(0.998))).g;
    float b = texture2D(uTex, clamp(uv - vec2(ca, 0.0), vec2(0.002), vec2(0.998))).b;
    vec3 col = vec3(r, g, b);

    // Glass highlight sweep centered near hovered cursor
    float spec = exp(-pow(distance(vUv, uHoverUv) * 2.4, 2.0)) * uHover * 0.14;
    col += vec3(1.0, 0.98, 0.95) * spec;

    // Crisp 1px architectural hairline frame + smooth rounded corners
    vec2 q = abs(vUv - 0.5) - vec2(0.478);
    float cornerDist = length(max(q, 0.0));
    float alphaMask = 1.0 - smoothstep(0.019, 0.023, cornerDist);

    float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float border = 1.0 - smoothstep(0.002, 0.0055, edge);
    col = mix(col, vec3(0.08, 0.08, 0.10), border * 0.25);

    gl_FragColor = vec4(col, alphaMask * uReady * uOpacity);
  }
`;

export interface WebGLGalleryItem {
  id: string;
  imageUrl: string;
}

interface PlateEntry {
  id: string;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  uniforms: {
    uTex: { value: THREE.Texture };
    uReady: { value: number };
    uHover: { value: number };
    uHoverUv: { value: THREE.Vector2 };
    uScrollVel: { value: number };
    uPlaneAspect: { value: number };
    uImgAspect: { value: number };
    uTime: { value: number };
    uOpacity: { value: number };
  };
  tex: THREE.Texture | null;
  ready: boolean;
  hoverTarget: number;
  hoverUvTarget: THREE.Vector2;
}

export interface LabWebGLGallery {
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

/**
 * DOM-synced WebGL Project Gallery:
 * Locks high-subdivision Three.js shader meshes 1:1 onto `[data-webgl-plate]` layout slots
 * every frame so project showcases bend with scroll velocity and ripple like liquid glass on hover.
 */
export function createLabWebGLGallery(
  items: WebGLGalleryItem[],
  isCoarse: boolean
): LabWebGLGallery {
  const group = new THREE.Group();
  const sharedGeo = new THREE.PlaneGeometry(1, 1, isCoarse ? 14 : 24, isCoarse ? 10 : 18);

  const placeholderData = new Uint8Array([22, 22, 26, 255]);
  const placeholderTex = new THREE.DataTexture(placeholderData, 1, 1);
  placeholderTex.colorSpace = THREE.SRGBColorSpace;
  placeholderTex.needsUpdate = true;

  const loader = new THREE.TextureLoader();
  const entries = new Map<string, PlateEntry>();
  let disposed = false;

  for (const item of items) {
    if (!item.imageUrl) continue;
    const uniforms = {
      uTex: { value: placeholderTex as THREE.Texture },
      uReady: { value: 0 },
      uHover: { value: 0 },
      uHoverUv: { value: new THREE.Vector2(0.5, 0.5) },
      uScrollVel: { value: 0 },
      uPlaneAspect: { value: 16 / 10 },
      uImgAspect: { value: 16 / 10 },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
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
      id: item.id,
      mesh,
      material,
      uniforms,
      tex: null,
      ready: false,
      hoverTarget: 0,
      hoverUvTarget: new THREE.Vector2(0.5, 0.5),
    };
    entries.set(item.id, entry);

    loader.load(item.imageUrl, (tex) => {
      if (disposed) {
        tex.dispose();
        return;
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      const img = tex.image as { width?: number; height?: number } | undefined;
      if (img?.width && img?.height) {
        entry.uniforms.uImgAspect.value = img.width / img.height;
      }
      entry.tex = tex;
      entry.uniforms.uTex.value = tex;
      entry.ready = true;
    });
  }

  let cachedSlots: HTMLElement[] = [];
  let lastDomScanAt = 0;

  const sync: LabWebGLGallery['sync'] = ({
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
    if (cachedSlots.length === 0 || now - lastDomScanAt > 600) {
      lastDomScanAt = now;
      cachedSlots = Array.from(document.querySelectorAll<HTMLElement>('[data-webgl-plate]'));
    }

    // Compute world-space viewport extents at plane depth z = 0
    const planeZ = 0;
    const dist = Math.max(0.5, camera.position.z - planeZ);
    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * dist;
    const visW = visH * camera.aspect;

    const seen = new Set<string>();

    for (const el of cachedSlots) {
      const id = el.dataset.webglPlate;
      if (!id) continue;
      const entry = entries.get(id);
      if (!entry) continue;
      seen.add(id);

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

      if (el.dataset.webglReady !== 'true') {
        el.dataset.webglReady = 'true';
      }

      entry.mesh.visible = true;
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
        entry.hoverUvTarget.set(
          (pointerClientX - rect.left) / Math.max(1, rect.width),
          1 - (pointerClientY - rect.top) / Math.max(1, rect.height)
        );
      }

      const ease = Math.min(1, dt * 8.5);
      entry.uniforms.uReady.value = Math.min(1, entry.uniforms.uReady.value + dt * 5.0);
      entry.uniforms.uHover.value += (entry.hoverTarget - entry.uniforms.uHover.value) * ease;
      entry.uniforms.uHoverUv.value.lerp(entry.hoverUvTarget, Math.min(1, dt * 11));
      const clampedVel = Math.abs(scrollVel) < 0.015 ? 0 : THREE.MathUtils.clamp(scrollVel, -1.2, 1.2);
      entry.uniforms.uScrollVel.value += (clampedVel - entry.uniforms.uScrollVel.value) * Math.min(1, dt * 11);
      if (Math.abs(entry.uniforms.uScrollVel.value) < 0.004) entry.uniforms.uScrollVel.value = 0;
      entry.uniforms.uPlaneAspect.value = rect.width / Math.max(1, rect.height);
      entry.uniforms.uTime.value = elapsed;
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
      sharedGeo.dispose();
      placeholderTex.dispose();
      for (const entry of entries.values()) {
        entry.material.dispose();
        entry.tex?.dispose();
      }
      entries.clear();
    },
  };
}
