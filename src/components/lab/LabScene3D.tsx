import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import { createLabFluidSim } from './labFluidSim';
import { createLabPostFX } from './labPostFX';
import { createLabPhysicsCluster } from './labPhysicsCluster';
import { createLabWebGLGallery, type WebGLGalleryItem } from './labWebGLGallery';

export interface LabSceneInteraction {
  rippleNonce: number;
  rippleNdcX: number;
  rippleNdcY: number;
  spinImpulseX: number;
  spinImpulseY: number;
}

export interface LabScene3DProps {
  active: boolean;
  galleryItems: WebGLGalleryItem[];
  scrollMetricsRef: RefObject<LabScrollMetrics>;
  interactionRef: RefObject<LabSceneInteraction>;
  onCollisionBump?: () => void;
}

const LIGHT_BG = new THREE.Color('#ECEAE4');
const DARK_BG = new THREE.Color('#07070A');

/**
 * Lusion-grade persistent WebGL world for Studio Lab:
 * - Real-time GPU ping-pong cursor fluid simulation
 * - 16 glossy PBR soft-collision physics bodies with PMREM studio HDRI
 * - Pixel-locked DOM-synced WebGL project canvases with liquid hover ripple & scroll wave
 * - EffectComposer (Selective UnrealBloom + Fluid Refraction + Chromatic Aberration + Film Grain)
 * - Dynamic Alabaster Light <-> Obsidian Darkroom cinema background & lighting transitions
 */
