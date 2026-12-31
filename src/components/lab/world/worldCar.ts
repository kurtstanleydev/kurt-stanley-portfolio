import * as THREE from 'three';
import type { CarPhysicsState } from './worldTypes';

export interface RoverRig {
  root: THREE.Group;
  update: (car: CarPhysicsState, dt: number, elapsed: number) => void;
  dispose: () => void;
}

const MAX_PARTICLES = 44;

export function createObsidianRover(scene: THREE.Scene, isCoarse: boolean): RoverRig {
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

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const obsidianMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2e3b,
      metalness: 0.78,
      roughness: 0.24,
    })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x12141b,
      metalness: 0.5,
      roughness: 0.58,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0d111a,
      metalness: 0.92,
      roughness: 0.12,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff4e0,
      emissive: 0xfff0d4,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const tailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff3b0a,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    })
  );
  const boostMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a26,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const rimAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.8,
      metalness: 0.5,
      roughness: 0.35,
    })
  );

  // Lower skid chassis
  const underbody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.28, 3.05)), darkTrimMat);
  underbody.position.set(0, 0.42, 0);
  underbody.castShadow = !isCoarse;
  bodyPivot.add(underbody);

  // Sculpted main wedge hull
  const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.38, 2.86)), obsidianMat);
  hull.position.set(0, 0.66, 0.04);
  hull.castShadow = !isCoarse;
  hull.receiveShadow = true;
  bodyPivot.add(hull);

  // Tapered front nose hood
  const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.22, 0.86)), obsidianMat);
  nose.position.set(0, 0.68, -1.24);
  nose.rotation.x = 0.19;
  nose.castShadow = !isCoarse;
  bodyPivot.add(nose);

  // Stealth angular canopy
  const cabin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.28, 0.42, 1.32)), glassMat);
  cabin.position.set(0, 0.98, 0.14);
  cabin.castShadow = !isCoarse;
  bodyPivot.add(cabin);

  // Roof ridge bar
  const roofCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.08, 0.96)), obsidianMat);
  roofCap.position.set(0, 1.2, 0.18);
  bodyPivot.add(roofCap);

  // Subtle vermilion telemetry stripe on hood
  const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.03, 0.9)), rimAccentMat);
  stripe.position.set(0, 0.86, -0.92);
  bodyPivot.add(stripe);

  // Rear architectural aero wing
  const wingBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.64, 0.06, 0.28)), obsidianMat);
  wingBlade.position.set(0, 1.12, 1.34);
  wingBlade.rotation.x = 0.14;
  bodyPivot.add(wingBlade);

  const strutGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.34, 0.16));
  const strutL = new THREE.Mesh(strutGeo, darkTrimMat);
  strutL.position.set(-0.56, 0.95, 1.32);
  const strutR = new THREE.Mesh(strutGeo, darkTrimMat);
  strutR.position.set(0.56, 0.95, 1.32);
  bodyPivot.add(strutL, strutR);

  // Full-width LED headlight & taillight bars
  const headBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.075, 0.06)), headlightMat);
  headBar.position.set(0, 0.62, -1.56);
  bodyPivot.add(headBar);

  const tailBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.09, 0.06)), tailMat);
  tailBar.position.set(0, 0.72, 1.48);
  bodyPivot.add(tailBar);

  // Twin translucent volumetric headlight beams projected onto road
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffe8c4,
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const beamGeo = trackGeo(new THREE.PlaneGeometry(1.75, 6.2));
  const beamL = new THREE.Mesh(beamGeo, beamMat);
  beamL.rotation.x = -Math.PI / 2;
  beamL.position.set(-0.52, 0.06, -4.65);
  const beamR = new THREE.Mesh(beamGeo, beamMat);
  beamR.rotation.x = -Math.PI / 2;
  beamR.position.set(0.52, 0.06, -4.65);
  bodyPivot.add(beamL, beamR);

  // Real forward point light illuminating nearby monoliths & letters
  const headlampLight = new THREE.PointLight(0xffe7c2, 12, 18, 1.5);
  headlampLight.position.set(0, 1.05, -2.5);
  bodyPivot.add(headlampLight);

  const brakeGlowLight = new THREE.PointLight(0xff4214, 3.2, 8.5, 1.8);
  brakeGlowLight.position.set(0, 0.8, 1.9);
  bodyPivot.add(brakeGlowLight);

  // Rear boost thruster cone
  const boostCone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 1.5, 10)), boostMat);
  boostCone.rotation.x = Math.PI / 2;
  boostCone.position.set(0, 0.56, 2.18);
  bodyPivot.add(boostCone);

  // 4 Articulated Wheels (front 2 inside steer pivots)
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.35, 0.35, 0.32, 18));
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 12));
  hubGeo.rotateZ(Math.PI / 2);

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.88,
      metalness: 0.1,
    })
  );

  const wheelMeshes: THREE.Group[] = [];
  const frontPivots: THREE.Group[] = [];
  const wheelOffsets: Array<[number, number, number, boolean]> = [
    [-0.92, 0.35, -0.98, true],
    [0.92, 0.35, -0.98, true],
    [-0.94, 0.35, 0.96, false],
    [0.94, 0.35, 0.96, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelOffsets) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const hub = new THREE.Mesh(hubGeo, rimAccentMat);
    tire.castShadow = !isCoarse;
    wheel.add(tire, hub);
    pivot.add(wheel);
    root.add(pivot);
    wheelMeshes.push(wheel);
    if (isFront) frontPivots.push(pivot);
  }

  // Dust / spark particle trail pool in world space
  const pPos = new Float32Array(MAX_PARTICLES * 3);
  const pVel = new Float32Array(MAX_PARTICLES * 3);
  const pLife = new Float32Array(MAX_PARTICLES);
  const pGeo = trackGeo(new THREE.BufferGeometry());
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xff6b3d,
      size: 0.36,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const particles = new THREE.Points(pGeo, pMat);
  particles.frustumCulled = false;
  scene.add(particles);

  let pCursor = 0;
  let spawnAccum = 0;

  const spawnParticle = (x: number, y: number, z: number, vx: number, vy: number, vz: number) => {
    const i3 = pCursor * 3;
    pPos[i3] = x;
    pPos[i3 + 1] = y;
    pPos[i3 + 2] = z;
    pVel[i3] = vx;
    pVel[i3 + 1] = vy;
    pVel[i3 + 2] = vz;
    pLife[pCursor] = 1;
    pCursor = (pCursor + 1) % MAX_PARTICLES;
  };

  return {
    root,
    update: (car, dt, elapsed) => {
      root.position.set(car.x, car.y, car.z);
      root.rotation.set(0, car.heading, 0);

      // Chassis suspension bob + pitch + roll
      const idleBob = Math.sin(elapsed * 5.2) * 0.008;
      bodyPivot.position.y = idleBob;
      bodyPivot.rotation.set(car.pitch, 0, car.roll);

      // Steer front pivots & spin all 4 wheels
      for (let i = 0; i < frontPivots.length; i++) {
        frontPivots[i].rotation.y = car.steerAngle;
      }
      for (let i = 0; i < wheelMeshes.length; i++) {
        wheelMeshes[i].rotation.x = -car.wheelSpin;
      }

      // Brake light & boost thruster feedback
      tailMat.emissiveIntensity = car.braking ? 4.2 : 1.7;
      brakeGlowLight.intensity = car.braking ? 7.5 : 2.8;
      boostMat.opacity = car.boosting ? 0.62 + Math.sin(elapsed * 42) * 0.16 : 0;
      boostCone.scale.set(1, car.boosting ? 1 + Math.sin(elapsed * 36) * 0.2 : 0.01, 1);

      // Emit drift/boost embers from rear wheels
      const emitRate = car.boosting ? 46 : car.drifting ? 34 : Math.abs(car.speed) > 12 ? 12 : 0;
      if (emitRate > 0 && car.grounded) {
        spawnAccum += dt * emitRate;
        const sinH = Math.sin(car.heading);
        const cosH = Math.cos(car.heading);
        while (spawnAccum >= 1) {
          spawnAccum -= 1;
          const side = Math.random() > 0.5 ? 0.85 : -0.85;
          const back = 1.25;
          const wx = car.x + cosH * side + sinH * back;
          const wz = car.z - sinH * side + cosH * back;
          spawnParticle(
            wx,
            car.y + 0.14,
            wz,
            (Math.random() - 0.5) * 1.4 + sinH * 2.5,
            0.9 + Math.random() * 1.2,
            (Math.random() - 0.5) * 1.4 + cosH * 2.5
          );
        }
      }

      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (pLife[i] > 0) {
          pLife[i] = Math.max(0, pLife[i] - dt * 2.2);
          const i3 = i * 3;
          pPos[i3] += pVel[i3] * dt;
          pPos[i3 + 1] += pVel[i3 + 1] * dt;
          pPos[i3 + 2] += pVel[i3 + 2] * dt;
          pVel[i3 + 1] -= 2.4 * dt;
          if (pLife[i] <= 0) {
            pPos[i3 + 1] = -99;
          }
        } else {
          pPos[i * 3 + 1] = -99;
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    },
    dispose: () => {
      scene.remove(particles);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
