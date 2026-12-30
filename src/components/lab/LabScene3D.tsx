import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import {
  DUST_FRAGMENT,
  DUST_VERTEX,
  MEDIA_FRAGMENT,
  MEDIA_VERTEX,
  SCULPTURE_FRAGMENT,
  SCULPTURE_VERTEX,
} from './labShaders';

export interface LabHoverMediaState {
  imageUrl: string | null;
  moodHex: string;
  active: boolean;
}

export interface LabScene3DProps {
  active: boolean;
  scrollMetricsRef: RefObject<LabScrollMetrics>;
  hoverMediaRef: RefObject<LabHoverMediaState>;
}

interface CameraKeyframe {
  p: number;
  cam: [number, number, number];
  look: [number, number, number];
  mesh: [number, number, number];
  scale: number;
}

const DESKTOP_KEYS: readonly CameraKeyframe[] = [
  { p: 0.0, cam: [0.0, 0.15, 5.4], look: [0.15, 0.0, 0.0], mesh: [1.28, -0.05, -0.35], scale: 1.05 },
  { p: 0.28, cam: [-0.75, 0.25, 6.2], look: [0.0, -0.1, 0.0], mesh: [-1.45, 0.12, -1.2], scale: 0.92 },
  { p: 0.6, cam: [0.55, -0.45, 5.2], look: [0.0, 0.05, 0.0], mesh: [1.35, -0.22, -0.65], scale: 1.12 },
  { p: 0.84, cam: [0.0, 0.28, 4.9], look: [0.0, 0.0, 0.0], mesh: [0.0, 0.1, -0.45], scale: 1.18 },
  { p: 1.0, cam: [0.0, 0.05, 4.55], look: [0.0, -0.05, 0.0], mesh: [0.0, 0.02, -0.25], scale: 1.24 },
];

const MOBILE_KEYS: readonly CameraKeyframe[] = [
  { p: 0.0, cam: [0.0, 0.1, 6.6], look: [0.0, 0.0, 0.0], mesh: [0.22, 0.35, -0.5], scale: 0.88 },
  { p: 0.35, cam: [0.0, 0.15, 7.1], look: [0.0, 0.0, 0.0], mesh: [-0.35, 0.1, -1.1], scale: 0.82 },
  { p: 0.72, cam: [0.0, -0.25, 6.4], look: [0.0, 0.0, 0.0], mesh: [0.28, -0.15, -0.8], scale: 0.9 },
  { p: 1.0, cam: [0.0, 0.05, 5.8], look: [0.0, 0.0, 0.0], mesh: [0.0, 0.05, -0.5], scale: 0.96 },
];

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function sampleKeys(keys: readonly CameraKeyframe[], progress: number) {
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
  // Smoothstep for gentle chapter arrivals
  const t = raw * raw * (3 - 2 * raw);
  return {
    camX: lerp(a.cam[0], b.cam[0], t),
    camY: lerp(a.cam[1], b.cam[1], t),
    camZ: lerp(a.cam[2], b.cam[2], t),
    lookX: lerp(a.look[0], b.look[0], t),
    lookY: lerp(a.look[1], b.look[1], t),
    lookZ: lerp(a.look[2], b.look[2], t),
    meshX: lerp(a.mesh[0], b.mesh[0], t),
    meshY: lerp(a.mesh[1], b.mesh[1], t),
    meshZ: lerp(a.mesh[2], b.mesh[2], t),
    scale: lerp(a.scale, b.scale, t),
  };
}

