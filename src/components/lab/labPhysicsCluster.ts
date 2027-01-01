import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface PhysicsBody {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  target: THREE.Vector3;
  radius: number;
  seed: number;
  ringAngle: number;
  ringLayer: number;
  sideSign: number;
  emissiveMat: THREE.MeshPhysicalMaterial | null;
  baseEmissive: THREE.Color;
}

export interface LabPhysicsCluster {
  group: THREE.Group;
  envTexture: THREE.Texture;
  update: (params: {
    dt: number;
    elapsed: number;
    progress: number;
    darkness: number;
    scrollVel: number;
    overscroll: number;
    camera: THREE.PerspectiveCamera;
    pointerNdc: THREE.Vector2;
    pointerVel: THREE.Vector2;
    pointerActive: boolean;
    isMobile: boolean;
  }) => number; // returns collision energy (0..1) for subtle tactile audio bumps
  blast: (worldOrigin: THREE.Vector3) => void;
  dispose: () => void;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(0.0001, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Glossy Lusion-grade PBR sculptural physics swarm backed by a PMREM RoomEnvironment.
 * 16 machined obsidian-chrome, cobalt lacquer, vermilion ceramic, and liquid-silver forms
 * collide elastically with each other and with a live 3D cursor collider while morphing
 * cleanly across Hero -> Manifesto -> Work -> Contact acts.
 */
export function createLabPhysicsCluster(
  renderer: THREE.WebGLRenderer,
  isCoarse: boolean
): LabPhysicsCluster {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  const envRT = pmrem.fromScene(roomEnv, 0.035);
  roomEnv.dispose();
  pmrem.dispose();

  const group = new THREE.Group();

  // Studio three-point rig (intensities crossfade dynamically with Light <-> Dark stage)
  const keyLight = new THREE.DirectionalLight('#fffbf2', 2.4);
  keyLight.position.set(-4.5, 6.2, 5.5);
  group.add(keyLight);

  const cobaltFill = new THREE.PointLight('#2D5BFF', 5.5, 18, 1.5);
  cobaltFill.position.set(5.2, -1.8, 3.6);
  group.add(cobaltFill);

  const vermilionRim = new THREE.PointLight('#FF4D1C', 6.0, 18, 1.5);
  vermilionRim.position.set(-4.8, -2.5, -2.2);
  group.add(vermilionRim);

  // Sculptural geometries (shared & disposed cleanly)
  const geoSphere = new THREE.SphereGeometry(0.42, isCoarse ? 22 : 32, isCoarse ? 16 : 24);
  const geoCapsule = new THREE.CapsuleGeometry(0.28, 0.56, isCoarse ? 10 : 16, isCoarse ? 20 : 28);
  const geoTorus = new THREE.TorusGeometry(0.42, 0.16, isCoarse ? 16 : 24, isCoarse ? 32 : 48);
  const geoRing = new THREE.TorusGeometry(0.52, 0.075, isCoarse ? 14 : 20, isCoarse ? 32 : 48);
  const geometries = [geoSphere, geoCapsule, geoTorus, geoRing];

  // Physical clearcoat studio materials
  const matObsidian = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0E1016'),
    metalness: 0.88,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.55,
  });

