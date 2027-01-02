import * as THREE from 'three';
import { createV3ClusterAssets, createV3StudioEnvironment } from './v3StudioEnv';
import { createV3SculptGeometries } from './v3SculptGeometries';

export type V3PhysicsMode = 'magnetic' | 'zero-g' | 'vortex';

interface PhysicsBody {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  target: THREE.Vector3;
  baseScale: number;
  radius: number;
  seed: number;
  ringAngle: number;
  ringLayer: number;
  sideSign: number;
}

export interface V3PhysicsCluster {
  group: THREE.Group;
  envTexture: THREE.Texture | null;
  update: (params: {
    dt: number;
    elapsed: number;
    darkness: number;
    cobalt: number;
    workWeight: number;
    manifestoProgress: number;
    scrollVel: number;
    mode: V3PhysicsMode;
    camera: THREE.PerspectiveCamera;
    pointerNdc: THREE.Vector2;
    pointerVel: THREE.Vector2;
    pointerActive: boolean;
    isMobile: boolean;
  }) => number;
  blast: (worldOrigin: THREE.Vector3, power?: number) => void;
  dispose: () => void;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(0.0001, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Award-grade Edition v3 sculptural physics & centerpiece system:
 * - Custom architectural studio light-bar IBL (zero muddy gray RoomEnvironment)
 * - Signature central liquid-chrome Trefoil Knot centerpiece + 16 bespoke procedural satellites
 *   (fluted rings, organic liquid pebbles, faceted prisms, twisted knots)
 * - Peripheral framing clearance in Obsidian Philosophy so typography stays razor-legible
 * - Subtle 3D spatial depth dust field + dual orbital drafting rings
 */
export function createV3PhysicsCluster(
  renderer: THREE.WebGLRenderer,
  isCoarse: boolean
): V3PhysicsCluster {
  const envRT = createV3StudioEnvironment(renderer);
  const group = new THREE.Group();
  const assets = createV3ClusterAssets(group, isCoarse);
  const {
    keyLight,
    cobaltFill,
    vermilionRim,
    haloGroup,
    haloMats,
    dustPoints,
    dustMat,
    matCenterpiece,
    matObsidian,
    matCobalt,
    matVermilion,
    matLiquidChrome,
  } = assets;

  const sculptGeos = createV3SculptGeometries(isCoarse);

  // Signature Central Sculptural Trefoil Ribbon (hero anchor + ambient darkroom totem)
  const centerpieceMesh = new THREE.Mesh(sculptGeos.centerpiece, matCenterpiece);
  centerpieceMesh.position.set(0, 0, -1.15);
  group.add(centerpieceMesh);
  const centerPos = new THREE.Vector3(0, 0, -1.15);
  const centerVel = new THREE.Vector3();
  const centerLightSilver = new THREE.Color('#D8DCE6');
  const centerDarkObsidian = new THREE.Color('#0E111B');

  const count = isCoarse ? 10 : 16;
  const bodies: PhysicsBody[] = [];
  const geoPool = [
    sculptGeos.flutedRing,
    sculptGeos.liquidPebble,
    sculptGeos.facetedPrism,
    sculptGeos.twistedTorus,
  ];
  const matPool = [matObsidian, matLiquidChrome, matCobalt, matObsidian, matVermilion];

  for (let i = 0; i < count; i++) {
    const geoPick = geoPool[i % geoPool.length];
    const matPick = matPool[i % matPool.length];
    const scale = 0.68 + ((i * 37) % 10) * 0.042;
    const mesh = new THREE.Mesh(geoPick, matPick);
    mesh.scale.setScalar(scale);

    const pos = new THREE.Vector3(
      Math.sin(i * 3.1) * 0.5,
      Math.cos(i * 2.3) * 0.5,
      Math.sin(i * 1.7) * 0.4 - 0.6
    );
    mesh.position.copy(pos);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    group.add(mesh);

    const radius = (geoPick === sculptGeos.flutedRing ? 0.50 : 0.44) * scale;
    bodies.push({
      mesh,
      pos,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(Math.sin(i * 2.1) * 0.34, Math.cos(i * 1.7) * 0.40, Math.sin(i * 0.9) * 0.24),
      target: new THREE.Vector3(),
      baseScale: scale,
      radius,
      seed: i * 1.37 + 0.4,
      ringAngle: (i / count) * Math.PI * 2,
      ringLayer: i % 2 === 0 ? 1 : -1,
      sideSign: i % 2 === 0 ? -1 : 1,
    });
  }

  const cursorWorld = new THREE.Vector3(99, 99, 0);
  const rayDir = new THREE.Vector3();
  const delta = new THREE.Vector3();
  const heroPos = new THREE.Vector3();
  const maniPos = new THREE.Vector3();
  const pillarPos = new THREE.Vector3();
  const tunnelPos = new THREE.Vector3();
  const wavePos = new THREE.Vector3();
  const workPos = new THREE.Vector3();
  const footerPos = new THREE.Vector3();
  let bodiesVisible = true;

  const update: V3PhysicsCluster['update'] = ({
    dt,
    elapsed,
    darkness,
    cobalt,
    workWeight,
    manifestoProgress,
    scrollVel,
    mode,
    camera,
    pointerNdc,
    pointerVel,
    pointerActive,
    isMobile,
  }) => {
    const wMani = Math.max(0, Math.min(1, darkness * (1 - cobalt)));
    const wFoot = Math.max(0, Math.min(1, cobalt));
    const wWork = Math.max(0, Math.min(1, workWeight * (1 - wMani) * (1 - wFoot)));
    const wHero = Math.max(0, 1 - wMani - wWork - wFoot);

    const workHide = smoothstep(0.32, 0.78, wWork);
    const scaleMul = Math.max(0, (1 - workHide) * (isMobile ? 1 - wFoot * 0.2 : 1));

    const haloAlpha = Math.max(wHero * 0.28, Math.max(0, darkness - cobalt));
    haloGroup.visible = haloAlpha > 0.02 && scaleMul > 0.05;
    if (haloGroup.visible) {
      haloGroup.rotation.z = elapsed * 0.04;
      haloGroup.rotation.y = Math.sin(elapsed * 0.14) * 0.22 + pointerNdc.x * 0.14;
      haloGroup.rotation.x = pointerNdc.y * 0.08;
      haloMats[0].opacity = haloAlpha * (darkness > 0.2 ? 0.18 : 0.10);
      haloMats[1].opacity = haloAlpha * 0.28;
      haloMats[2].opacity = haloAlpha * (darkness > 0.2 ? 0.18 : 0.08);
    }

    dustPoints.visible = darkness > 0.12 || cobalt > 0.12;
    if (dustPoints.visible) {
      dustMat.opacity = Math.max(darkness, cobalt) * 0.32 * (1 - workHide);
      dustPoints.rotation.y = elapsed * 0.022 + pointerNdc.x * 0.08;
      dustPoints.rotation.x = pointerNdc.y * 0.05;
    }

    if (scaleMul <= 0.03) {
      if (bodiesVisible) {
        centerpieceMesh.visible = false;
        for (let i = 0; i < bodies.length; i++) bodies[i].mesh.visible = false;
        bodiesVisible = false;
      }
      return 0;
    }

    // Precision studio lighting calibration (rich saturated colors, never washed-out pastel)
    keyLight.intensity = THREE.MathUtils.lerp(2.8, 1.85, darkness) + cobalt * 0.9;
    cobaltFill.intensity = THREE.MathUtils.lerp(4.5, 9.2, darkness) + cobalt * 6.0;
    vermilionRim.intensity = THREE.MathUtils.lerp(4.2, 8.8, darkness) + cobalt * 4.5;

    matCobalt.emissiveIntensity = THREE.MathUtils.lerp(0.02, 0.18, darkness) + cobalt * 0.10;
    matVermilion.emissiveIntensity = THREE.MathUtils.lerp(0.02, 0.16, darkness) + cobalt * 0.10;
    matObsidian.envMapIntensity = THREE.MathUtils.lerp(1.75, 1.45, darkness) + cobalt * 0.45;
    matLiquidChrome.envMapIntensity = THREE.MathUtils.lerp(1.95, 1.35, darkness) + cobalt * 0.65;
    matCenterpiece.color.lerpColors(centerLightSilver, centerDarkObsidian, Math.max(darkness, cobalt * 0.5));
    matCenterpiece.envMapIntensity = THREE.MathUtils.lerp(1.85, 1.55, darkness) + cobalt * 0.65;

    if (pointerActive) {
      rayDir.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const tPlane = (-0.5 - camera.position.z) / Math.min(-0.001, rayDir.z);
      cursorWorld.copy(camera.position).addScaledVector(rayDir, THREE.MathUtils.clamp(tPlane, 2, 14));
    } else {
      cursorWorld.set(99, 99, -0.5);
    }

    const cursorSpeed = pointerVel.length();
    const cursorRadius = isMobile ? 1.0 : 1.55 + Math.min(cursorSpeed * 0.38, 0.72);
    const clampedDt = Math.min(0.033, dt);
    const isZeroG = wHero > 0.65 && mode === 'zero-g';
    const isVortex = wHero > 0.65 && mode === 'vortex';
    const springK = isZeroG ? 0.32 : isVortex ? 7.6 : 5.6;
    const damp = Math.exp(-(isZeroG ? 0.62 : 3.4) * clampedDt);
    const scrollKickY = THREE.MathUtils.clamp(scrollVel * 0.52, -2.1, 2.1);
    const boundX = isMobile ? 1.85 : 4.4;
    const boundYMin = isMobile ? -0.35 : -2.4;
    const boundYMax = isMobile ? 2.15 : 2.4;

    // Signature Centerpiece choreography: hero sculptural core -> recessed darkroom monument -> cobalt footer crest
    const cTargetX = (isMobile ? 0 : 2.38 * wFoot) + pointerNdc.x * 0.32 * wHero;
    const cTargetY = (isMobile ? 0.72 * wHero - 0.05 * wFoot : 0.04 * wHero + 0.78 * wFoot) + pointerNdc.y * 0.22 * wHero;
    const cTargetZ = -0.95 * wHero - 3.65 * wMani - 5.2 * wWork - 1.75 * wFoot;
    centerVel.x = (centerVel.x + (cTargetX - centerPos.x) * 4.8 * clampedDt) * Math.exp(-3.8 * clampedDt);
    centerVel.y = (centerVel.y + (cTargetY - centerPos.y) * 4.8 * clampedDt) * Math.exp(-3.8 * clampedDt);
    centerVel.z = (centerVel.z + (cTargetZ - centerPos.z) * 4.8 * clampedDt) * Math.exp(-3.8 * clampedDt);
    centerPos.addScaledVector(centerVel, clampedDt);
    centerpieceMesh.visible = true;
    centerpieceMesh.position.copy(centerPos);
    const centerScale = (isMobile ? 0.72 : 1.04) * scaleMul * (1 - wMani * 0.38);
    centerpieceMesh.scale.setScalar(Math.max(0.01, centerScale));
    centerpieceMesh.rotation.y = elapsed * 0.26 + scrollVel * 0.22 + pointerNdc.x * 0.45;
    centerpieceMesh.rotation.x = Math.sin(elapsed * 0.21) * 0.32 - pointerNdc.y * 0.32;
    centerpieceMesh.rotation.z = elapsed * 0.11;

    const useHero = wHero > 0.001;
    const useMani = wMani > 0.001;
    const useWork = wWork > 0.001;
    const useFoot = wFoot > 0.001;
    const mToTunnel = useMani ? smoothstep(0.24, 0.40, manifestoProgress) : 0;
    const mToWave = useMani ? smoothstep(0.60, 0.76, manifestoProgress) : 0;
    const mW1 = 1 - mToTunnel;
    const mW2 = mToTunnel * (1 - mToWave);
    const mW3 = mToWave;

    let maxBump = 0;

    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const orbitT = elapsed * (0.26 + (i % 3) * 0.05) + b.ringAngle;
      let tx = 0;
      let ty = 0;
      let tz = 0;

      if (useHero) {
        if (isVortex) {
          const vx = pointerActive ? THREE.MathUtils.clamp(cursorWorld.x, -2.6, 2.6) : 0;
          const vy = pointerActive ? THREE.MathUtils.clamp(cursorWorld.y, -1.4, 1.4) : isMobile ? 0.65 : 0;
          const vR = (isMobile ? 1.15 : 1.95) + (i % 3) * 0.28;
          const vA = b.ringAngle + elapsed * (1.42 + (i % 2) * 0.48);
          heroPos.set(vx + Math.cos(vA) * vR, vy + Math.sin(vA) * (vR * 0.66), Math.sin(vA * 2) * 0.68 - 0.65);
        } else {
          const heroR = isMobile ? 1.24 : 2.15;
          heroPos.set(
            Math.cos(orbitT * 0.68 + b.seed) * heroR * (0.72 + 0.28 * Math.sin(b.seed)),
            (isMobile ? 0.76 : 0.02) + Math.sin(orbitT * 0.54 + b.seed * 1.4) * heroR * 0.56,
            Math.sin(orbitT * 0.58 + b.seed) * 0.85 - (isMobile ? 0.95 : 0.55)
          );
        }
        tx += heroPos.x * wHero;
        ty += heroPos.y * wHero;
        tz += heroPos.z * wHero;
      }

      if (useMani) {
        // Wide peripheral amphitheater so central manifesto headline & subtext stay 100% crisp and unobstructed
        let mx = 0;
        let my = 0;
        let mz = 0;
        if (mW1 > 0.001) {
          const colSlot = (i / bodies.length) * 2 - 1;
          const pillarFlow = ((((colSlot + elapsed * 0.16 * b.sideSign) % 2) + 2) % 2) - 1;
          pillarPos.set(
            b.sideSign * (isMobile ? 2.85 : 4.65) + Math.sin(elapsed * 0.7 + b.seed) * 0.26,
            pillarFlow * (isMobile ? 2.95 : 3.05),
            Math.cos(pillarFlow * Math.PI + b.seed) * 0.85 - (isMobile ? 2.2 : 1.55)
          );
          mx += pillarPos.x * mW1;
          my += pillarPos.y * mW1;
          mz += pillarPos.z * mW1;
        }
        if (mW2 > 0.001) {
          const tunnelCycle = ((i / bodies.length) + elapsed * 0.20 + manifestoProgress * 1.35) % 1;
          const tunnelZ = (isMobile ? -7.0 : -6.6) + tunnelCycle * (isMobile ? 6.8 : 9.4);
          const tunnelAngle = b.ringAngle + tunnelCycle * Math.PI * 1.6;
          const tunnelR = (isMobile ? 3.1 : 3.85) * (0.9 + tunnelCycle * 0.3);
          tunnelPos.set(
            Math.cos(tunnelAngle) * tunnelR,
            Math.sin(tunnelAngle) * (tunnelR * (isMobile ? 0.84 : 0.68)),
            tunnelZ
          );
          mx += tunnelPos.x * mW2;
          my += tunnelPos.y * mW2;
          mz += tunnelPos.z * mW2;
        }
        if (mW3 > 0.001) {
          const laneIdx = Math.floor(i / 2) / Math.max(1, Math.floor(bodies.length / 2) - 1);
          const waveX = (laneIdx * 2 - 1) * (isMobile ? 2.85 : 5.15);
          const wavePhase = laneIdx * Math.PI * 2.2 - elapsed * 1.55 * b.ringLayer;
          wavePos.set(
            waveX,
            b.ringLayer * (isMobile ? 2.65 : 2.15) + Math.sin(wavePhase) * 0.38,
            Math.cos(wavePhase) * 0.8 - (isMobile ? 2.1 : 1.65)
          );
          mx += wavePos.x * mW3;
          my += wavePos.y * mW3;
          mz += wavePos.z * mW3;
        }
        maniPos.set(mx, my, mz);
        tx += maniPos.x * wMani;
        ty += maniPos.y * wMani;
        tz += maniPos.z * wMani;
      }

      if (useWork) {
        const edgeX = isMobile ? b.sideSign * 5.4 : b.sideSign * 8.4;
        workPos.set(
          edgeX + Math.sin(elapsed * 0.4 + b.seed) * 0.25,
          Math.cos(orbitT * 0.5 + b.seed) * 2.2,
          -4.8
        );
        tx += workPos.x * wWork;
        ty += workPos.y * wWork;
        tz += workPos.z * wWork;
      }

      if (useFoot) {
        const fAngle = b.ringAngle + elapsed * 0.42;
        const fR = isMobile ? 1.24 : 1.88;
        footerPos.set(
          (isMobile ? 0.04 : 2.38) + Math.cos(fAngle) * fR,
          (isMobile ? -0.02 : 0.82) + Math.sin(fAngle) * (fR * (isMobile ? 0.38 : 0.54)),
          Math.sin(fAngle * 2.0 + b.seed) * 0.45 - (isMobile ? 2.05 : 1.65)
        );
        tx += footerPos.x * wFoot;
        ty += footerPos.y * wFoot;
        tz += footerPos.z * wFoot;
      }

      b.target.set(tx, ty, tz);
      b.vel.x += (b.target.x - b.pos.x) * springK * clampedDt;
      b.vel.y += ((b.target.y - b.pos.y) * springK + scrollKickY * (0.35 + (i % 3) * 0.18)) * clampedDt;
      b.vel.z += (b.target.z - b.pos.z) * springK * clampedDt;

      if (isZeroG) {
        if (b.pos.x > boundX) { b.pos.x = boundX; b.vel.x = -Math.abs(b.vel.x) * 0.82; }
        else if (b.pos.x < -boundX) { b.pos.x = -boundX; b.vel.x = Math.abs(b.vel.x) * 0.82; }
        if (b.pos.y > boundYMax) { b.pos.y = boundYMax; b.vel.y = -Math.abs(b.vel.y) * 0.82; }
        else if (b.pos.y < boundYMin) { b.pos.y = boundYMin; b.vel.y = Math.abs(b.vel.y) * 0.82; }
        if (b.pos.z > 1.55) { b.pos.z = 1.55; b.vel.z = -Math.abs(b.vel.z) * 0.82; }
        else if (b.pos.z < -2.4) { b.pos.z = -2.4; b.vel.z = Math.abs(b.vel.z) * 0.82; }
      }

      if (pointerActive && wWork < 0.82) {
        delta.subVectors(b.pos, cursorWorld);
        const dist = delta.length();
        const minDist = cursorRadius + b.radius;
        if (dist > 0.0001 && dist < minDist) {
          const push = (minDist - dist) / minDist;
          delta.divideScalar(dist);
          const force = (13.0 + cursorSpeed * 8.2) * push;
          b.vel.addScaledVector(delta, force * clampedDt * 18);
          b.vel.x += pointerVel.x * push * 0.4;
          b.vel.y += pointerVel.y * push * 0.4;
          b.rotVel.x += pointerVel.y * push * 0.55;
          b.rotVel.y += pointerVel.x * push * 0.55;
          if (push * cursorSpeed > maxBump) maxBump = Math.min(1, push * cursorSpeed);
        }
      }

      b.vel.clampLength(0, 18).multiplyScalar(damp);
      b.pos.addScaledVector(b.vel, clampedDt);
      if (!Number.isFinite(b.pos.x) || !Number.isFinite(b.pos.y) || !Number.isFinite(b.pos.z)) {
        b.pos.copy(b.target);
        b.vel.set(0, 0, 0);
      }
    }

    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        delta.subVectors(b.pos, a.pos);
        const distSq = delta.lengthSq();
        const minDist = a.radius + b.radius + 0.08;
        if (distSq > 0.00001 && distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          const overlap = (minDist - dist) * 0.5;
          delta.divideScalar(dist);
          a.pos.addScaledVector(delta, -overlap);
          b.pos.addScaledVector(delta, overlap);
          const relVel =
            (b.vel.x - a.vel.x) * delta.x +
            (b.vel.y - a.vel.y) * delta.y +
            (b.vel.z - a.vel.z) * delta.z;
          if (relVel < 0) {
            const impulse = -relVel * 0.65;
            a.vel.addScaledVector(delta, -impulse);
            b.vel.addScaledVector(delta, impulse);
          }
        }
      }
    }

