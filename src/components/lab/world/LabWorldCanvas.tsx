import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { PortfolioData } from '../../../data/portfolio';
import { createObsidianRover } from './worldCar';
import { buildObsidianProvingGround } from './worldProps';
import {
  createInitialCarState,
  resetCarState,
  resetKnockables,
  stepWorldPhysics,
  WORLD_HALF_EXTENT,
} from './worldPhysics';
import { createWorldAudioEngine, type WorldAudioEngine } from './worldAudio';
import type {
  WorldHudTelemetry,
  WorldInputState,
  WorldMinimapBlip,
  WorldZone,
} from './worldTypes';

export interface LabWorldCanvasProps {
  data: PortfolioData;
  paused: boolean;
  soundEnabled: boolean;
  resetNonce: number;
  inputRef: RefObject<WorldInputState>;
  onTelemetryDom: (t: WorldHudTelemetry) => void;
  onActiveZoneChange: (zone: WorldZone | null) => void;
  onWorldReady: (blips: WorldMinimapBlip[]) => void;
}

export function LabWorldCanvas({
  data,
  paused,
  soundEnabled,
  resetNonce,
  inputRef,
  onTelemetryDom,
  onActiveZoneChange,
  onWorldReady,
}: LabWorldCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const audioRef = useRef<WorldAudioEngine | null>(null);
  const resetHandlerRef = useRef<(() => void) | null>(null);
  const onTelemetryRef = useRef(onTelemetryDom);
  onTelemetryRef.current = onTelemetryDom;
  const onZoneChangeRef = useRef(onActiveZoneChange);
  onZoneChangeRef.current = onActiveZoneChange;
  const onWorldReadyRef = useRef(onWorldReady);
  onWorldReadyRef.current = onWorldReady;

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (resetNonce > 0) {
      resetHandlerRef.current?.();
    }
  }, [resetNonce]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isCoarse = !window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isCoarse,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const dprCap = isCoarse ? 1.4 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    if (!isCoarse) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (host.clientWidth || window.innerWidth) / Math.max(1, host.clientHeight || window.innerHeight),
      0.5,
      200
    );

    const world = buildObsidianProvingGround(scene, data, isCoarse);
    const rover = createObsidianRover(scene, isCoarse);
    scene.add(rover.root);

    const audio = createWorldAudioEngine(soundEnabledRef.current);
    audioRef.current = audio;

    onWorldReadyRef.current(world.minimapBlips);

    const car = createInitialCarState();
    const camOffset = new THREE.Vector3(14, 15.5, 16);
    const camPos = new THREE.Vector3(car.x + camOffset.x, car.y + camOffset.y, car.z + camOffset.z);
    const camLook = new THREE.Vector3(car.x, car.y + 0.6, car.z);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    camera.position.copy(camPos);
    camera.lookAt(camLook);

    let lastZoneId: string | null = null;
    let disposed = false;

    resetHandlerRef.current = () => {
      resetCarState(car);
      resetKnockables(world.knockables);
      camPos.set(car.x + camOffset.x, car.y + camOffset.y, car.z + camOffset.z);
      camLook.set(car.x, car.y + 0.6, car.z);
      if (lastZoneId !== null) {
        lastZoneId = null;
        onZoneChangeRef.current(null);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(1, host.clientWidth || window.innerWidth);
      const h = Math.max(1, host.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize, { passive: true });

    const telemetry: WorldHudTelemetry = {
      speedKmh: 0,
      boostPct: 100,
      carX: car.x,
      carZ: car.z,
      carHeading: car.heading,
      knockedCount: 0,
      activeZoneId: null,
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!document.hidden) {
        elapsed += dt;

        const inp = inputRef.current;
        const effectiveInput: WorldInputState =
          pausedRef.current || !inp
            ? { throttle: 0, steer: 0, boost: false, drift: false }
            : inp;

        const { activeZone, knockedCount } = stepWorldPhysics(
          dt,
          car,
          effectiveInput,
          world.colliders,
          world.ramps,
          world.boostPads,
          world.knockables,
          world.zones,
          {
            onKnock: (intensity) => audio.playKnock(intensity),
            onBoostPad: () => audio.playBoostPad(),
            onLanding: (intensity) => audio.playLanding(intensity),
          }
        );

        rover.update(car, dt, elapsed);
        world.updateVisuals(elapsed, activeZone?.id ?? null);

        audio.updateCar(
          Math.hypot(car.vx, car.vz),
          car.drifting,
          car.boosting,
          car.grounded
        );

        const nextZoneId = activeZone?.id ?? null;
        if (nextZoneId !== lastZoneId) {
          lastZoneId = nextZoneId;
          if (nextZoneId) audio.playZoneLock();
          onZoneChangeRef.current(activeZone);
        }

        // Smooth isometric chase camera with velocity look-ahead & subtle boost FOV kick
        const isPortrait = camera.aspect < 0.85;
        const zoomScale = isPortrait ? 1.24 : 1.0;
        const lookAheadX = car.vx * 0.24;
        const lookAheadZ = car.vz * 0.24;

        desiredPos.set(
          car.x + camOffset.x * zoomScale + lookAheadX * 0.55,
          car.y + camOffset.y * zoomScale + (car.boosting ? -0.7 : 0),
          car.z + camOffset.z * zoomScale + lookAheadZ * 0.55
        );
        desiredLook.set(car.x + lookAheadX, car.y + 0.65, car.z + lookAheadZ);

        const camFollow = 1 - Math.exp(-5.8 * dt);
        camPos.lerp(desiredPos, camFollow);
        camLook.lerp(desiredLook, 1 - Math.exp(-8.2 * dt));

        if (car.shake > 0.005) {
          camera.position.set(
            camPos.x + (Math.random() - 0.5) * car.shake,
            camPos.y + (Math.random() - 0.5) * car.shake,
            camPos.z + (Math.random() - 0.5) * car.shake
          );
        } else {
          camera.position.copy(camPos);
        }

        const targetFov = 42 + (car.boosting ? 5.5 : Math.min(3.5, Math.abs(car.speed) * 0.12));
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
          camera.updateProjectionMatrix();
        }
        camera.lookAt(camLook);

        telemetry.speedKmh = Math.round(Math.hypot(car.vx, car.vz) * 3.6);
        telemetry.boostPct = Math.round(car.boostCharge * 100);
        telemetry.carX = car.x / WORLD_HALF_EXTENT;
        telemetry.carZ = car.z / WORLD_HALF_EXTENT;
        telemetry.carHeading = car.heading;
        telemetry.knockedCount = knockedCount;
        telemetry.activeZoneId = nextZoneId;
        onTelemetryRef.current(telemetry);

        renderer.render(scene, camera);
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      resetHandlerRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      audio.dispose();
      audioRef.current = null;
      rover.dispose();
      world.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [data, inputRef]);

  return <div ref={hostRef} className="fixed inset-0 z-0 select-none" />;
}
