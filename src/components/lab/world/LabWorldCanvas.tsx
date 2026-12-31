import { useEffect, useRef, type RefObject } from 'react';
import * as THREE from 'three';
import type { PortfolioData } from '../../../data/portfolio';
import { buildProvingGroundEnvironment } from './worldEnvironment';
import { createObsidianRover } from './worldCar';
import { createWorldEffects } from './worldEffects';
import { buildObsidianProvingGround } from './worldProps';
import {
  applyShockwavePulse,
  createInitialCarState,
  resetCarState,
  resetKnockables,
  stepWorldPhysics,
  WORLD_HALF_EXTENT,
} from './worldPhysics';
import { createWorldAudioEngine, type WorldAudioEngine } from './worldAudio';
import type {
  WorldCameraMode,
  WorldDistrictId,
  WorldHudTelemetry,
  WorldInputState,
  WorldMinimapBlip,
  WorldWaypoint,
  WorldZone,
} from './worldTypes';

export interface LabWorldCanvasProps {
  data: PortfolioData;
  paused: boolean;
  soundEnabled: boolean;
  cameraMode: WorldCameraMode;
  waypoint: WorldWaypoint | null;
  resetNonce: number;
  pulseNonce: number;
  teleportRequest: { district: WorldDistrictId; nonce: number } | null;
  inputRef: RefObject<WorldInputState>;
  onTelemetryDom: (t: WorldHudTelemetry) => void;
  onActiveZoneChange: (zone: WorldZone | null) => void;
  onWorldReady: (blips: WorldMinimapBlip[]) => void;
  onEventNotice: (kicker: string, detail: string) => void;
}

const DISTRICT_SPAWNS: Record<WorldDistrictId, { x: number; z: number; heading: number }> = {
  spawn: { x: 0, z: 14.5, heading: 0 },
  projects: { x: 0, z: -13.5, heading: 0 },
  stunt: { x: -22, z: 27.5, heading: 0 },
  contact: { x: 0, z: 27.5, heading: Math.PI },
};

