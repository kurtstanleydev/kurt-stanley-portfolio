import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { LabScrollMetrics } from './useLabInertiaScroll';
import {
  attachWebGLContextGuard,
  createResilientWebGLRenderer,
  useWebGLRecovery,
} from './webglLifecycle';
import {
  MEDIA_FRAGMENT,
  MEDIA_VERTEX,
  SCULPTURE_FRAGMENT,
  SCULPTURE_VERTEX,
} from './labShaders';
import {
  createArchitecturalHalo,
  createDustField,
  createPlaceholderTexture,
  createPoseScratch,
  DESKTOP_KEYS,
  lerp,
  MOBILE_KEYS,
  sampleKeysInto,
  scheduleIdlePreload,
} from './labSceneHelpers';
import { createMatrixSculpture } from './labMatrixSculpture';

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

    // 1. 4-Chapter Morphing Kinetic Obsidian Matrix (27 chamfered titanium cubes + molten core)
    const moodColor = new THREE.Color('#FF4D1C');
    const targetMoodColor = new THREE.Color('#FF4D1C');

    const sculptureUniforms = {
      uTime: { value: 0 },
      uScrollProgress: { value: 0 },
      uScrollVel: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uHoverActive: { value: 0 },
      uMoodColor: { value: moodColor },
      uRippleOrigin: { value: new THREE.Vector3(0, 0, 1) },
      uRippleAge: { value: 10 },
      uRippleAmp: { value: 0 },
    };

    const sculptureMat = new THREE.ShaderMaterial({
      vertexShader: SCULPTURE_VERTEX,
      fragmentShader: SCULPTURE_FRAGMENT,
      uniforms: sculptureUniforms,
    });
    const matrixSculpture = createMatrixSculpture(sculptureMat);
    const sculptureGroup = matrixSculpture.group;
    scene.add(sculptureGroup);

    const halo = createArchitecturalHalo();
    scene.add(halo.group);

    const dust = createDustField(isCoarsePointer, renderer.getPixelRatio());
    scene.add(dust.points);

    // 3. Cursor-Tracked 3D Velocity-Warped Project Hover Plane (Desktop only — skipped on mobile to save VRAM/compile)
    const planeWidth = 1.58;
    const planeHeight = 0.99;
    const fallbackTex = !isCoarsePointer ? createPlaceholderTexture() : null;
    const mediaGeo = !isCoarsePointer ? new THREE.PlaneGeometry(planeWidth, planeHeight, 28, 18) : null;
    const mediaUniforms = !isCoarsePointer && fallbackTex ? {
      uTexCurrent: { value: fallbackTex as THREE.Texture },
      uTexPrev: { value: fallbackTex as THREE.Texture },
      uMix: { value: 1 },
      uOpacity: { value: 0 },
      uVelocity: { value: new THREE.Vector2(0, 0) },
      uTime: { value: 0 },
      uPlaneAspect: { value: planeWidth / planeHeight },
      uCurrentAspect: { value: 16 / 10 },
      uPrevAspect: { value: 16 / 10 },
    } : null;
    const mediaMat = mediaUniforms ? new THREE.ShaderMaterial({
      vertexShader: MEDIA_VERTEX,
      fragmentShader: MEDIA_FRAGMENT,
      uniforms: mediaUniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    }) : null;
    const mediaMesh = mediaGeo && mediaMat ? new THREE.Mesh(mediaGeo, mediaMat) : null;
    const textureLoader = !isCoarsePointer ? new THREE.TextureLoader() : null;
    const textureCache = new Map<string, { tex: THREE.Texture; aspect: number }>();
    const pendingUrls = new Set<string>();
    let activeMediaUrl: string | null = null;
    if (mediaMesh) {
      mediaMesh.renderOrder = 10;
      mediaMesh.visible = false;
      scene.add(mediaMesh);
    }

    const activateTexture = (tex: THREE.Texture, aspect: number) => {
      if (!mediaUniforms) return;
      mediaUniforms.uTexPrev.value = mediaUniforms.uTexCurrent.value;
      mediaUniforms.uPrevAspect.value = mediaUniforms.uCurrentAspect.value;
      mediaUniforms.uTexCurrent.value = tex;
      mediaUniforms.uCurrentAspect.value = aspect;
      mediaUniforms.uMix.value = 0;
    };

    const loadMediaTexture = (url: string, applyIfActive = true) => {
      if (!textureLoader) return;
      const cached = textureCache.get(url);
      if (cached) {
        if (applyIfActive) activateTexture(cached.tex, cached.aspect);
        return;
      }
      if (pendingUrls.has(url)) return;
      pendingUrls.add(url);

      textureLoader.load(
        url,
        (tex) => {
          pendingUrls.delete(url);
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
          if (applyIfActive && activeMediaUrl === url) {
            activateTexture(tex, aspect);
          }
        },
        undefined,
        () => {
          pendingUrls.delete(url);
        }
      );
    };

    const cancelPreload = !isCoarsePointer
      ? scheduleIdlePreload(preloadUrlsRef.current, (url) => loadMediaTexture(url, false))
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
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      renderer.setSize(w, h);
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
            sculptureUniforms.uRippleOrigin.value
              .set(inter.rippleNdcX, inter.rippleNdcY, 0.72)
              .normalize();
            sculptureUniforms.uRippleAge.value = 0;
            sculptureUniforms.uRippleAmp.value = prefersReduced ? 0.3 : 1.0;
          }
          if (inter.spinImpulseX !== 0 || inter.spinImpulseY !== 0) {
            spinVelY += inter.spinImpulseX;
            spinVelX += inter.spinImpulseY;
            inter.spinImpulseX = 0;
            inter.spinImpulseY = 0;
          }
        }

        if (sculptureUniforms.uRippleAge.value < 2.8) {
          sculptureUniforms.uRippleAge.value += dt;
        }

        const spinDamp = Math.exp(-3.4 * dt);
        spinVelY *= spinDamp;
        spinVelX *= spinDamp;
        spinOffsetY += spinVelY * dt;
        spinOffsetX = THREE.MathUtils.clamp(spinOffsetX + spinVelX * dt, -1.2, 1.2);
        spinOffsetX *= Math.exp(-0.55 * dt);

        const hover = hoverMediaRef.current;
        const isHoveringMedia = Boolean(!isCoarsePointer && hover?.active && hover.imageUrl);

        if (hover?.moodHex) targetMoodColor.set(hover.moodHex);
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

        sculptureUniforms.uTime.value = elapsed;
        sculptureUniforms.uScrollProgress.value = progress;
        sculptureUniforms.uScrollVel.value = lerp(sculptureUniforms.uScrollVel.value, scrollVel * 0.85, Math.min(1, dt * 7));
        sculptureUniforms.uPointer.value.copy(pointerSmooth);
        sculptureUniforms.uHoverActive.value = lerp(
          sculptureUniforms.uHoverActive.value,
          isHoveringMedia ? 1 : 0,
          Math.min(1, dt * 6.5)
        );

        matrixSculpture.update({
          elapsed,
          progress,
          scrollVel: sculptureUniforms.uScrollVel.value,
          hoverActive: sculptureUniforms.uHoverActive.value,
          rippleAge: sculptureUniforms.uRippleAge.value,
          rippleAmp: sculptureUniforms.uRippleAmp.value,
          rippleOrigin: sculptureUniforms.uRippleOrigin.value,
          moodColor,
        });

        const haloIn = THREE.MathUtils.smoothstep(progress, 0.46, 0.60);
        const haloOut = 1 - THREE.MathUtils.smoothstep(progress, 0.78, 0.92);
        const haloAlpha = haloIn * haloOut * (1 - sculptureUniforms.uHoverActive.value * 0.7);
        halo.group.visible = haloAlpha > 0.008;
        if (halo.group.visible) {
          halo.group.position.copy(sculptureGroup.position);
          halo.group.scale.setScalar(s * (0.94 + haloAlpha * 0.08));
          halo.group.rotation.y = -elapsed * 0.14 - spinOffsetY * 0.35;
          halo.group.rotation.x = elapsed * 0.08;
          halo.materials[0].opacity = haloAlpha * 0.24;
          halo.materials[1].opacity = haloAlpha * 0.34;
          halo.materials[2].opacity = haloAlpha * 0.13;
        }

        dust.uniforms.uTime.value = elapsed;
        dust.points.rotation.y = elapsed * 0.018 + progress * 0.35;

        if (!isCoarsePointer && mediaUniforms && mediaMesh) {
          if (isHoveringMedia && hover?.imageUrl && hover.imageUrl !== activeMediaUrl) {
            activeMediaUrl = hover.imageUrl;
            loadMediaTexture(hover.imageUrl, true);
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

        renderer.render(scene, camera);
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
      matrixSculpture.geometries.forEach((g) => g.dispose());
      matrixSculpture.coreMaterial.dispose();
      sculptureMat.dispose();
      halo.geometries.forEach((g) => g.dispose());
      halo.materials.forEach((m) => m.dispose());
      dust.geometry.dispose();
      dust.material.dispose();
      mediaGeo?.dispose();
      mediaMat?.dispose();
      fallbackTex?.dispose();
      for (const entry of textureCache.values()) entry.tex.dispose();
      textureCache.clear();
      contextGuard.disposeAndRelease();
      if (renderer.domElement.parentNode === host) host.removeChild(renderer.domElement);
    };
  }, [active, clearRetry, contextEpoch, hoverMediaRef, interactionRef, markHealthyFrame, scheduleBackoffRetry, scheduleRetry, scrollMetricsRef]);

  return <div ref={hostRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-0" />;
}