    bodiesVisible = true;
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      b.mesh.position.copy(b.pos);
      b.mesh.visible = true;
      b.mesh.scale.setScalar(b.baseScale * scaleMul);
      b.mesh.rotation.x += (b.rotVel.x + b.vel.y * 0.28) * clampedDt;
      b.mesh.rotation.y += (b.rotVel.y + b.vel.x * 0.28) * clampedDt;
      b.mesh.rotation.z += b.rotVel.z * clampedDt;
      b.rotVel.multiplyScalar(Math.exp(-0.42 * clampedDt));
      if (b.rotVel.lengthSq() < 0.08) {
        b.rotVel.set(Math.sin(b.seed) * 0.28, Math.cos(b.seed) * 0.32, Math.sin(b.seed * 0.6) * 0.22);
      }
    }

    return maxBump;
  };

  const blast = (worldOrigin: THREE.Vector3, power = 1.0) => {
    for (const b of bodies) {
      delta.subVectors(b.pos, worldOrigin);
      const dist = Math.max(0.42, delta.length());
      delta.divideScalar(dist);
      const strength = Math.min(12.5, (13.0 * power) / dist);
      b.vel.addScaledVector(delta, strength);
      b.rotVel.x += (Math.random() - 0.5) * 5.6 * power;
      b.rotVel.y += (Math.random() - 0.5) * 5.6 * power;
    }
    centerVel.z -= 3.2 * power;
  };

  return {
    group,
    envTexture: envRT ? envRT.texture : null,
    update,
    blast,
    dispose() {
      sculptGeos.all.forEach((g) => g.dispose());
      assets.dispose();
      envRT?.dispose();
    },
  };
}