export function LabWorldCanvas({
  data,
  paused,
  soundEnabled,
  cameraMode,
  waypoint,
  resetNonce,
  pulseNonce,
  teleportRequest,
  inputRef,
  onTelemetryDom,
  onActiveZoneChange,
  onWorldReady,
  onEventNotice,
}: LabWorldCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const cameraModeRef = useRef<WorldCameraMode>(cameraMode);
  cameraModeRef.current = cameraMode;
  const waypointRef = useRef<WorldWaypoint | null>(waypoint);
  waypointRef.current = waypoint;

  const audioRef = useRef<WorldAudioEngine | null>(null);
  const resetHandlerRef = useRef<(() => void) | null>(null);
  const pulseHandlerRef = useRef<(() => void) | null>(null);
  const teleportHandlerRef = useRef<((d: WorldDistrictId) => void) | null>(null);

  const onTelemetryRef = useRef(onTelemetryDom);
  onTelemetryRef.current = onTelemetryDom;
  const onZoneChangeRef = useRef(onActiveZoneChange);
  onZoneChangeRef.current = onActiveZoneChange;
  const onWorldReadyRef = useRef(onWorldReady);
  onWorldReadyRef.current = onWorldReady;
  const onEventRef = useRef(onEventNotice);
  onEventRef.current = onEventNotice;

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    if (resetNonce > 0) resetHandlerRef.current?.();
  }, [resetNonce]);

  useEffect(() => {
    if (pulseNonce > 0) pulseHandlerRef.current?.();
  }, [pulseNonce]);

  useEffect(() => {
    if (teleportRequest && teleportRequest.nonce > 0) {
      teleportHandlerRef.current?.(teleportRequest.district);
    }
  }, [teleportRequest]);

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
    renderer.toneMappingExposure = 1.18;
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
      240
    );

    const world = buildObsidianProvingGround(scene, data, isCoarse);
    const env = buildProvingGroundEnvironment(renderer, scene, isCoarse, world.colliders);
    const rover = createObsidianRover(scene, isCoarse);
    const effects = createWorldEffects(scene, isCoarse);
    scene.add(rover.root);

    const audio = createWorldAudioEngine(soundEnabledRef.current);
    audioRef.current = audio;

    onWorldReadyRef.current(world.minimapBlips);

    const car = createInitialCarState();
    const strikeFlag = { value: false };
    const discoveredSet = new Set<string>();
    const totalProjects = world.zones.filter((z) => z.kind === 'project').length;

    // Cinematic elevated arrival camera start -> swoops smoothly into gameplay view over 1.35s
    const camPos = new THREE.Vector3(car.x + 26, 32, car.z + 30);
    const camLook = new THREE.Vector3(car.x, 1.5, car.z - 6);
    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();
    let arrivalAge = 0;

    camera.position.copy(camPos);
    camera.lookAt(camLook);

    let lastZoneId: string | null = null;
    let disposed = false;

    resetHandlerRef.current = () => {
      resetCarState(car);
      resetKnockables(world.knockables);
      effects.clearSkids();
      effects.triggerShockwave(car.x, car.z, '#FF4D1C');
      strikeFlag.value = false;
      if (lastZoneId !== null) {
        lastZoneId = null;
        onZoneChangeRef.current(null);
      }
      onEventRef.current('Proving Ground', 'Reset complete');
    };

    pulseHandlerRef.current = () => {
      const blasted = applyShockwavePulse(car, world.knockables);
      effects.triggerShockwave(car.x, car.z, '#FF4D1C');
      audio.playShockwave();
      if (blasted > 0) {
        onEventRef.current('Shockwave', `${blasted} objects launched`);
      }
    };

    teleportHandlerRef.current = (district) => {
      const target = DISTRICT_SPAWNS[district];
      resetCarState(car, target.x, target.z, target.heading);
      effects.triggerShockwave(car.x, car.z, '#FF4D1C');
      audio.playZoneLock();
      onEventRef.current('Sector Jump', district.toUpperCase());
    };

    const onVisibility = () => {
      audio.setTemporarilyMuted(document.hidden);
    };
    document.addEventListener('visibilitychange', onVisibility);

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
      carX: car.x / WORLD_HALF_EXTENT,
      carZ: car.z / WORLD_HALF_EXTENT,
      carHeading: car.heading,
      knockedCount: 0,
      discoveredProjects: 0,
      totalProjects,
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
        arrivalAge += dt;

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
            onBoostPad: () => {
              audio.playBoostPad();
              effects.triggerShockwave(car.x, car.z, '#FF4D1C');
            },
            onLanding: (intensity, airtimeSec) => {
              audio.playLanding(intensity);
              if (intensity > 0.45) {
                effects.triggerShockwave(car.x, car.z, '#F4F2ED');
              }
              if (airtimeSec >= 0.48) {
                onEventRef.current('Airtime', `${airtimeSec.toFixed(1)}s flight`);
              }
            },
            onDriftComplete: (meters) => {
              onEventRef.current('Apex Drift', `${meters}m slide`);
            },
            onStrike: () => {
              audio.playStrike();
              onEventRef.current('Bowling Strike', '10-pin sweep');
            },
          },
          strikeFlag
        );

        rover.update(car, dt, elapsed, waypointRef.current);
        effects.update(car, dt);
        world.updateVisuals(elapsed, activeZone?.id ?? null);
        env.update(elapsed);

        audio.updateCar(
          Math.hypot(car.vx, car.vz),
          car.drifting,
          car.boosting,
          car.grounded
        );

        const nextZoneId = activeZone?.id ?? null;
        if (nextZoneId !== lastZoneId) {
          lastZoneId = nextZoneId;
          if (activeZone) {
            audio.playZoneLock();
            if (activeZone.kind === 'project' && !discoveredSet.has(activeZone.id)) {
              discoveredSet.add(activeZone.id);
              onEventRef.current(
                'Work Discovered',
                `${discoveredSet.size} / ${totalProjects} · ${activeZone.label}`
              );
            }
          }
          onZoneChangeRef.current(activeZone);
        }

        // Multi-mode camera framing (Isometric / Dynamic Chase / Architectural Overview)
        const isPortrait = camera.aspect < 0.85;
        const zoomScale = isPortrait ? 1.24 : 1.0;
        const lookAheadX = car.vx * 0.24;
        const lookAheadZ = car.vz * 0.24;
        const mode = cameraModeRef.current;

        if (mode === 'chase') {
          const sinH = Math.sin(car.heading);
          const cosH = Math.cos(car.heading);
          const distBack = (isPortrait ? 10.4 : 8.2) + (car.boosting ? 1.1 : 0);
          desiredPos.set(
            car.x + sinH * distBack,
            car.y + (isPortrait ? 4.4 : 3.5),
            car.z + cosH * distBack
          );
          desiredLook.set(
            car.x - sinH * 7.2,
            car.y + 1.1,
            car.z - cosH * 7.2
          );
        } else if (mode === 'overview') {
          desiredPos.set(
            car.x + 21 * zoomScale + lookAheadX * 0.4,
            car.y + 29 * zoomScale,
            car.z + 25 * zoomScale + lookAheadZ * 0.4
          );
          desiredLook.set(car.x + lookAheadX * 0.7, car.y + 0.5, car.z + lookAheadZ * 0.7);
        } else {
          desiredPos.set(
            car.x + 14 * zoomScale + lookAheadX * 0.55,
            car.y + 15.5 * zoomScale + (car.boosting ? -0.75 : 0),
            car.z + 16 * zoomScale + lookAheadZ * 0.55
          );
          desiredLook.set(car.x + lookAheadX, car.y + 0.65, car.z + lookAheadZ);
        }

        const followSpeed = arrivalAge < 1.35 ? 3.2 : mode === 'chase' ? 7.2 : 5.8;
        camPos.lerp(desiredPos, 1 - Math.exp(-followSpeed * dt));
        camLook.lerp(desiredLook, 1 - Math.exp(-(followSpeed + 2.4) * dt));

        if (car.shake > 0.005) {
          camera.position.set(
            camPos.x + (Math.random() - 0.5) * car.shake,
            camPos.y + (Math.random() - 0.5) * car.shake,
            camPos.z + (Math.random() - 0.5) * car.shake
          );
        } else {
          camera.position.copy(camPos);
        }

        const baseFov = mode === 'chase' ? 54 : 42;
        const targetFov =
          baseFov + (car.boosting ? 6.5 : Math.min(3.8, Math.abs(car.speed) * 0.13));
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
        telemetry.discoveredProjects = discoveredSet.size;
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
      pulseHandlerRef.current = null;
      teleportHandlerRef.current = null;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      audio.dispose();
      audioRef.current = null;
      effects.dispose();
      rover.dispose();
      env.dispose();
      world.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [data, inputRef]);

  return <div ref={hostRef} className="fixed inset-0 z-0 select-none" />;
}
