import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import {
  attachWebGLContextGuard,
  createResilientWebGLRenderer,
  useWebGLRecovery,
} from '../webglLifecycle';
import { createV3FluidSim, type V3FluidSim } from './v3FluidSim';
import { createV3PostFX, type V3PostFX } from './v3PostFX';
import { createV3PhysicsCluster, type V3PhysicsMode } from './v3PhysicsCluster';
import { createV3WebGLGallery, type V3GalleryItem } from './v3WebGLGallery';

export interface V3ScrollState {
  progress: number;
  velocity: number;
  darkness: number; // 0 = Alabaster light, 1 = Pitch Obsidian darkroom
  cobalt: number;   // 0..1 Electric Cobalt footer takeover
  workWeight: number;
  manifestoProgress: number;
}

export interface V3SceneInteraction {
  blastNonce: number;
  blastNdcX: number;
  blastNdcY: number;
  blastPower: number;
  touchActive: boolean;
  touchNdcX: number;
  touchNdcY: number;
  touchUvX: number;
  touchUvY: number;
  touchMovedAt: number;
}

export interface V3Scene3DProps {
  active: boolean;
  paused?: boolean;
  physicsMode: V3PhysicsMode;
  galleryItems: V3GalleryItem[];
  scrollStateRef: RefObject<V3ScrollState>;
  interactionRef: RefObject<V3SceneInteraction>;
  onCollisionBump?: () => void;
}

const LIGHT_BG = new THREE.Color('#ECEAE4');
const DARK_BG = new THREE.Color('#050508');
const COBALT_BG = new THREE.Color('#1332E6');
const ZERO_VEC2 = new THREE.Vector2(0, 0);

