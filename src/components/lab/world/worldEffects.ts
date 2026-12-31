import * as THREE from 'three';
import type { CarPhysicsState } from './worldTypes';

export interface WorldEffectsRig {
  update: (car: CarPhysicsState, dt: number) => void;
  triggerShockwave: (x: number, z: number, colorHex?: string) => void;
  clearSkids: () => void;
  dispose: () => void;
}

const MAX_SKIDS = 180;
const MAX_SPARKS = 72;
const MAX_SMOKE = 56;

/**
 * Zero-allocation tactile driving VFX engine:
 * - Persistent ring-buffered asphalt drift tire skid marks (InstancedMesh)
 * - Dual-layer particles: hot vermilion boost embers + misty tire drift smoke
 * - Expanding glowing shockwave pulse rings on Horn/Pulse or heavy landings
 */
export function createWorldEffects(scene: THREE.Scene, isCoarse: boolean): WorldEffectsRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Ring-Buffered Drift Tire Skid Marks (InstancedMesh on floor Y=0.024)
  const skidCount = isCoarse ? 90 : MAX_SKIDS;
  const skidGeo = trackGeo(new THREE.PlaneGeometry(0.32, 0.92));
  skidGeo.rotateX(-Math.PI / 2);
  const skidMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x050507,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    })
  );
  const skidMesh = new THREE.InstancedMesh(skidGeo, skidMat, skidCount);
  skidMesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  dummy.position.set(0, -10, 0);
  dummy.scale.setScalar(0.0001);
  dummy.updateMatrix();
  for (let i = 0; i < skidCount; i++) {
    skidMesh.setMatrixAt(i, dummy.matrix);
  }
  skidMesh.instanceMatrix.needsUpdate = true;
  scene.add(skidMesh);

  let skidCursor = 0;
  let skidAccum = 0;

  // 2. Hot Vermilion Boost / Launch Embers
  const sparkPos = new Float32Array(MAX_SPARKS * 3);
  const sparkVel = new Float32Array(MAX_SPARKS * 3);
  const sparkLife = new Float32Array(MAX_SPARKS);
  sparkPos.fill(-99);
  const sparkGeo = trackGeo(new THREE.BufferGeometry());
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xff6229,
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const sparkPoints = new THREE.Points(sparkGeo, sparkMat);
  sparkPoints.frustumCulled = false;
  scene.add(sparkPoints);

  let sparkCursor = 0;
  let sparkAccum = 0;

  // 3. Cool Asphalt Drift Tire Smoke Puffs
  const smokePos = new Float32Array(MAX_SMOKE * 3);
  const smokeVel = new Float32Array(MAX_SMOKE * 3);
  const smokeLife = new Float32Array(MAX_SMOKE);
  smokePos.fill(-99);
  const smokeGeo = trackGeo(new THREE.BufferGeometry());
  smokeGeo.setAttribute('position', new THREE.BufferAttribute(smokePos, 3));
  const smokeMat = trackMat(
    new THREE.PointsMaterial({
      color: 0x9aa4bd,
      size: 0.78,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    })
  );
  const smokePoints = new THREE.Points(smokeGeo, smokeMat);
  smokePoints.frustumCulled = false;
  scene.add(smokePoints);

  let smokeCursor = 0;
  let smokeAccum = 0;

  // 4. Razor-Sharp Dual-Hairline Expanding Shockwave Pulse Pool
  const outerWaveGeo = trackGeo(new THREE.RingGeometry(0.968, 1.0, 64));
  outerWaveGeo.rotateX(-Math.PI / 2);
  const innerWaveGeo = trackGeo(new THREE.RingGeometry(0.895, 0.912, 64));
  innerWaveGeo.rotateX(-Math.PI / 2);
  const waves: Array<{
    group: THREE.Group;
    outerMat: THREE.MeshBasicMaterial;
    innerMat: THREE.MeshBasicMaterial;
    age: number;
    active: boolean;
  }> = [];
  for (let i = 0; i < 3; i++) {
    const outerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xff4d1c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const innerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xf4f2ed,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const group = new THREE.Group();
    group.add(new THREE.Mesh(outerWaveGeo, outerMat), new THREE.Mesh(innerWaveGeo, innerMat));
    group.visible = false;
    scene.add(group);
    waves.push({ group, outerMat, innerMat, age: 0, active: false });
  }
  let waveCursor = 0;

  const spawnSpark = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
    const i3 = sparkCursor * 3;
    sparkPos[i3] = x;
    sparkPos[i3 + 1] = y;
    sparkPos[i3 + 2] = z;
    sparkVel[i3] = vx;
    sparkVel[i3 + 1] = vy;
    sparkVel[i3 + 2] = vz;
    sparkLife[sparkCursor] = 1;
    sparkCursor = (sparkCursor + 1) % MAX_SPARKS;
  };

  const spawnSmoke = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
    const i3 = smokeCursor * 3;
    smokePos[i3] = x;
    smokePos[i3 + 1] = y;
    smokePos[i3 + 2] = z;
    smokeVel[i3] = vx;
    smokeVel[i3 + 1] = vy;
    smokeVel[i3 + 2] = vz;
    smokeLife[smokeCursor] = 1;
    smokeCursor = (smokeCursor + 1) % MAX_SMOKE;
  };

  return {
    update: (car, dt) => {
      const sinH = Math.sin(car.heading);
      const cosH = Math.cos(car.heading);
      const speedMag = Math.hypot(car.vx, car.vz);

      // Stamp rear tire skid marks during drift or high-speed braking
      if (car.grounded && (car.drifting || (car.braking && speedMag > 11))) {
        skidAccum += dt * speedMag * 1.85;
        let updatedSkids = false;
        while (skidAccum >= 1) {
          skidAccum -= 1;
          for (const side of [-0.94, 0.94]) {
            const wx = car.x + cosH * side + sinH * 1.02;
            const wz = car.z - sinH * side + cosH * 1.02;
            dummy.position.set(wx, car.y + 0.024, wz);
            dummy.rotation.set(0, car.heading, 0);
            dummy.scale.set(1, 1, 1);
            dummy.updateMatrix();
            skidMesh.setMatrixAt(skidCursor, dummy.matrix);
            skidCursor = (skidCursor + 1) % skidCount;
            updatedSkids = true;
          }
        }
        if (updatedSkids) skidMesh.instanceMatrix.needsUpdate = true;
      }

      // Emit fiery sparks on boost / high speed
      const sparkRate = car.boosting ? 60 : speedMag > 18 ? 16 : 0;
      if (sparkRate > 0 && car.grounded) {
        sparkAccum += dt * sparkRate;
        while (sparkAccum >= 1) {
          sparkAccum -= 1;
          const side = (Math.random() - 0.5) * 0.9;
          const wx = car.x + cosH * side + sinH * 1.55;
          const wz = car.z - sinH * side + cosH * 1.55;
          spawnSpark(
            wx,
            car.y + 0.28,
            wz,
            (Math.random() - 0.5) * 2.2 + sinH * 4.5,
            0.8 + Math.random() * 1.6,
            (Math.random() - 0.5) * 2.2 + cosH * 4.5
          );
        }
      }

      // Emit tire smoke puffs while drifting
      if (car.drifting && car.grounded) {
        smokeAccum += dt * 38;
        while (smokeAccum >= 1) {
          smokeAccum -= 1;
          const side = Math.random() > 0.5 ? 0.94 : -0.94;
          const wx = car.x + cosH * side + sinH * 1.08;
          const wz = car.z - sinH * side + cosH * 1.08;
          spawnSmoke(
            wx,
            car.y + 0.22,
            wz,
            (Math.random() - 0.5) * 1.6,
            1.1 + Math.random() * 0.9,
            (Math.random() - 0.5) * 1.6
          );
        }
      }

      // Integrate sparks
      for (let i = 0; i < MAX_SPARKS; i++) {
        if (sparkLife[i] > 0) {
          sparkLife[i] = Math.max(0, sparkLife[i] - dt * 2.6);
          const i3 = i * 3;
          sparkPos[i3] += sparkVel[i3] * dt;
          sparkPos[i3 + 1] += sparkVel[i3 + 1] * dt;
          sparkPos[i3 + 2] += sparkVel[i3 + 2] * dt;
          sparkVel[i3 + 1] -= 4.2 * dt;
          if (sparkLife[i] <= 0) sparkPos[i3 + 1] = -99;
        }
      }
      sparkGeo.attributes.position.needsUpdate = true;

      // Integrate drift smoke
      for (let i = 0; i < MAX_SMOKE; i++) {
        if (smokeLife[i] > 0) {
          smokeLife[i] = Math.max(0, smokeLife[i] - dt * 1.6);
          const i3 = i * 3;
          smokePos[i3] += smokeVel[i3] * dt;
          smokePos[i3 + 1] += smokeVel[i3 + 1] * dt;
          smokePos[i3 + 2] += smokeVel[i3 + 2] * dt;
          if (smokeLife[i] <= 0) smokePos[i3 + 1] = -99;
        }
      }
      smokeGeo.attributes.position.needsUpdate = true;

      // Animate expanding razor-sharp shockwave rings
      for (let i = 0; i < waves.length; i++) {
        const w = waves[i];
        if (!w.active) continue;
        w.age += dt;
        const t = w.age / 0.72;
        if (t >= 1) {
          w.active = false;
          w.group.visible = false;
        } else {
          const eased = 1 - Math.pow(1 - t, 3);
          w.group.scale.setScalar(1.2 + eased * 13.5);
          w.outerMat.opacity = (1 - t) * 0.72;
          w.innerMat.opacity = (1 - t) * 0.32;
        }
      }
    },
    triggerShockwave: (x, z, colorHex = '#FF4D1C') => {
      const w = waves[waveCursor];
      waveCursor = (waveCursor + 1) % waves.length;
      w.active = true;
      w.age = 0;
      w.outerMat.color.set(colorHex);
      w.outerMat.opacity = 0.75;
      w.innerMat.opacity = 0.35;
      w.group.position.set(x, 0.06, z);
      w.group.scale.setScalar(1.2);
      w.group.visible = true;
    },
    clearSkids: () => {
      dummy.position.set(0, -10, 0);
      dummy.scale.setScalar(0.0001);
      dummy.updateMatrix();
      for (let i = 0; i < skidCount; i++) {
        skidMesh.setMatrixAt(i, dummy.matrix);
      }
      skidMesh.instanceMatrix.needsUpdate = true;
    },
    dispose: () => {
      scene.remove(skidMesh);
      scene.remove(sparkPoints);
      scene.remove(smokePoints);
      waves.forEach((w) => scene.remove(w.group));
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
