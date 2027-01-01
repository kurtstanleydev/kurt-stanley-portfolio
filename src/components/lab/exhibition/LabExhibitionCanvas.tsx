import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';
import {
  attachWebGLContextGuard,
  createResilientWebGLRenderer,
  useWebGLRecovery,
} from '../webglLifecycle';
import { createExhibitionAudioEngine, type ExhibitionAudioEngine } from './exhibitionAudio';
import {
  createExhibitionScene,
  type ExhibitionSceneApi,
  type WalkInputState,
} from './exhibitionScene';

export interface LabExhibitionCanvasProps {
  projects: ProjectItem[];
  paused: boolean;
  soundEnabled: boolean;
  mobileWalkRef: RefObject<WalkInputState>;
  requestedIndex: { index: number; nonce: number } | null;
  requestedStep: { dir: -1 | 1; nonce: number } | null;
  onFocusIndexChange: (index: number) => void;
  onHoverIndexChange: (index: number) => void;
  onInspectProject: (project: ProjectItem) => void;
  onBackToLab: () => void;
}

export function LabExhibitionCanvas({
  projects,
  paused,
  soundEnabled,
  mobileWalkRef,
  requestedIndex,
  requestedStep,
  onFocusIndexChange,
  onHoverIndexChange,
  onInspectProject,
  onBackToLab,
}: LabExhibitionCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const { contextEpoch, scheduleRetry, scheduleBackoffRetry, markHealthyFrame, clearRetry } =
    useWebGLRecovery();

  const sceneApiRef = useRef<ExhibitionSceneApi | null>(null);
  const audioRef = useRef<ExhibitionAudioEngine | null>(null);
  const focusedIdxRef = useRef(0);
  const hoveredIdxRef = useRef(-1);

  const onFocusRef = useRef(onFocusIndexChange);
  onFocusRef.current = onFocusIndexChange;
  const onHoverRef = useRef(onHoverIndexChange);
  onHoverRef.current = onHoverIndexChange;
  const onInspectRef = useRef(onInspectProject);
  onInspectRef.current = onInspectProject;
  const onBackRef = useRef(onBackToLab);
  onBackRef.current = onBackToLab;

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (requestedIndex && requestedIndex.nonce > 0) {
      sceneApiRef.current?.walkToProject(requestedIndex.index);
    }
  }, [requestedIndex]);

  useEffect(() => {
    if (requestedStep && requestedStep.nonce > 0) {
      sceneApiRef.current?.stepProject(requestedStep.dir);
    }
  }, [requestedStep]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host || projects.length === 0) return;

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

    const dprCap = isCoarse ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const api = createExhibitionScene(renderer, projects, isCoarse);
    api.resize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    sceneApiRef.current = api;

    const audio = createExhibitionAudioEngine(soundEnabledRef.current);
    audioRef.current = audio;

    // Keyboard first-person walking state
    const pressedKeys = new Set<string>();
    const walkFrame: WalkInputState = { forward: 0, strafe: 0, sprint: false };

    // Pointer drag 360° look + click-to-inspect
    let dragging = false;
    let movedDist = 0;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;

    // Cached canvas rect (eliminates forced layout read on every pointermove)
    let canvasRect = renderer.domElement.getBoundingClientRect();
    let needsStaticRender = false;

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current || e.button !== 0) return;
      dragging = true;
      movedDist = 0;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      api.setDragging(true);
      renderer.domElement.style.cursor = 'grabbing';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {}
    };

    const onPointerMove = (e: PointerEvent) => {
      const ndcX = ((e.clientX - canvasRect.left) / Math.max(1, canvasRect.width)) * 2 - 1;
      const ndcY = -((e.clientY - canvasRect.top) / Math.max(1, canvasRect.height)) * 2 + 1;
      api.setPointerNdc(ndcX, ndcY);

      if (!dragging || pausedRef.current) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      movedDist += Math.hypot(dx, dy);

      const lookSens = isCoarse ? 0.0042 : 0.0028;
      api.addLookDelta(dx * lookSens, dy * lookSens * 0.65);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      api.setDragging(false);
      renderer.domElement.style.cursor = 'grab';

      if (pausedRef.current) return;
      if (movedDist < 9 && Math.hypot(e.clientX - startX, e.clientY - startY) < 9) {
        const ndcX = ((e.clientX - canvasRect.left) / Math.max(1, canvasRect.width)) * 2 - 1;
        const ndcY = -((e.clientY - canvasRect.top) / Math.max(1, canvasRect.height)) * 2 + 1;
        const hit = api.pickAtNdc(ndcX, ndcY);
        if (hit) {
          audio.playOpen();
          onInspectRef.current(projects[hit.projectIndex]);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current) return;
      e.preventDefault();
      const raw = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      api.addScrollWalk(raw * 0.0042);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (pausedRef.current) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onBackRef.current();
        return;
      }
      if (e.key === 'Enter' || e.code === 'KeyE') {
        e.preventDefault();
        const proj = projects[focusedIdxRef.current];
        if (proj) {
          audio.playOpen();
          onInspectRef.current(proj);
        }
        return;
      }
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        e.preventDefault();
        pressedKeys.add(e.code);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    const onBlur = () => {
      pressedKeys.clear();
    };

    const onResize = () => {
      if (!host) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      api.resize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
      canvasRect = renderer.domElement.getBoundingClientRect();
      if (pausedRef.current) needsStaticRender = true;
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(host);

    const onVisibility = () => {
      audio.setTemporarilyMuted(document.hidden);
    };

    let lastTime = performance.now();
    const contextGuard = attachWebGLContextGuard(renderer, {
      onRecover: () => {
        if (!disposed) scheduleRetry();
      },
      onVisible: () => {
        lastTime = performance.now();
      },
    });

    renderer.domElement.style.cursor = 'grab';
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);

    let rafId = 0;
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (pausedRef.current) {
        if (needsStaticRender && !document.hidden && contextGuard.checkAlive()) {
          needsStaticRender = false;
          api.renderStatic();
        }
        rafId = window.requestAnimationFrame(animate);
        return;
      }

      if (!document.hidden && contextGuard.checkAlive()) {
        elapsed += dt;

        const kbFwd =
          (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
          (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0);
        const kbStrafe =
          (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0) -
          (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0);
        const mob = mobileWalkRef.current;

        walkFrame.forward = kbFwd !== 0 ? kbFwd : mob ? mob.forward : 0;
        walkFrame.strafe = kbStrafe !== 0 ? kbStrafe : mob ? mob.strafe : 0;
        walkFrame.sprint =
          pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight');

        const { focusedIndex, hoveredIndex, moveSpeed, footstepTriggered } = api.tick(
          dt,
          elapsed,
          walkFrame
        );

        const speedNorm = Math.min(1, moveSpeed / 7.5);
        audio.setMovementEnergy(speedNorm);

        if (footstepTriggered) {
          audio.playFootstep(speedNorm);
        }

        if (!dragging) {
          renderer.domElement.style.cursor = hoveredIndex >= 0 ? 'pointer' : 'grab';
        }

        if (hoveredIndex !== hoveredIdxRef.current) {
          hoveredIdxRef.current = hoveredIndex;
          if (hoveredIndex >= 0) audio.playHoverShimmer();
          onHoverRef.current(hoveredIndex);
        }

        if (focusedIndex !== focusedIdxRef.current) {
          focusedIdxRef.current = focusedIndex;
          audio.playExhibitFocus();
          onFocusRef.current(focusedIndex);
        }

        markHealthyFrame();
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      clearRetry();
      sceneApiRef.current = null;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      audio.dispose();
      audioRef.current = null;
      api.dispose();
      contextGuard.disposeAndRelease();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [clearRetry, contextEpoch, markHealthyFrame, mobileWalkRef, projects, scheduleBackoffRetry, scheduleRetry]);

  return <div ref={hostRef} className="fixed inset-0 z-0 touch-none select-none" />;
}