export function V3Scene3D({
  active,
  paused = false,
  physicsMode,
  galleryItems,
  scrollStateRef,
  interactionRef,
  onCollisionBump,
}: V3Scene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const itemsRef = useRef(galleryItems);
  itemsRef.current = galleryItems;
  const modeRef = useRef(physicsMode);
  modeRef.current = physicsMode;
  const onBumpRef = useRef(onCollisionBump);
  onBumpRef.current = onCollisionBump;
  const { contextEpoch, scheduleRetry, scheduleBackoffRetry, markHealthyFrame, clearRetry } =
    useWebGLRecovery();

  useEffect(() => {
    const host = hostRef.current;
    if (!active || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarse = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let disposed = false;

    const renderer = createResilientWebGLRenderer({
      antialias: !isCoarse,
      alpha: false,
      powerPreference: 'high-performance',
    });
    if (!renderer) {
      scheduleBackoffRetry();
      return () => {
        disposed = true;
        clearRetry();
      };
    }

    const dprCap = isCoarse ? 1.35 : 1.75;
    const initW = Math.max(1, host.clientWidth || window.innerWidth);
    const initH = Math.max(1, host.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const initScroll = scrollStateRef.current;
    let smoothDarkness = initScroll ? initScroll.darkness : 0;
    let smoothCobalt = initScroll ? initScroll.cobalt : 0;
    let smoothWork = initScroll ? initScroll.workWeight : 0;

    const scene = new THREE.Scene();
    const initDarkVis = 1 - Math.pow(1 - Math.max(0, Math.min(1, smoothDarkness)), 2.4);
    const initCobaltVis = Math.pow(Math.max(0, Math.min(1, smoothCobalt)), 1.25);
    const bgColor = LIGHT_BG.clone().lerp(DARK_BG, initDarkVis).lerp(COBALT_BG, initCobaltVis);
    scene.background = bgColor;

    const camera = new THREE.PerspectiveCamera(40, initW / Math.max(1, initH), 0.1, 40);
    camera.position.set(0, 0, isCoarse ? 8.3 : 6.7);

    const physics = createV3PhysicsCluster(renderer, isCoarse);
    if (physics.envTexture) scene.environment = physics.envTexture;
    scene.add(physics.group);

    const gallery = createV3WebGLGallery(itemsRef.current, isCoarse);
    scene.add(gallery.group);

    let fluid: V3FluidSim | null = null;
    try {
      fluid = createV3FluidSim(renderer, isCoarse);
    } catch {
      fluid = null;
    }

    let postFX: V3PostFX | null = null;
    if (fluid) {
      try {
        postFX = createV3PostFX(renderer, scene, camera, initW, initH, isCoarse);
        postFX.setFluidTexture(fluid.texture);
      } catch {
        postFX = null;
      }
    }

    let lastTime = performance.now();
    const contextGuard = attachWebGLContextGuard(renderer, {
      onRecover: () => {
        if (!disposed) scheduleRetry();
      },
      onVisible: () => {
        lastTime = performance.now();
      },
    });

    const pointerNdc = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const tiltTarget = new THREE.Vector2(0, 0);
    const tiltSmooth = new THREE.Vector2(0, 0);
    const pointerUv = new THREE.Vector2(0.5, 0.5);
    const prevPointerUv = new THREE.Vector2(0.5, 0.5);
    const pointerVel = new THREE.Vector2(0, 0);
    let pointerClientX = -9999;
    let pointerClientY = -9999;
    let pointerActive = false;
    let lastMoveAt = 0;

    const onPointerMove = (e: PointerEvent) => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerClientX = e.clientX;
      pointerClientY = e.clientY;
      pointerActive = true;
      lastMoveAt = performance.now();
      pointerNdc.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
      pointerUv.set(e.clientX / w, 1 - e.clientY / h);
    };

    const onDeviceOrientation = (e: DeviceOrientationEvent) => {
      if (prefersReduced || !isCoarse) return;
      if (typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      tiltTarget.set(
        THREE.MathUtils.clamp(e.gamma / 38, -1, 1),
        THREE.MathUtils.clamp((e.beta - 42) / 38, -1, 1)
      );
    };

    const onPointerLeave = () => {
      pointerActive = false;
    };

    let cachedW = initW;
    let cachedH = initH;
    let needsStaticRender = false;

    const onResize = () => {
      if (!host || contextGuard.isLost()) return;
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      if (w < 2 || h < 2) return;
      cachedW = w;
      cachedH = h;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      postFX?.resize(w, h, dpr);
      if (pausedRef.current) needsStaticRender = true;
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(host);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    if (isCoarse && !prefersReduced) {
      window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
    }

    let lastBlastNonce = interactionRef.current?.blastNonce ?? 0;
    let lastBumpAt = 0;
    let smoothVel = 0;
    const blastRay = new THREE.Vector3();
    const blastOrigin = new THREE.Vector3();

    let rafId = 0;
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (pausedRef.current) {
        if (needsStaticRender && !document.hidden && contextGuard.checkAlive()) {
          needsStaticRender = false;
          if (postFX) postFX.composer.render();
          else renderer.render(scene, camera);
        }
        rafId = window.requestAnimationFrame(animate);
        return;
      }

      if (!document.hidden && contextGuard.checkAlive()) {
        elapsed += prefersReduced ? dt * 0.25 : dt;

        const s = scrollStateRef.current;
        const targetDarkness = s ? s.darkness : 0;
        const targetCobalt = s ? s.cobalt : 0;
        const targetWork = s ? s.workWeight : 0;
        const rawVel = s ? s.velocity : 0;

        const blendRate = Math.min(1, dt * 8.5);
        smoothDarkness += (targetDarkness - smoothDarkness) * blendRate;
        smoothCobalt += (targetCobalt - smoothCobalt) * blendRate;
        smoothWork += (targetWork - smoothWork) * blendRate;
        smoothVel += (rawVel - smoothVel) * Math.min(1, dt * 8.0);

        // Perceptually uniform sRGB-compensated blend so Alabaster plunges cleanly into true pitch obsidian (zero muddy mid-gray linger)
        const darkVisual = 1 - Math.pow(1 - Math.max(0, Math.min(1, smoothDarkness)), 2.4);
        const cobaltVisual = Math.pow(Math.max(0, Math.min(1, smoothCobalt)), 1.25);
        bgColor.copy(LIGHT_BG).lerp(DARK_BG, darkVisual).lerp(COBALT_BG, cobaltVisual);
        renderer.toneMappingExposure =
          THREE.MathUtils.lerp(1.05, 1.12, smoothDarkness) + smoothCobalt * 0.06;

        const isMobileView = camera.aspect < 0.92;
        const inter = interactionRef.current;
        if (inter?.touchActive && now - inter.touchMovedAt < 220) {
          pointerActive = true;
          lastMoveAt = inter.touchMovedAt;
          pointerNdc.set(inter.touchNdcX, inter.touchNdcY);
          pointerUv.set(inter.touchUvX, inter.touchUvY);
        }

        pointerSmooth.lerp(pointerActive ? pointerNdc : ZERO_VEC2, Math.min(1, dt * 6));
        tiltSmooth.lerp(tiltTarget, Math.min(1, dt * 4.5));
        const baseZ = camera.aspect < 0.62 ? 8.85 : isMobileView ? 8.15 : 6.7;
        // Lock camera strictly orthogonal during Work archive so DOM-synced WebGL plates align pixel-for-pixel
        const camParallax = Math.max(0, 1 - smoothWork * 1.35);
        camera.position.x = THREE.MathUtils.lerp(
          camera.position.x,
          (pointerSmooth.x * 0.26 + tiltSmooth.x * 0.34) * camParallax,
          Math.min(1, dt * 6.5)
        );
        camera.position.y = THREE.MathUtils.lerp(
          camera.position.y,
          (pointerSmooth.y * 0.16 - tiltSmooth.y * 0.24) * camParallax,
          Math.min(1, dt * 6.5)
        );
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseZ, Math.min(1, dt * 5.0));
        camera.lookAt(0, 0, 0);

        const recentlyMoved = pointerActive && now - lastMoveAt < 180;
        const dxUv = recentlyMoved ? pointerUv.x - prevPointerUv.x : 0;
        const dyUv = recentlyMoved ? pointerUv.y - prevPointerUv.y : 0;
        prevPointerUv.copy(pointerUv);
        pointerVel.set(dxUv / Math.max(0.008, dt), dyUv / Math.max(0.008, dt)).clampLength(0, 4.2);

        if (inter && inter.blastNonce !== lastBlastNonce) {
          lastBlastNonce = inter.blastNonce;
          fluid?.pulse((inter.blastNdcX + 1) * 0.5, (inter.blastNdcY + 1) * 0.5);
          blastRay
            .set(inter.blastNdcX, inter.blastNdcY, 0.5)
            .unproject(camera)
            .sub(camera.position)
            .normalize();
          const tPlane = (-0.5 - camera.position.z) / Math.min(-0.001, blastRay.z);
          blastOrigin.copy(camera.position).addScaledVector(blastRay, THREE.MathUtils.clamp(tPlane, 2, 14));
          physics.blast(blastOrigin, inter.blastPower || 1);
        }

        if (!prefersReduced && fluid?.supported) {
          fluid.update(
            renderer,
            pointerUv.x,
            pointerUv.y,
            dxUv * 1.45,
            dyUv * 1.45 + THREE.MathUtils.clamp(smoothVel * 0.0035, -0.018, 0.018),
            camera.aspect
          );
        }

        const bump = physics.update({
          dt,
          elapsed,
          darkness: smoothDarkness,
          cobalt: smoothCobalt,
          workWeight: smoothWork,
          manifestoProgress: s ? s.manifestoProgress : 0,
          scrollVel: smoothVel,
          mode: modeRef.current,
          camera,
          pointerNdc,
          pointerVel,
          pointerActive: recentlyMoved,
          isMobile: isMobileView,
        });
        if (bump > 0.42 && now - lastBumpAt > 190) {
          lastBumpAt = now;
          onBumpRef.current?.();
        }

        gallery.sync({
          dt,
          elapsed,
          scrollVel: smoothVel,
          camera,
          viewportW: cachedW,
          viewportH: cachedH,
          pointerClientX,
          pointerClientY,
          pointerActive,
          active: !prefersReduced,
        });

        if (postFX) {
          try {
            postFX.update({
              time: elapsed,
              darkness: smoothDarkness,
              cobalt: smoothCobalt,
              scrollVel: smoothVel,
              fluidStrength: prefersReduced || !fluid?.supported ? 0 : isCoarse ? 0.65 : 1.0,
            });
            postFX.composer.render();
          } catch {
            postFX.dispose();
            postFX = null;
            renderer.render(scene, camera);
          }
        } else {
          renderer.render(scene, camera);
        }

        markHealthyFrame();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      clearRetry();
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('deviceorientation', onDeviceOrientation);
      fluid?.dispose();
      postFX?.dispose();
      gallery.dispose();
      physics.dispose();
      contextGuard.disposeAndRelease();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [active, clearRetry, contextEpoch, interactionRef, markHealthyFrame, scheduleBackoffRetry, scheduleRetry, scrollStateRef]);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
