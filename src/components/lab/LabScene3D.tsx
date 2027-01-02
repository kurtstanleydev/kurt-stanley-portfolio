import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import {
  attachWebGLContextGuard,
  createResilientWebGLRenderer,
  useWebGLRecovery,
} from './webglLifecycle';
import {
  createArchitecturalHalo,
  createDustField,
  createHoverMediaController,
  createLabStudioEnvironment,
  createPoseScratch,
  DESKTOP_KEYS,
  lerp,
  MOBILE_KEYS,
  sampleKeysInto,
  scheduleIdlePreload,
} from './labSceneHelpers';
import { createMatrixSculpture } from './labMatrixSculpture';
import { createLabPostFX, type LabPostFX } from './labPostFX';

export interface LabHoverMediaState {
  imageUrl: string | null;
  moodHex: string;
  active: boolean;
}

export interface LabSceneInteraction {
  rippleNonce: number;
  rippleNdcX: number;
  rippleNdcY: number;
  spinImpulseX: number;
  spinImpulseY: number;
  practiceMode?: 0 | 1 | 2;
  practiceFocus?: number;
  practiceMoodHex?: string | null;
}

export interface LabScene3DProps {
  active: boolean;
  paused?: boolean;
  preloadUrls: string[];
  scrollMetricsRef: RefObject<LabScrollMetrics>;
  hoverMediaRef: RefObject<LabHoverMediaState>;
  interactionRef: RefObject<LabSceneInteraction>;
}