export function LabScene3D({
  active,
  galleryItems,
  scrollMetricsRef,
  interactionRef,
  onCollisionBump,
}: LabScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef(galleryItems);
  itemsRef.current = galleryItems;
  const onBumpRef = useRef(onCollisionBump);
  onBumpRef.current = onCollisionBump;

  useEffect(() => {
    const host = hostRef.current;
    if (!active || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarse = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isCoarse,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dprCap = isCoarse ? 1.35 : 1.75;
    const initW = host.clientWidth || window.innerWidth;
    const initH = host.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgColor = LIGHT_BG.clone();
    scene.background = bgColor;

    const camera = new THREE.PerspectiveCamera(40, initW / Math.max(1, initH), 0.1, 40);
    camera.position.set(0, 0, isCoarse ? 8.2 : 6.6);

    const physics = createLabPhysicsCluster(renderer, isCoarse);
    scene.environment = physics.envTexture;
    scene.add(physics.group);

    const gallery = createLabWebGLGallery(itemsRef.current, isCoarse);
    scene.add(gallery.group);

    const fluid = createLabFluidSim(isCoarse);
    const postFX = createLabPostFX(renderer, scene, camera, initW, initH, isCoarse);
    postFX.setFluidTexture(fluid.texture);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    // Pointer tracking (client coords + NDC + velocity for fluid & physics collider)
    const pointerNdc = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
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

    const onPointerLeave = () => {
      pointerActive = false;
    };

    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      postFX.resize(w, h, dpr);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let lastRippleNonce = interactionRef.current?.rippleNonce ?? 0;
    let lastBumpSoundAt = 0;
    let smoothDarkness = 0;
    let smoothScrollVel = 0;
    const blastRay = new THREE.Vector3();
    const blastOrigin = new THREE.Vector3();

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let disposed = false;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        elapsed += prefersReduced ? dt * 0.25 : dt;

        const m = scrollMetricsRef.current;
        const progress = m ? m.progress : 0;
        const scrollVel = m ? m.velocity : 0;
        const overscroll = m ? m.overscroll : 0;
        const targetDarkness = m ? m.darkness : 0;

        smoothDarkness += (targetDarkness - smoothDarkness) * Math.min(1, dt * 8.5);
        smoothScrollVel += (scrollVel - smoothScrollVel) * Math.min(1, dt * 8.0);

        // Smooth Alabaster <-> Obsidian background & exposure shift
        bgColor.copy(LIGHT_BG).lerp(DARK_BG, smoothDarkness);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(1.06, 1.18, smoothDarkness);

        // Subtle camera breathing + parallax + overscroll warp zoom
        const isMobileView = camera.aspect < 0.92;
        pointerSmooth.lerp(pointerActive ? pointerNdc : pointerSmooth.set(0, 0), Math.min(1, dt * 6));
        const baseZ = isMobileView ? 8.3 : 6.6;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, pointerSmooth.x * 0.24, Math.min(1, dt * 4.5));
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, pointerSmooth.y * 0.16, Math.min(1, dt * 4.5));
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, baseZ - overscroll * 2.5, Math.min(1, dt * 5.0));
        camera.lookAt(0, 0, 0);

        // Pointer velocity for fluid simulation & physics collider
        const recentlyMoved = pointerActive && now - lastMoveAt < 180;
        const dxUv = recentlyMoved ? pointerUv.x - prevPointerUv.x : 0;
        const dyUv = recentlyMoved ? pointerUv.y - prevPointerUv.y : 0;
        prevPointerUv.copy(pointerUv);
        pointerVel.set(dxUv / Math.max(0.008, dt), dyUv / Math.max(0.008, dt));
        pointerVel.clampLength(0, 4.0);

        // Click / tap shockwave -> blasts glossy physics bodies + pulses fluid wake
        const inter = interactionRef.current;
        if (inter && inter.rippleNonce !== lastRippleNonce) {
          lastRippleNonce = inter.rippleNonce;
          const uvX = (inter.rippleNdcX + 1) * 0.5;
          const uvY = (inter.rippleNdcY + 1) * 0.5;
          fluid.pulse(uvX, uvY);
          blastRay
            .set(inter.rippleNdcX, inter.rippleNdcY, 0.5)
            .unproject(camera)
            .sub(camera.position)
            .normalize();
          const tPlane = (0 - camera.position.z) / Math.min(-0.001, blastRay.z);
          blastOrigin.copy(camera.position).addScaledVector(blastRay, THREE.MathUtils.clamp(tPlane, 2, 14));
          physics.blast(blastOrigin);
        }

        // Update GPU fluid wake FBO
        if (!prefersReduced) {
          fluid.update(
            renderer,
            pointerUv.x,
            pointerUv.y,
            dxUv * 1.4,
            dyUv * 1.4 + THREE.MathUtils.clamp(smoothScrollVel * 0.004, -0.02, 0.02),
            camera.aspect
          );
        }

        // Update 16 glossy PBR physics bodies
        const bump = physics.update({
          dt,
          elapsed,
          progress,
          darkness: smoothDarkness,
          scrollVel: smoothScrollVel,
          overscroll,
          camera,
          pointerNdc,
          pointerVel,
          pointerActive: recentlyMoved,
          isMobile: isMobileView,
        });
        if (bump > 0.42 && now - lastBumpSoundAt > 190) {
          lastBumpSoundAt = now;
          onBumpRef.current?.();
        }

        // Sync pixel-locked WebGL liquid-shader project canvases
        const vw = host.clientWidth || window.innerWidth;
        const vh = host.clientHeight || window.innerHeight;
        gallery.sync({
          dt,
          elapsed,
          scrollVel: smoothScrollVel,
          camera,
          viewportW: vw,
          viewportH: vh,
          pointerClientX,
          pointerClientY,
          pointerActive,
          active: !prefersReduced,
        });

        // PostFX render (UnrealBloom + Fluid Refraction + Chromatic Aberration + Film Grain)
        postFX.update({
          time: elapsed,
          darkness: smoothDarkness,
          scrollVel: smoothScrollVel,
          fluidStrength: prefersReduced ? 0 : isCoarse ? 0.65 : 1.0,
          overscroll,
        });
        postFX.composer.render();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      fluid.dispose();
      postFX.dispose();
      gallery.dispose();
      physics.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [active, interactionRef, scrollMetricsRef]);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
