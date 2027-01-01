import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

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
 * Upgraded Lusion-grade PBR sculptural physics swarm:
 * - 18 clearcoat studio forms (obsidian chrome, electric cobalt lacquer, vermilion ceramic, liquid silver)
 * - 3 interactive Hero playground physics modes (Magnetic / Zero-G / Vortex)
 * - Delicate architectural wireframe halo orbiting during the Obsidian Philosophy act
 * - Clean stage separation across Alabaster Hero -> Obsidian Philosophy -> Alabaster Work -> Cobalt Footer
 */
export function createV3PhysicsCluster(
  renderer: THREE.WebGLRenderer,
  isCoarse: boolean
): V3PhysicsCluster {
  let envRT: THREE.WebGLRenderTarget | null = null;
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    envRT = pmrem.fromScene(roomEnv, 0.032);
    roomEnv.dispose();
    pmrem.dispose();
  } catch {
    envRT = null;
  }

  const group = new THREE.Group();

  const keyLight = new THREE.DirectionalLight('#fffbf4', 2.4);
  keyLight.position.set(-4.5, 6.2, 5.8);
  group.add(keyLight);

  const cobaltFill = new THREE.PointLight('#2655FF', 4.5, 20, 1.5);
  cobaltFill.position.set(5.4, -1.6, 3.8);
  group.add(cobaltFill);

  const vermilionRim = new THREE.PointLight('#FF4D1C', 4.8, 20, 1.5);
  vermilionRim.position.set(-5.0, -2.4, -2.4);
  group.add(vermilionRim);

  // Delicate darkroom architectural wireframe rings (visible only in Obsidian Philosophy act)
  const haloGroup = new THREE.Group();
  const haloGeos: THREE.BufferGeometry[] = [];
  const haloMats: THREE.LineBasicMaterial[] = [];
  const ringConfigs = [
    { r: 3.9, rx: 0.48, ry: 0.2, color: 0xf4f2ed },
    { r: 4.45, rx: -0.36, ry: -0.38, color: 0x2655ff },
  ];
  for (const cfg of ringConfigs) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * cfg.r, Math.sin(a) * cfg.r, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: cfg.color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const line = new THREE.Line(geo, mat);
    line.rotation.set(cfg.rx, cfg.ry, 0);
    haloGroup.add(line);
    haloGeos.push(geo);
    haloMats.push(mat);
  }
  haloGroup.position.set(0, 0, -2.4);
  group.add(haloGroup);

  const geoSphere = new THREE.SphereGeometry(0.41, isCoarse ? 22 : 32, isCoarse ? 16 : 24);
  const geoCapsule = new THREE.CapsuleGeometry(0.27, 0.56, isCoarse ? 10 : 16, isCoarse ? 20 : 28);
  const geoTorus = new THREE.TorusGeometry(0.42, 0.155, isCoarse ? 16 : 24, isCoarse ? 32 : 48);
  const geoRing = new THREE.TorusGeometry(0.52, 0.072, isCoarse ? 14 : 20, isCoarse ? 32 : 48);
  const geometries = [geoSphere, geoCapsule, geoTorus, geoRing];

  const matObsidian = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#0B0D12'), metalness: 0.9, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.5 });
  const matCobalt = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#1A4BFF'), emissive: new THREE.Color('#1A4BFF'), emissiveIntensity: 0.02, metalness: 0.22, roughness: 0.1, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.35 });
  const matVermilion = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#FF4D1C'), emissive: new THREE.Color('#FF4D1C'), emissiveIntensity: 0.03, metalness: 0.14, roughness: 0.13, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.3 });
  const matChrome = new THREE.MeshPhysicalMaterial({ color: new THREE.Color('#EFECE6'), metalness: 0.95, roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.65 });
  const materials = [matObsidian, matCobalt, matVermilion, matChrome];

  const count = isCoarse ? 10 : 18;
  const bodies: PhysicsBody[] = [];

  for (let i = 0; i < count; i++) {
    const geoPick = i % 4 === 0 ? geoTorus : i % 4 === 1 ? geoCapsule : i % 4 === 2 ? geoSphere : geoRing;
    const matPick =
      i % 5 === 0
        ? matVermilion
        : i % 5 === 1 || i % 5 === 4
          ? matObsidian
          : i % 5 === 2
            ? matCobalt
            : matChrome;

    const scale = 0.74 + ((i * 37) % 10) * 0.046;
    const mesh = new THREE.Mesh(geoPick, matPick);
    mesh.scale.setScalar(scale);

    // Start clustered tightly at center so intro burst feels explosive on reveal
    const pos = new THREE.Vector3(
      (Math.sin(i * 3.1) * 0.45),
      (Math.cos(i * 2.3) * 0.45),
      (Math.sin(i * 1.7) * 0.35) - 0.5
    );
    mesh.position.copy(pos);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    group.add(mesh);

    const radius = (geoPick === geoRing ? 0.53 : geoPick === geoCapsule ? 0.47 : 0.44) * scale;
    bodies.push({
      mesh,
      pos,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(Math.sin(i * 2.1) * 0.35, Math.cos(i * 1.7) * 0.42, Math.sin(i * 0.9) * 0.25),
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
    // Normalized act weights (always sum cleanly)
    const wMani = Math.max(0, Math.min(1, darkness * (1 - cobalt)));
    const wFoot = Math.max(0, Math.min(1, cobalt));
    const wWork = Math.max(0, Math.min(1, workWeight * (1 - wMani) * (1 - wFoot)));
    const wHero = Math.max(0, 1 - wMani - wWork - wFoot);

    const workHide = smoothstep(0.32, 0.78, wWork);
    const scaleMul = Math.max(0, (1 - workHide) * (isMobile ? (1 - wFoot * 0.2) : 1));

    // Halo rings strictly in Obsidian Philosophy act
    const haloAlpha = Math.max(0, darkness - cobalt);
    haloGroup.visible = haloAlpha > 0.02;
    if (haloGroup.visible) {
      haloGroup.rotation.z = elapsed * 0.045;
      haloGroup.rotation.y = Math.sin(elapsed * 0.15) * 0.18;
      haloMats[0].opacity = haloAlpha * 0.14;
      haloMats[1].opacity = haloAlpha * 0.24;
    }

    // Fast path while deep inside Featured Archive (all 18 meshes hidden): skip N^2 collisions & trig
    if (scaleMul <= 0.03) {
      if (bodiesVisible) {
        for (let i = 0; i < bodies.length; i++) bodies[i].mesh.visible = false;
        bodiesVisible = false;
      }
      return 0;
    }

    // Clean lighting calibration: crisp light gallery -> true pitch obsidian -> royal cobalt footer
    keyLight.intensity = THREE.MathUtils.lerp(2.4, 1.35, darkness) + cobalt * 0.75;
    cobaltFill.intensity = THREE.MathUtils.lerp(3.6, 7.6, darkness) + cobalt * 5.0;
    vermilionRim.intensity = THREE.MathUtils.lerp(3.8, 8.2, darkness) + cobalt * 3.5;

    matCobalt.emissiveIntensity = THREE.MathUtils.lerp(0.02, 0.34, darkness) + cobalt * 0.14;
    matVermilion.emissiveIntensity = THREE.MathUtils.lerp(0.03, 0.40, darkness) + cobalt * 0.22;
    matObsidian.envMapIntensity = THREE.MathUtils.lerp(1.55, 1.05, darkness) + cobalt * 0.55;
    matChrome.envMapIntensity = THREE.MathUtils.lerp(1.65, 0.78, darkness) + cobalt * 0.7;

    if (pointerActive) {
      rayDir.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const tPlane = (-0.5 - camera.position.z) / Math.min(-0.001, rayDir.z);
      cursorWorld.copy(camera.position).addScaledVector(rayDir, THREE.MathUtils.clamp(tPlane, 2, 14));
    } else {
      cursorWorld.set(99, 99, -0.5);
    }

    const cursorSpeed = pointerVel.length();
    const cursorRadius = isMobile ? 1.0 : 1.42 + Math.min(cursorSpeed * 0.35, 0.65);
    const clampedDt = Math.min(0.033, dt);
    const isZeroG = wHero > 0.65 && mode === 'zero-g';
    const isVortex = wHero > 0.65 && mode === 'vortex';
    const springK = isZeroG ? 0.32 : isVortex ? 7.2 : 5.4;
    const damp = Math.exp(-(isZeroG ? 0.65 : 3.5) * clampedDt);
    const scrollKickY = THREE.MathUtils.clamp(scrollVel * 0.5, -2.0, 2.0);
    const boundX = isMobile ? 1.85 : 4.2;
    const boundYMin = isMobile ? -0.35 : -2.35;
    const boundYMax = isMobile ? 2.15 : 2.35;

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
      const orbitT = elapsed * (0.25 + (i % 3) * 0.05) + b.ringAngle;
      let tx = 0;
      let ty = 0;
      let tz = 0;

      if (useHero) {
        if (isVortex) {
          const vx = pointerActive ? THREE.MathUtils.clamp(cursorWorld.x, -2.6, 2.6) : 0;
          const vy = pointerActive ? THREE.MathUtils.clamp(cursorWorld.y, -1.4, 1.4) : (isMobile ? 0.65 : 0);
          const vR = (isMobile ? 1.02 : 1.72) + (i % 3) * 0.24;
          const vA = b.ringAngle + elapsed * (1.35 + (i % 2) * 0.45);
          heroPos.set(vx + Math.cos(vA) * vR, vy + Math.sin(vA) * (vR * 0.68), Math.sin(vA * 2) * 0.65 - 0.7);
        } else {
          const heroR = isMobile ? 0.94 : 1.56;
          heroPos.set(
            Math.cos(orbitT * 0.7 + b.seed) * heroR * (0.58 + 0.42 * Math.sin(b.seed)),
            (isMobile ? 0.74 : 0.02) + Math.sin(orbitT * 0.55 + b.seed * 1.4) * heroR * 0.52,
            Math.sin(orbitT * 0.6 + b.seed) * 0.65 - (isMobile ? 0.85 : 0.65)
          );
        }
        tx += heroPos.x * wHero;
        ty += heroPos.y * wHero;
        tz += heroPos.z * wHero;
      }

      if (useMani) {
        let mx = 0;
        let my = 0;
        let mz = 0;
        if (mW1 > 0.001) {
          const colSlot = (i / bodies.length) * 2 - 1;
          const pillarFlow = ((((colSlot + elapsed * 0.16 * b.sideSign) % 2) + 2) % 2) - 1;
          pillarPos.set(
            b.sideSign * (isMobile ? 2.55 : 4.25) + Math.sin(elapsed * 0.7 + b.seed) * 0.28,
            pillarFlow * (isMobile ? 2.85 : 2.95),
            Math.cos(pillarFlow * Math.PI + b.seed) * 0.8 - (isMobile ? 2.0 : 1.35)
          );
          mx += pillarPos.x * mW1;
          my += pillarPos.y * mW1;
          mz += pillarPos.z * mW1;
        }
        if (mW2 > 0.001) {
          const tunnelCycle = ((i / bodies.length) + elapsed * 0.22 + manifestoProgress * 1.4) % 1;
          const tunnelZ = (isMobile ? -6.8 : -6.2) + tunnelCycle * (isMobile ? 7.0 : 9.6);
          const tunnelAngle = b.ringAngle + tunnelCycle * Math.PI * 1.65;
          const tunnelR = (isMobile ? 2.75 : 3.25) * (0.86 + tunnelCycle * 0.34);
          tunnelPos.set(
            Math.cos(tunnelAngle) * tunnelR,
            Math.sin(tunnelAngle) * (tunnelR * (isMobile ? 0.82 : 0.64)),
            tunnelZ
          );
          mx += tunnelPos.x * mW2;
          my += tunnelPos.y * mW2;
          mz += tunnelPos.z * mW2;
        }
        if (mW3 > 0.001) {
          const laneIdx = Math.floor(i / 2) / Math.max(1, Math.floor(bodies.length / 2) - 1);
          const waveX = (laneIdx * 2 - 1) * (isMobile ? 2.65 : 4.85);
          const wavePhase = laneIdx * Math.PI * 2.2 - elapsed * 1.65 * b.ringLayer;
          wavePos.set(
            waveX,
            b.ringLayer * (isMobile ? 2.45 : 1.85) + Math.sin(wavePhase) * 0.42,
            Math.cos(wavePhase) * 0.8 - (isMobile ? 1.95 : 1.45)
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
        const edgeX = isMobile ? b.sideSign * 5.2 : b.sideSign * 8.2;
        workPos.set(
          edgeX + Math.sin(elapsed * 0.4 + b.seed) * 0.25,
          Math.cos(orbitT * 0.5 + b.seed) * 2.2,
          -4.6
        );
        tx += workPos.x * wWork;
        ty += workPos.y * wWork;
        tz += workPos.z * wWork;
      }

      if (useFoot) {
        const fAngle = b.ringAngle + elapsed * 0.42;
        const fR = isMobile ? 1.14 : 1.72;
        footerPos.set(
          (isMobile ? 0.04 : 2.38) + Math.cos(fAngle) * fR,
          (isMobile ? -0.02 : 0.82) + Math.sin(fAngle) * (fR * (isMobile ? 0.36 : 0.52)),
          Math.sin(fAngle * 2.0 + b.seed) * 0.42 - (isMobile ? 2.05 : 1.65)
        );
        tx += footerPos.x * wFoot;
        ty += footerPos.y * wFoot;
        tz += footerPos.z * wFoot;
      }

      b.target.set(tx, ty, tz);

      b.vel.x += (b.target.x - b.pos.x) * springK * clampedDt;
      b.vel.y += ((b.target.y - b.pos.y) * springK + scrollKickY * (0.35 + (i % 3) * 0.18)) * clampedDt;
      b.vel.z += (b.target.z - b.pos.z) * springK * clampedDt;

      // In Zero-G mode, bounce gently off viewport glass walls (including depth bounds)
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
          const force = (12.0 + cursorSpeed * 7.5) * push;
          b.vel.addScaledVector(delta, force * clampedDt * 18);
          b.vel.x += pointerVel.x * push * 0.36;
          b.vel.y += pointerVel.y * push * 0.36;
          b.rotVel.x += pointerVel.y * push * 0.45;
          b.rotVel.y += pointerVel.x * push * 0.45;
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

    // Elastic sphere-sphere collision resolution
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        delta.subVectors(b.pos, a.pos);
        const distSq = delta.lengthSq();
        const minDist = a.radius + b.radius + 0.06;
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
      const liveScale = b.baseScale * scaleMul;
      b.mesh.visible = true;
      b.mesh.scale.setScalar(liveScale);
      b.mesh.rotation.x += (b.rotVel.x + b.vel.y * 0.25) * clampedDt;
      b.mesh.rotation.y += (b.rotVel.y + b.vel.x * 0.25) * clampedDt;
      b.mesh.rotation.z += b.rotVel.z * clampedDt;
      b.rotVel.multiplyScalar(Math.exp(-0.42 * clampedDt));
      if (b.rotVel.lengthSq() < 0.08) {
        b.rotVel.set(Math.sin(b.seed) * 0.26, Math.cos(b.seed) * 0.3, Math.sin(b.seed * 0.6) * 0.2);
      }
    }

    return maxBump;
  };

  const blast = (worldOrigin: THREE.Vector3, power = 1.0) => {
    for (const b of bodies) {
      delta.subVectors(b.pos, worldOrigin);
      const dist = Math.max(0.42, delta.length());
      delta.divideScalar(dist);
      const strength = Math.min(11.5, (12.0 * power) / dist);
      b.vel.addScaledVector(delta, strength);
      b.rotVel.x += (Math.random() - 0.5) * 5.0 * power;
      b.rotVel.y += (Math.random() - 0.5) * 5.0 * power;
    }
  };

  return {
    group,
    envTexture: envRT ? envRT.texture : null,
    update,
    blast,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      haloGeos.forEach((g) => g.dispose());
      haloMats.forEach((m) => m.dispose());
      envRT?.dispose();
    },
  };
}