function createPlaceholderTexture(): THREE.DataTexture {
  const data = new Uint8Array([14, 14, 18, 255]);
  const tex = new THREE.DataTexture(data, 1, 1);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function LabScene3D({
  active,
  scrollMetricsRef,
  hoverMediaRef,
}: LabScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!active || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isCoarsePointer,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dprCap = isCoarsePointer ? 1.35 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      (host.clientWidth || window.innerWidth) / Math.max(1, host.clientHeight || window.innerHeight),
      0.1,
      40
    );
    camera.position.set(0, 0.15, 5.4);

    // 1. Reactive Liquid-Obsidian Sculptural Centerpiece
    const sculptureGeo = new THREE.TorusKnotGeometry(
      1.18,
      0.33,
      isCoarsePointer ? 96 : 180,
      isCoarsePointer ? 22 : 44,
      2,
      3
    );

    const moodColor = new THREE.Color('#FF4D1C');
    const targetMoodColor = new THREE.Color('#FF4D1C');

    const sculptureUniforms = {
      uTime: { value: 0 },
      uScrollProgress: { value: 0 },
      uScrollVel: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uHoverActive: { value: 0 },
      uMoodColor: { value: moodColor },
    };

    const sculptureMat = new THREE.ShaderMaterial({
      vertexShader: SCULPTURE_VERTEX,
      fragmentShader: SCULPTURE_FRAGMENT,
      uniforms: sculptureUniforms,
    });
    const sculptureMesh = new THREE.Mesh(sculptureGeo, sculptureMat);
    scene.add(sculptureMesh);

    // 2. Sparse Architectural Depth Dust Field
    const dustCount = isCoarsePointer ? 55 : 130;
    const dustPositions = new Float32Array(dustCount * 3);
    const dustScales = new Float32Array(dustCount);
    const dustPhases = new Float32Array(dustCount);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 14;
      dustPositions[i * 3 + 1] = (Math.random() - 0.5) * 9;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 9 - 2.2;
      dustScales[i] = 0.7 + Math.random() * 1.4;
      dustPhases[i] = Math.random() * Math.PI * 2;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    dustGeo.setAttribute('aScale', new THREE.BufferAttribute(dustScales, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhases, 1));

    const dustUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    };
    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERTEX,
      fragmentShader: DUST_FRAGMENT,
      uniforms: dustUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // 3. Cursor-Tracked 3D Velocity-Warped Project Hover Plane (Desktop only)
    const fallbackTex = createPlaceholderTexture();
    const planeWidth = 1.58;
    const planeHeight = 0.99;
    const mediaGeo = new THREE.PlaneGeometry(planeWidth, planeHeight, 28, 18);
    const mediaUniforms = {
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
    const mediaMat = new THREE.ShaderMaterial({
      vertexShader: MEDIA_VERTEX,
      fragmentShader: MEDIA_FRAGMENT,
      uniforms: mediaUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mediaMesh = new THREE.Mesh(mediaGeo, mediaMat);
    mediaMesh.renderOrder = 10;
    mediaMesh.visible = false;
    if (!isCoarsePointer) {
      scene.add(mediaMesh);
    }

    const textureLoader = new THREE.TextureLoader();
    const textureCache = new Map<string, { tex: THREE.Texture; aspect: number }>();
    let activeMediaUrl: string | null = null;
    let disposed = false;

    const loadMediaTexture = (url: string) => {
      const cached = textureCache.get(url);
      if (cached) {
        mediaUniforms.uTexPrev.value = mediaUniforms.uTexCurrent.value;
        mediaUniforms.uPrevAspect.value = mediaUniforms.uCurrentAspect.value;
        mediaUniforms.uTexCurrent.value = cached.tex;
        mediaUniforms.uCurrentAspect.value = cached.aspect;
        mediaUniforms.uMix.value = 0;
        return;
      }

      textureLoader.load(url, (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        const img = tex.image as { width?: number; height?: number } | undefined;
        const aspect =
          img && img.width && img.height ? img.width / img.height : 16 / 10;
        textureCache.set(url, { tex, aspect });

        if (activeMediaUrl === url) {
          mediaUniforms.uTexPrev.value = mediaUniforms.uTexCurrent.value;
          mediaUniforms.uPrevAspect.value = mediaUniforms.uCurrentAspect.value;
          mediaUniforms.uTexCurrent.value = tex;
          mediaUniforms.uCurrentAspect.value = aspect;
          mediaUniforms.uMix.value = 0;
        }
      });
    };

    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const mediaPos = new THREE.Vector2(0, 0);
    const mediaVel = new THREE.Vector2(0, 0);
    const lookTarget = new THREE.Vector3(0, 0, 0);
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerTarget.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
    };

    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      renderer.setSize(w, h);
      dustUniforms.uPixelRatio.value = renderer.getPixelRatio();
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        elapsed += prefersReduced ? dt * 0.2 : dt;

        const scroll = scrollMetricsRef.current;
        const progress = scroll ? scroll.progress : 0;
        const scrollVel = scroll ? scroll.velocity : 0;

        const hover = hoverMediaRef.current;
        const isHoveringMedia = Boolean(!isCoarsePointer && hover?.active && hover.imageUrl);

        if (hover?.moodHex) {
          targetMoodColor.set(hover.moodHex);
        }
        moodColor.lerp(targetMoodColor, Math.min(1, dt * 4.5));

        pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 6.5));

        // Choreographed 3D camera + sculpture travel tied to scroll progress
        const isPortrait = camera.aspect < 0.92;
        const pose = sampleKeys(isPortrait ? MOBILE_KEYS : DESKTOP_KEYS, progress);

        const camX = pose.camX + pointerSmooth.x * 0.36;
        const camY = pose.camY + pointerSmooth.y * 0.24;
        camera.position.x = lerp(camera.position.x, camX, Math.min(1, dt * 5.2));
        camera.position.y = lerp(camera.position.y, camY, Math.min(1, dt * 5.2));
        camera.position.z = lerp(camera.position.z, pose.camZ, Math.min(1, dt * 5.2));

        lookTarget.set(pose.lookX, pose.lookY, pose.lookZ);
        camera.lookAt(lookTarget);

        sculptureMesh.position.x = lerp(sculptureMesh.position.x, pose.meshX, Math.min(1, dt * 4.5));
        sculptureMesh.position.y = lerp(sculptureMesh.position.y, pose.meshY, Math.min(1, dt * 4.5));
        sculptureMesh.position.z = lerp(sculptureMesh.position.z, pose.meshZ, Math.min(1, dt * 4.5));

        const s = lerp(sculptureMesh.scale.x, pose.scale, Math.min(1, dt * 4.5));
        sculptureMesh.scale.setScalar(s);

        sculptureMesh.rotation.y = elapsed * 0.22 + progress * Math.PI * 1.65 + pointerSmooth.x * 0.35;
        sculptureMesh.rotation.x = Math.sin(elapsed * 0.16) * 0.24 + progress * 0.85 - pointerSmooth.y * 0.28;
        sculptureMesh.rotation.z = Math.cos(elapsed * 0.12) * 0.12;

        sculptureUniforms.uTime.value = elapsed;
        sculptureUniforms.uScrollProgress.value = progress;
        sculptureUniforms.uScrollVel.value = lerp(
          sculptureUniforms.uScrollVel.value,
          scrollVel * 0.85,
          Math.min(1, dt * 7)
        );
        sculptureUniforms.uPointer.value.copy(pointerSmooth);
        sculptureUniforms.uHoverActive.value = lerp(
          sculptureUniforms.uHoverActive.value,
          isHoveringMedia ? 1 : 0,
          Math.min(1, dt * 6.5)
        );

        dustUniforms.uTime.value = elapsed;
        dustPoints.rotation.y = elapsed * 0.018 + progress * 0.35;

        // Update 3D velocity-warped project preview plane
        if (!isCoarsePointer) {
          if (isHoveringMedia && hover?.imageUrl && hover.imageUrl !== activeMediaUrl) {
            activeMediaUrl = hover.imageUrl;
            loadMediaTexture(hover.imageUrl);
          }

          const targetOpacity = isHoveringMedia ? 1 : 0;
          mediaUniforms.uOpacity.value = lerp(
            mediaUniforms.uOpacity.value,
            targetOpacity,
            Math.min(1, dt * (isHoveringMedia ? 9.5 : 11.5))
          );
          mediaUniforms.uMix.value = Math.min(1, mediaUniforms.uMix.value + dt * 5.2);
          mediaUniforms.uTime.value = elapsed;

          if (mediaUniforms.uOpacity.value > 0.01) {
            mediaMesh.visible = true;
            // Project NDC pointer into world plane in front of the camera
            const distFromCam = 3.2;
            const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
            const halfW = halfH * camera.aspect;
            const targetLocalX = Math.max(
              -halfW * 0.62,
              Math.min(halfW * 0.62, pointerTarget.x * halfW * 0.78 + 0.52)
            );
            const targetLocalY = Math.max(
              -halfH * 0.56,
              Math.min(halfH * 0.56, pointerTarget.y * halfH * 0.76)
            );

            const prevX = mediaPos.x;
            const prevY = mediaPos.y;
            const follow = Math.min(1, dt * 8.5);
            mediaPos.x = lerp(mediaPos.x, targetLocalX, follow);
            mediaPos.y = lerp(mediaPos.y, targetLocalY, follow);

            const vx = (mediaPos.x - prevX) / Math.max(0.008, dt);
            const vy = (mediaPos.y - prevY) / Math.max(0.008, dt);
            mediaVel.x = lerp(mediaVel.x, THREE.MathUtils.clamp(vx * 0.14, -1.2, 1.2), Math.min(1, dt * 10));
            mediaVel.y = lerp(mediaVel.y, THREE.MathUtils.clamp(vy * 0.14, -1.2, 1.2), Math.min(1, dt * 10));
            mediaUniforms.uVelocity.value.copy(mediaVel);

            // Place mediaMesh smoothly in camera space so it always frames cleanly
            camForward.set(0, 0, -1).applyQuaternion(camera.quaternion);
            camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
            camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);

            mediaMesh.position
              .copy(camera.position)
              .addScaledVector(camForward, distFromCam)
              .addScaledVector(camRight, mediaPos.x)
              .addScaledVector(camUp, mediaPos.y);

            mediaMesh.quaternion.copy(camera.quaternion);
            mediaMesh.rotateY(mediaVel.x * 0.18);
            mediaMesh.rotateX(-mediaVel.y * 0.15);
            mediaMesh.rotateZ(-mediaVel.x * 0.06);
          } else {
            mediaMesh.visible = false;
          }
        }

        renderer.render(scene, camera);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);

      sculptureGeo.dispose();
      sculptureMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      mediaGeo.dispose();
      mediaMat.dispose();
      fallbackTex.dispose();
      for (const entry of textureCache.values()) {
        entry.tex.dispose();
      }
      textureCache.clear();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [active, hoverMediaRef, scrollMetricsRef]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