export function LabScene3D({
  active,
  paused = false,
  preloadUrls,
  scrollMetricsRef,
  hoverMediaRef,
  interactionRef,
}: LabScene3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const preloadUrlsRef = useRef<string[]>(preloadUrls);
  preloadUrlsRef.current = preloadUrls;
  const { contextEpoch, scheduleRetry, scheduleBackoffRetry, markHealthyFrame, clearRetry } =
    useWebGLRecovery();

  useEffect(() => {
    const host = hostRef.current;
    if (!active || !host) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let disposed = false;

    const renderer = createResilientWebGLRenderer({
      antialias: !isCoarsePointer,
      alpha: true,
      powerPreference: 'high-performance',
    });
    if (!renderer) {
      scheduleBackoffRetry();
      return () => {
        disposed = true;
        clearRetry();
      };
    }

    const dprCap = isCoarsePointer ? 1.35 : 1.85;
    const initW = Math.max(1, host.clientWidth || window.innerWidth);
    const initH = Math.max(1, host.clientHeight || window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(initW, initH);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#070709');
    const studioEnvRT = createLabStudioEnvironment(renderer);
    if (studioEnvRT) scene.environment = studioEnvRT.texture;
    const camera = new THREE.PerspectiveCamera(38, initW / Math.max(1, initH), 0.1, 40);
    camera.position.set(0, 0.15, 5.4);

    // Calibrated studio lighting + internal mood bounce inside the 27 obsidian blocks
    const keyLight = new THREE.DirectionalLight('#fffdf9', 1.85);
    keyLight.position.set(-3.2, 5.4, 4.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#7e9cc8', 0.65);
    fillLight.position.set(4.5, -1.2, 3.2);
    scene.add(fillLight);

    const coreLight = new THREE.PointLight('#FF4D1C', 4.2, 5.2, 1.8);
    scene.add(coreLight);

    const rimLight = new THREE.PointLight('#FF4D1C', 1.8, 9.0, 1.5);
    rimLight.position.set(2.4, -2.0, -3.4);
    scene.add(rimLight);

    // 1. Physically-Based Machined Black Titanium & Smoked Obsidian Matrix (27 chamfered blocks)
    const moodColor = new THREE.Color('#FF4D1C');
    const targetMoodColor = new THREE.Color('#FF4D1C');

    const sculptureMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#131419'),
      metalness: 0.92,
      roughness: 0.17,
      clearcoat: 1.0,
      clearcoatRoughness: 0.09,
      envMapIntensity: 1.65,
    });
    const matrixSculpture = createMatrixSculpture(sculptureMat);
    const sculptureGroup = matrixSculpture.group;
    scene.add(sculptureGroup);

    const rippleOrigin = new THREE.Vector3(0, 0, 1);
    let rippleAge = 10;
    let rippleAmp = 0;
    let smoothScrollVel = 0;
    let smoothHoverActive = 0;

    const halo = createArchitecturalHalo();
    scene.add(halo.group);

    const dust = createDustField(isCoarsePointer, renderer.getPixelRatio());
    scene.add(dust.points);

    let postFX: LabPostFX | null = null;
    try {
      postFX = createLabPostFX(renderer, scene, camera, initW, initH, isCoarsePointer);
    } catch {
      postFX = null;
    }

    // 3. Cursor-Tracked 3D Velocity-Warped Project Hover Plane (Desktop only)
    const hoverMedia = !isCoarsePointer ? createHoverMediaController(() => disposed) : null;
    if (hoverMedia) scene.add(hoverMedia.mesh);

    const cancelPreload = hoverMedia
      ? scheduleIdlePreload(preloadUrlsRef.current, (url) => hoverMedia.loadUrl(url, false))
      : () => {};

    let lastTime = performance.now();
    const contextGuard = attachWebGLContextGuard(renderer, {
      onRecover: () => {
        if (!disposed) scheduleRetry();
      },
      onVisible: () => {
        lastTime = performance.now();
      },
    });

    const poseScratch = createPoseScratch();

    const pointerTarget = new THREE.Vector2(0, 0);
    const pointerSmooth = new THREE.Vector2(0, 0);
    const mediaPos = new THREE.Vector2(0, 0);
    const mediaVel = new THREE.Vector2(0, 0);
    const lookTarget = new THREE.Vector3(0, 0, 0);
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();

    let lastRippleNonce = interactionRef.current?.rippleNonce ?? 0;
    let spinOffsetY = 0;
    let spinOffsetX = 0;
    let spinVelY = 0;
    let spinVelX = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerTarget.set((e.clientX / w) * 2 - 1, -(e.clientY / h) * 2 + 1);
    };

    let needsStaticRender = false;
    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      postFX?.resize(w, h, dpr);
      dust.uniforms.uPixelRatio.value = renderer.getPixelRatio();
      if (pausedRef.current) needsStaticRender = true;
    };

    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(host);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    let rafId = 0;
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (pausedRef.current) {
        if (needsStaticRender && !document.hidden && contextGuard.checkAlive()) {
          needsStaticRender = false;
          renderer.render(scene, camera);
        }
        rafId = window.requestAnimationFrame(animate);
        return;
      }

      if (!document.hidden && contextGuard.checkAlive()) {
        elapsed += prefersReduced ? dt * 0.2 : dt;

        const scroll = scrollMetricsRef.current;
        const progress = scroll ? scroll.progress : 0;
        const scrollVel = scroll ? scroll.velocity : 0;
        const overscroll = scroll ? scroll.overscroll : 0;

        const inter = interactionRef.current;
        if (inter) {
          if (inter.rippleNonce !== lastRippleNonce) {
            lastRippleNonce = inter.rippleNonce;
            rippleOrigin.set(inter.rippleNdcX, inter.rippleNdcY, 0.72).normalize();
            rippleAge = 0;
            rippleAmp = prefersReduced ? 0.3 : 1.0;
          }
          if (inter.spinImpulseX !== 0 || inter.spinImpulseY !== 0) {
            spinVelY += inter.spinImpulseX;
            spinVelX += inter.spinImpulseY;
            inter.spinImpulseX = 0;
            inter.spinImpulseY = 0;
          }
        }

        if (rippleAge < 2.6) {
          rippleAge += dt;
        } else if (rippleAmp > 0) {
          rippleAmp = 0;
        }

        const spinDamp = Math.exp(-3.4 * dt);
        spinVelY *= spinDamp;
        spinVelX *= spinDamp;
        spinOffsetY += spinVelY * dt;
        spinOffsetX = THREE.MathUtils.clamp(spinOffsetX + spinVelX * dt, -1.2, 1.2);
        spinOffsetX *= Math.exp(-0.55 * dt);

        const hover = hoverMediaRef.current;
        const isHoveringMedia = Boolean(!isCoarsePointer && hover?.active && hover.imageUrl);
        const inPracticeBand = progress > 0.44 && progress < 0.88;

        if (isHoveringMedia && hover?.moodHex) {
          targetMoodColor.set(hover.moodHex);
        } else if (inPracticeBand && inter?.practiceMoodHex) {
          targetMoodColor.set(inter.practiceMoodHex);
        } else if (hover?.moodHex) {
          targetMoodColor.set(hover.moodHex);
        }
        moodColor.lerp(targetMoodColor, Math.min(1, dt * 4.5));
        pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 6.5));

        const pose = sampleKeysInto(
          camera.aspect < 0.92 ? MOBILE_KEYS : DESKTOP_KEYS,
          progress,
          poseScratch
        );
        camera.position.x = lerp(camera.position.x, pose.camX + pointerSmooth.x * 0.36, Math.min(1, dt * 5.2));
        camera.position.y = lerp(camera.position.y, pose.camY + pointerSmooth.y * 0.24, Math.min(1, dt * 5.2));
        camera.position.z = lerp(camera.position.z, pose.camZ - overscroll * 3.1, Math.min(1, dt * 5.2));
        lookTarget.set(pose.lookX, pose.lookY, pose.lookZ);
        camera.lookAt(lookTarget);

        sculptureGroup.position.x = lerp(sculptureGroup.position.x, pose.meshX, Math.min(1, dt * 4.5));
        sculptureGroup.position.y = lerp(sculptureGroup.position.y, pose.meshY, Math.min(1, dt * 4.5));
        sculptureGroup.position.z = lerp(sculptureGroup.position.z, pose.meshZ, Math.min(1, dt * 4.5));
        const s = lerp(sculptureGroup.scale.x, pose.scale * (1 + overscroll * 0.34), Math.min(1, dt * 4.5));
        sculptureGroup.scale.setScalar(s);

        // Crisp 3-face isometric pitch (~24-32 deg) + continuous orbit + drag momentum + overscroll charge
        sculptureGroup.rotation.y =
          0.74 + elapsed * 0.18 + progress * Math.PI * 1.35 + overscroll * Math.PI * 1.6 + pointerSmooth.x * 0.30 + spinOffsetY;
        sculptureGroup.rotation.x =
          0.44 + Math.sin(elapsed * 0.15) * 0.10 + Math.sin(progress * Math.PI) * 0.18 - pointerSmooth.y * 0.22 + spinOffsetX;
        sculptureGroup.rotation.z = Math.cos(elapsed * 0.11) * 0.06;

        smoothScrollVel = lerp(smoothScrollVel, scrollVel * 0.85, Math.min(1, dt * 7));
        smoothHoverActive = lerp(smoothHoverActive, isHoveringMedia ? 1 : 0, Math.min(1, dt * 6.5));

        // Cursor-tracked key softbox + dynamic crevice core illumination
        keyLight.position.set(-3.2 + pointerSmooth.x * 2.4, 5.4 + pointerSmooth.y * 1.4, 4.8);
        const rippleBoost = rippleAge < 1.6 ? Math.exp(-rippleAge * 2.4) * rippleAmp : 0;
        const dimFactor = 1 - smoothHoverActive * 0.52;
        sculptureMat.envMapIntensity = (1.65 + rippleBoost * 0.45) * dimFactor;
        coreLight.position.copy(sculptureGroup.position);
        coreLight.color.copy(moodColor);
        coreLight.intensity = (4.0 + rippleBoost * 5.5) * dimFactor;
        rimLight.color.copy(moodColor);
        rimLight.intensity = (1.6 + rippleBoost * 2.0) * dimFactor;

        matrixSculpture.update({
          dt,
          elapsed,
          progress,
          scrollVel: smoothScrollVel,
          hoverActive: smoothHoverActive,
          rippleAge,
          rippleAmp,
          rippleOrigin,
          moodColor,
          practiceMode: inter?.practiceMode ?? 0,
          practiceFocus: inter?.practiceFocus ?? 0,
        });

        const haloPractice = THREE.MathUtils.smoothstep(progress, 0.44, 0.60) * (1 - THREE.MathUtils.smoothstep(progress, 0.78, 0.92));
        const haloHero = (1 - THREE.MathUtils.smoothstep(progress, 0.12, 0.28)) * 0.25;
        const haloContact = THREE.MathUtils.smoothstep(progress, 0.80, 0.96) * 0.4;
        const haloAlpha = Math.max(haloPractice * 0.75, haloHero, haloContact) * (1 - smoothHoverActive * 0.72);
        halo.group.visible = haloAlpha > 0.008;
        if (halo.group.visible) {
          halo.group.position.copy(sculptureGroup.position);
          halo.group.scale.setScalar(s * (0.96 + haloAlpha * 0.04));
          halo.group.rotation.y = -elapsed * 0.12 - spinOffsetY * 0.35;
          halo.group.rotation.x = elapsed * 0.06;
          halo.materials[0].opacity = haloAlpha * 0.28;
        }

        dust.uniforms.uTime.value = elapsed;
        dust.points.rotation.y = elapsed * 0.018 + progress * 0.35;

        if (hoverMedia) {
          const mediaUniforms = hoverMedia.uniforms;
          const mediaMesh = hoverMedia.mesh;
          if (isHoveringMedia && hover?.imageUrl && hover.imageUrl !== hoverMedia.getActiveUrl()) {
            hoverMedia.setActiveUrl(hover.imageUrl);
            hoverMedia.loadUrl(hover.imageUrl, true);
          }

          mediaUniforms.uOpacity.value = lerp(
            mediaUniforms.uOpacity.value,
            isHoveringMedia ? 1 : 0,
            Math.min(1, dt * (isHoveringMedia ? 9.5 : 11.5))
          );
          mediaUniforms.uMix.value = Math.min(1, mediaUniforms.uMix.value + dt * 5.2);
          mediaUniforms.uTime.value = elapsed;

          if (mediaUniforms.uOpacity.value > 0.01) {
            mediaMesh.visible = true;
            const distFromCam = 3.2;
            const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * distFromCam;
            const halfW = halfH * camera.aspect;
            const targetLocalX = THREE.MathUtils.clamp(pointerTarget.x * halfW * 0.78 + 0.52, -halfW * 0.62, halfW * 0.62);
            const targetLocalY = THREE.MathUtils.clamp(pointerTarget.y * halfH * 0.76, -halfH * 0.56, halfH * 0.56);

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

        if (postFX) {
          try {
            const liveRipple = rippleAge < 1.6 ? Math.exp(-rippleAge * 2.2) * rippleAmp : 0;
            postFX.update({
              time: elapsed,
              scrollVel: smoothScrollVel,
              rippleAmp: liveRipple,
              overscroll,
              hoverActive: smoothHoverActive,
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
      cancelPreload();
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      postFX?.dispose();
      studioEnvRT?.dispose();
      matrixSculpture.geometries.forEach((g) => g.dispose());
      matrixSculpture.coreMaterial.dispose();
      matrixSculpture.cageMaterial.dispose();
      sculptureMat.dispose();
      halo.geometries.forEach((g) => g.dispose());
      halo.materials.forEach((m) => m.dispose());
      dust.geometry.dispose();
      dust.material.dispose();
      hoverMedia?.dispose();
      contextGuard.disposeAndRelease();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [active, clearRetry, contextEpoch, hoverMediaRef, interactionRef, markHealthyFrame, scheduleBackoffRetry, scheduleRetry, scrollMetricsRef]);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