  const matCobalt = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1B4BFF'),
    emissive: new THREE.Color('#1B4BFF'),
    emissiveIntensity: 0.04,
    metalness: 0.22,
    roughness: 0.11,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.4,
  });

  const matVermilion = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FF4D1C'),
    emissive: new THREE.Color('#FF4D1C'),
    emissiveIntensity: 0.06,
    metalness: 0.14,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.35,
  });

  const matChrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#EAE7E0'),
    metalness: 0.94,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.75,
  });

  const materials = [matObsidian, matCobalt, matVermilion, matChrome];

  const count = isCoarse ? 10 : 16;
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

    const scale = 0.78 + ((i * 37) % 10) * 0.048;
    const mesh = new THREE.Mesh(geoPick, matPick);
    mesh.scale.setScalar(scale);

    const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    const initR = 1.45;
    const pos = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta) * initR,
      Math.cos(phi) * initR * 0.85,
      Math.sin(phi) * Math.sin(theta) * initR
    );

    mesh.position.copy(pos);
    mesh.rotation.set(i * 0.7, i * 1.1, i * 0.4);
    group.add(mesh);

    const radius = (geoPick === geoRing ? 0.54 : geoPick === geoCapsule ? 0.48 : 0.45) * scale;
    bodies.push({
      mesh,
      pos,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(
        (Math.sin(i * 2.1) * 0.35),
        (Math.cos(i * 1.7) * 0.42),
        (Math.sin(i * 0.9) * 0.28)
      ),
      target: new THREE.Vector3(),
      radius,
      seed: i * 1.37 + 0.4,
      ringAngle: (i / count) * Math.PI * 2,
      ringLayer: i % 2 === 0 ? 1 : -1,
      sideSign: i % 2 === 0 ? -1 : 1,
      emissiveMat: matPick === matCobalt || matPick === matVermilion ? matPick : null,
      baseEmissive: matPick === matVermilion ? new THREE.Color('#FF4D1C') : new THREE.Color('#1B4BFF'),
    });
  }

  // Scratch vectors (zero per-frame allocations)
  const cursorWorld = new THREE.Vector3(99, 99, 0);
  const rayDir = new THREE.Vector3();
  const delta = new THREE.Vector3();
  const heroPos = new THREE.Vector3();
  const maniPos = new THREE.Vector3();
  const workPos = new THREE.Vector3();
  const contactPos = new THREE.Vector3();

  const update: LabPhysicsCluster['update'] = ({
    dt,
    elapsed,
    progress,
    darkness,
    scrollVel,
    overscroll,
    camera,
    pointerNdc,
    pointerVel,
    pointerActive,
    isMobile,
  }) => {
    // Dynamically tune studio lighting + emissive bloom veins across Light <-> Dark chapters
    keyLight.intensity = THREE.MathUtils.lerp(2.4, 1.35, darkness);
    cobaltFill.intensity = THREE.MathUtils.lerp(3.8, 8.2, darkness);
    vermilionRim.intensity = THREE.MathUtils.lerp(4.0, 9.2, darkness) + overscroll * 10.0;
    matCobalt.emissiveIntensity = THREE.MathUtils.lerp(0.02, 0.36, darkness);
    matVermilion.emissiveIntensity = THREE.MathUtils.lerp(0.03, 0.44, darkness) + overscroll * 0.55;
    matObsidian.envMapIntensity = THREE.MathUtils.lerp(1.55, 1.15, darkness);
    matChrome.envMapIntensity = THREE.MathUtils.lerp(1.65, 0.85, darkness);

    // Act weights across normalized scroll progress [0..1]
    const wManifestoIn = smoothstep(0.14, 0.28, progress);
    const wWorkIn = smoothstep(0.42, 0.56, progress);
    const wContactIn = smoothstep(0.76, 0.90, progress);

    const wHero = 1 - wManifestoIn;
    const wMani = wManifestoIn * (1 - wWorkIn);
    const wWork = wWorkIn * (1 - wContactIn);
    const wContact = wContactIn;

    // Project cursor ray onto the z = 0 interaction plane
    if (pointerActive) {
      rayDir.set(pointerNdc.x, pointerNdc.y, 0.5).unproject(camera).sub(camera.position).normalize();
      const tPlane = (0 - camera.position.z) / Math.min(-0.001, rayDir.z);
      cursorWorld.copy(camera.position).addScaledVector(rayDir, THREE.MathUtils.clamp(tPlane, 2, 14));
    } else {
      cursorWorld.set(99, 99, 0);
    }

    const cursorSpeed = pointerVel.length();
    const cursorRadius = isMobile ? 1.05 : 1.38 + Math.min(cursorSpeed * 0.35, 0.6);
    const clampedDt = Math.min(0.033, dt);
    const springK = 5.4 + overscroll * 4.0;
    const damp = Math.exp(-3.6 * clampedDt);
    const scrollKickY = THREE.MathUtils.clamp(scrollVel * 0.55, -2.2, 2.2);

    let maxBump = 0;

    // 1. Update choreographed targets + spring force + cursor collider
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      const orbitT = elapsed * (0.26 + (i % 3) * 0.05) + b.ringAngle;

      // Act I (Hero): Sculptural magnetic cluster floating centrally inside frame margins
      const heroR = isMobile ? 1.05 : 1.48;
      const hxCenter = 0.0;
      const hyCenter = isMobile ? 0.32 : 0.02;
      heroPos.set(
        hxCenter + Math.cos(orbitT * 0.7 + b.seed) * heroR * (0.55 + 0.42 * Math.sin(b.seed)),
        hyCenter + Math.sin(orbitT * 0.55 + b.seed * 1.4) * heroR * 0.54,
        Math.sin(orbitT * 0.6 + b.seed) * 0.7 - 0.55
      );

      // Act II (Pinned Manifesto): Wide perimeter orbital halo keeping center statement 100% unobstructed
      const ringR = isMobile ? 2.55 : 4.25;
      maniPos.set(
        Math.cos(orbitT) * ringR,
        Math.sin(orbitT) * (isMobile ? 2.1 : 2.35) + b.ringLayer * 0.25,
        Math.cos(orbitT * 2.0 + b.seed) * 0.8 - 1.75
      );

      // Act III (WebGL Work Gallery): Recede cleanly outside the gallery frame so project plates shine undisturbed
      const edgeX = isMobile ? b.sideSign * 4.2 : b.sideSign * 7.2;
      workPos.set(
        edgeX + Math.sin(elapsed * 0.4 + b.seed) * 0.3,
        Math.cos(orbitT * 0.5 + b.seed) * 2.6,
        -4.2 + Math.sin(b.seed) * 0.4
      );

      // Act IV (Closing Darkroom Monument): Sculptural mid-upper orbital vortex keeping bottom links crisp
      const vortexR = (isMobile ? 1.35 : 2.15) * (1 - overscroll * 0.38);
      const vortexAngle = b.ringAngle + elapsed * (0.48 + overscroll * 2.4);
      contactPos.set(
        Math.cos(vortexAngle) * vortexR + (isMobile ? 0 : 0.55),
        Math.sin(vortexAngle) * (vortexR * 0.52) + 0.42,
        Math.sin(vortexAngle * 2.0 + b.seed) * 0.7 - 1.55 + overscroll * 1.6
      );

      b.target.set(
        heroPos.x * wHero + maniPos.x * wMani + workPos.x * wWork + contactPos.x * wContact,
        heroPos.y * wHero + maniPos.y * wMani + workPos.y * wWork + contactPos.y * wContact,
        heroPos.z * wHero + maniPos.z * wMani + workPos.z * wWork + contactPos.z * wContact
      );

      // Spring toward target + subtle scroll inertia buoyancy
      b.vel.x += (b.target.x - b.pos.x) * springK * clampedDt;
      b.vel.y += ((b.target.y - b.pos.y) * springK + scrollKickY * (0.4 + (i % 3) * 0.2)) * clampedDt;
      b.vel.z += (b.target.z - b.pos.z) * springK * clampedDt;

      // Cursor physical sphere collider
      if (pointerActive && wWork < 0.85) {
        delta.subVectors(b.pos, cursorWorld);
        const dist = delta.length();
        const minDist = cursorRadius + b.radius;
        if (dist > 0.0001 && dist < minDist) {
          const push = (minDist - dist) / minDist;
          delta.divideScalar(dist);
          const force = (11.5 + cursorSpeed * 7.0) * push;
          b.vel.addScaledVector(delta, force * clampedDt * 18);
          b.vel.x += pointerVel.x * push * 0.35;
          b.vel.y += pointerVel.y * push * 0.35;
          b.rotVel.x += pointerVel.y * push * 0.45;
          b.rotVel.y += pointerVel.x * push * 0.45;
          if (push * cursorSpeed > maxBump) maxBump = Math.min(1, push * cursorSpeed);
        }
      }

      b.vel.multiplyScalar(damp);
      b.pos.addScaledVector(b.vel, clampedDt);
    }

    // 2. Pairwise elastic sphere-sphere collision separation (prevents interpenetration)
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
            const impulse = -relVel * 0.62;
            a.vel.addScaledVector(delta, -impulse);
            b.vel.addScaledVector(delta, impulse);
          }
        }
      }
    }

    // 3. Apply transforms & gentle gyroscopic tumbling
    for (let i = 0; i < bodies.length; i++) {
      const b = bodies[i];
      b.mesh.position.copy(b.pos);
      b.mesh.rotation.x += (b.rotVel.x + b.vel.y * 0.25) * clampedDt;
      b.mesh.rotation.y += (b.rotVel.y + b.vel.x * 0.25) * clampedDt;
      b.mesh.rotation.z += b.rotVel.z * clampedDt;
      b.rotVel.multiplyScalar(Math.exp(-0.4 * clampedDt));
      if (b.rotVel.lengthSq() < 0.08) {
        b.rotVel.set(Math.sin(b.seed) * 0.28, Math.cos(b.seed) * 0.32, Math.sin(b.seed * 0.6) * 0.2);
      }
    }

    return maxBump;
  };

  const blast = (worldOrigin: THREE.Vector3) => {
    for (const b of bodies) {
      delta.subVectors(b.pos, worldOrigin);
      const dist = Math.max(0.45, delta.length());
      delta.divideScalar(dist);
      const strength = Math.min(9.5, 11.5 / dist);
      b.vel.addScaledVector(delta, strength);
      b.rotVel.x += (Math.random() - 0.5) * 4.5;
      b.rotVel.y += (Math.random() - 0.5) * 4.5;
    }
  };

  return {
    group,
    envTexture: envRT.texture,
    update,
    blast,
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      envRT.dispose();
    },
  };
}
