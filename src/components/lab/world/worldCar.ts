import * as THREE from 'three';
import type { CarPhysicsState, WorldWaypoint } from './worldTypes';
import { createSoftRadialTexture } from './worldTextures';

export interface RoverRig {
  root: THREE.Group;
  update: (
    car: CarPhysicsState,
    dt: number,
    elapsed: number,
    waypoint: WorldWaypoint | null
  ) => void;
  dispose: () => void;
}

/**
 * Sculpted Stealth Hyper-Rover with custom extruded wedge bodywork, flared fenders,
 * aero splitter & GT wing, reactive brake/reverse/headlight illumination,
 * airborne-scaled ground contact shadow, real suspension bounce, and a floating
 * 3D holographic waypoint compass pointer.
 */
export function createObsidianRover(scene: THREE.Scene, isCoarse: boolean): RoverRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    textures.push(t);
    return t;
  };

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Materials calibrated for our PMREM studio environment map
  const gunmetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2d3240,
      metalness: 0.86,
      roughness: 0.22,
    })
  );
  const carbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x11131a,
      metalness: 0.55,
      roughness: 0.54,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b101a,
      metalness: 0.96,
      roughness: 0.08,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7e6,
      emissive: 0xfff2d6,
      emissiveIntensity: 2.8,
      roughness: 0.15,
    })
  );
  const tailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff3b0a,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    })
  );
  const reverseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f0ff,
      emissive: 0xdbeafe,
      emissiveIntensity: 0,
      roughness: 0.2,
    })
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff4d1c,
      emissiveIntensity: 0.95,
      metalness: 0.55,
      roughness: 0.28,
    })
  );
  const alloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x6b7285,
      metalness: 0.9,
      roughness: 0.22,
    })
  );
  const boostMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff5a26,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );

  // 1. Custom Extruded Aerodynamic Wedge Silhouette (side profile extruded along X)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.62, 0.26); // front splitter nose
  hullShape.lineTo(-1.42, 0.62); // nose ramp
  hullShape.lineTo(-0.62, 0.78); // hood crown
  hullShape.lineTo(0.08, 1.14);  // raked windshield peak
  hullShape.lineTo(0.86, 1.06);  // fastback roof line
  hullShape.lineTo(1.56, 0.80);  // rear deck tail
  hullShape.lineTo(1.58, 0.34);  // rear diffuser
  hullShape.lineTo(1.22, 0.26);  // underbody back
  hullShape.lineTo(-1.26, 0.26); // flat floor pan
  hullShape.closePath();

  const wedgeGeo = trackGeo(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 1.48,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    })
  );
  // Rotate so X=-1.62 becomes Z=-1.62 (front North) and extrusion depth centers along X
  wedgeGeo.translate(0, 0, -0.74);
  wedgeGeo.rotateY(-Math.PI / 2);

  const wedgeMesh = new THREE.Mesh(wedgeGeo, gunmetalMat);
  wedgeMesh.castShadow = !isCoarse;
  wedgeMesh.receiveShadow = true;
  bodyPivot.add(wedgeMesh);

  // Flared Widebody Side Skirts & Wheel Arch Bulges
  const sidePodGeo = trackGeo(new THREE.BoxGeometry(1.86, 0.26, 2.38));
  const sidePods = new THREE.Mesh(sidePodGeo, carbonMat);
  sidePods.position.set(0, 0.42, 0.02);
  sidePods.castShadow = !isCoarse;
  bodyPivot.add(sidePods);

  // Front Carbon Aero Splitter + Rear Diffuser
  const splitter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.06, 0.42)), carbonMat);
  splitter.position.set(0, 0.26, -1.56);
  const diffuser = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.16, 0.28)), carbonMat);
  diffuser.position.set(0, 0.32, 1.54);
  bodyPivot.add(splitter, diffuser);

  // Tinted Glass Canopy Insert
  const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.26, 0.34, 1.24)), glassMat);
  canopy.position.set(0, 0.94, 0.24);
  canopy.rotation.x = 0.06;
  bodyPivot.add(canopy);

  // Center Hood Vermilion Telemetry Spine
  const spine = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.03, 0.94)), accentMat);
  spine.position.set(0, 0.78, -0.92);
  spine.rotation.x = 0.18;
  bodyPivot.add(spine);

  // Sculpted Rear GT Wing with Endplates
  const wingBlade = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.82, 0.055, 0.32)), gunmetalMat);
  wingBlade.position.set(0, 1.22, 1.44);
  wingBlade.rotation.x = 0.16;
  wingBlade.castShadow = !isCoarse;
  const endPlateGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.22, 0.38));
  const plateL = new THREE.Mesh(endPlateGeo, accentMat);
  plateL.position.set(-0.91, 1.2, 1.44);
  const plateR = new THREE.Mesh(endPlateGeo, accentMat);
  plateR.position.set(0.91, 1.2, 1.44);
  const strutGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.42, 0.18));
  const strutL = new THREE.Mesh(strutGeo, carbonMat);
  strutL.position.set(-0.54, 1.0, 1.42);
  const strutR = new THREE.Mesh(strutGeo, carbonMat);
  strutR.position.set(0.54, 1.0, 1.42);
  bodyPivot.add(wingBlade, plateL, plateR, strutL, strutR);

  // Twin Recessed Headlight Blades + Full-Width Tail Blade + Reverse Lamps
  const headGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.07, 0.06));
  const headL = new THREE.Mesh(headGeo, headlightMat);
  headL.position.set(-0.52, 0.56, -1.62);
  const headR = new THREE.Mesh(headGeo, headlightMat);
  headR.position.set(0.52, 0.56, -1.62);
  const tailBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.085, 0.06)), tailMat);
  tailBar.position.set(0, 0.72, 1.62);
  const revGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.05, 0.06));
  const revL = new THREE.Mesh(revGeo, reverseMat);
  revL.position.set(-0.48, 0.56, 1.62);
  const revR = new THREE.Mesh(revGeo, reverseMat);
  revR.position.set(0.48, 0.56, 1.62);
  bodyPivot.add(headL, headR, tailBar, revL, revR);

  // Soft Volumetric Headlight Ground Beams + Real Forward SpotLight
  const beamTex = trackTex(createSoftRadialTexture('rgba(255, 240, 208, 0.5)', 'rgba(255, 240, 208, 0)'));
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: beamTex,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const beamPlane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 9.2)), beamMat);
  beamPlane.rotation.x = -Math.PI / 2;
  beamPlane.position.set(0, 0.05, -5.8);
  bodyPivot.add(beamPlane);

  const headlampLight = new THREE.PointLight(0xffe8c6, 16, 22, 1.45);
  headlampLight.position.set(0, 1.05, -2.6);
  bodyPivot.add(headlampLight);

  const brakeGlowLight = new THREE.PointLight(0xff4214, 3.6, 9.5, 1.7);
  brakeGlowLight.position.set(0, 0.78, 2.05);
  bodyPivot.add(brakeGlowLight);

  // Twin Rear Boost Thruster Cones
  const boostGeo = trackGeo(new THREE.ConeGeometry(0.22, 1.65, 10));
  boostGeo.rotateX(Math.PI / 2);
  const boostL = new THREE.Mesh(boostGeo, boostMat);
  boostL.position.set(-0.36, 0.44, 2.38);
  const boostR = new THREE.Mesh(boostGeo, boostMat);
  boostR.position.set(0.36, 0.44, 2.38);
  bodyPivot.add(boostL, boostR);

  // 2. Ground Contact Ambient-Occlusion Shadow Blob (tracks ground Y=0.02 even when airborne!)
  const aoTex = trackTex(createSoftRadialTexture('rgba(0, 0, 0, 0.88)', 'rgba(0, 0, 0, 0)'));
  const aoMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: aoTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.4, 5.2)), aoMat);
  contactShadow.rotation.x = -Math.PI / 2;
  scene.add(contactShadow);

  // 3. 4 Articulated Detailed Wheels (Tire + Alloy Dish + Vermilion Brake Ring)
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.34, 20));
  tireGeo.rotateZ(Math.PI / 2);
  const alloyGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.355, 10));
  alloyGeo.rotateZ(Math.PI / 2);
  const ringGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.37, 12));
  ringGeo.rotateZ(Math.PI / 2);

  const tireMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0a0b0e, roughness: 0.88, metalness: 0.12 })
  );

  const wheelMeshes: THREE.Group[] = [];
  const frontPivots: THREE.Group[] = [];
  const wheelOffsets: Array<[number, number, number, boolean]> = [
    [-0.98, 0.37, -1.04, true],
    [0.98, 0.37, -1.04, true],
    [-1.0, 0.37, 1.02, false],
    [1.0, 0.37, 1.02, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelOffsets) {
    const pivot = new THREE.Group();
    pivot.position.set(wx, wy, wz);
    const wheel = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    const alloy = new THREE.Mesh(alloyGeo, alloyMat);
    const hub = new THREE.Mesh(ringGeo, accentMat);
    tire.castShadow = !isCoarse;
    wheel.add(tire, alloy, hub);
    pivot.add(wheel);
    root.add(pivot);
    wheelMeshes.push(wheel);
    if (isFront) frontPivots.push(pivot);
  }

  // 4. Floating Holographic 3D Waypoint Compass Pointer (orbits rover on the ground)
  const compassGroup = new THREE.Group();
  const compassRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d1c,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const compassRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.35, 2.46, 40)), compassRingMat);
  compassRing.rotation.x = -Math.PI / 2;
  compassGroup.add(compassRing);

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.52);
  arrowShape.lineTo(0.32, -0.22);
  arrowShape.lineTo(0, -0.05);
  arrowShape.lineTo(-0.32, -0.22);
  arrowShape.closePath();
  const arrowGeo = trackGeo(new THREE.ShapeGeometry(arrowShape));
  arrowGeo.rotateX(-Math.PI / 2);
  const arrowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d1c,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const compassArrow = new THREE.Mesh(arrowGeo, arrowMat);
  compassArrow.position.set(0, 0.02, -2.95);
  compassGroup.add(compassArrow);
  compassGroup.visible = false;
  scene.add(compassGroup);

  return {
    root,
    update: (car, _dt, elapsed, waypoint) => {
      root.position.set(car.x, car.y, car.z);
      root.rotation.set(0, car.heading, 0);

      // Dynamic suspension vertical bounce + pitch + roll
      const idleBob = Math.sin(elapsed * 5.2) * 0.007;
      bodyPivot.position.y = idleBob + car.suspensionY;
      bodyPivot.rotation.set(car.pitch, 0, car.roll);

      // Grounded contact shadow stays on floor and diffuses smoothly with altitude
      contactShadow.position.set(car.x, 0.028, car.z);
      contactShadow.rotation.z = car.heading;
      const airScale = 1 + Math.min(0.65, car.y * 0.16);
      contactShadow.scale.setScalar(airScale);
      aoMat.opacity = Math.max(0.18, 0.78 - car.y * 0.14);

      for (let i = 0; i < frontPivots.length; i++) {
        frontPivots[i].rotation.y = car.steerAngle;
      }
      for (let i = 0; i < wheelMeshes.length; i++) {
        wheelMeshes[i].rotation.x = -car.wheelSpin;
      }

      // Reactive tail/brake, reverse, and turbo thruster feedback
      tailMat.emissiveIntensity = car.braking ? 4.8 : 1.9;
      brakeGlowLight.intensity = car.braking ? 8.5 : 3.2;
      reverseMat.emissiveIntensity = car.reversing ? 3.2 : 0;

      const boostPulse = car.boosting ? 1 + Math.sin(elapsed * 38) * 0.22 : 0.01;
      boostMat.opacity = car.boosting ? 0.72 + Math.sin(elapsed * 42) * 0.16 : 0;
      boostL.scale.set(1, 1, boostPulse);
      boostR.scale.set(1, 1, boostPulse);

      // Holographic waypoint compass points smoothly toward selected target
      if (waypoint) {
        const dx = waypoint.x - car.x;
        const dz = waypoint.z - car.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 4.2) {
          compassGroup.visible = true;
          compassGroup.position.set(car.x, 0.045, car.z);
          compassGroup.rotation.y = Math.atan2(-dx, -dz);
          compassRingMat.color.set(waypoint.colorHex);
          arrowMat.color.set(waypoint.colorHex);
          compassArrow.position.z = -2.95 - Math.sin(elapsed * 5.2) * 0.16;
        } else {
          compassGroup.visible = false;
        }
      } else {
        compassGroup.visible = false;
      }
    },
    dispose: () => {
      scene.remove(contactShadow);
      scene.remove(compassGroup);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
