import * as THREE from 'three';
import type {
  BoostPad,
  KnockableBody,
  RampVolume,
  WorldMinimapBlip,
} from './worldTypes';
import type { LandmarkTracker } from './worldLandmarks';
import { createBoostChevronTexture } from './worldTextures';

export interface StuntArenaResult {
  boostTex: THREE.CanvasTexture;
}

/**
 * Builds the West Wing Stunt & Drift Arena:
 * twin opposing lit launch ramps, 10-pin obsidian bowling triangle,
 * 3-tier smashable monolith pyramid, 8 drift skidpad cones, and 4 boost strips.
 */
export function buildStuntArena(
  scene: THREE.Scene,
  isCoarse: boolean,
  frameMat: THREE.Material,
  accentEmissiveMat: THREE.Material,
  tracker: LandmarkTracker,
  ramps: RampVolume[],
  boostPads: BoostPad[],
  knockables: KnockableBody[],
  minimapBlips: WorldMinimapBlip[]
): StuntArenaResult {
  const { trackGeo, trackMat, trackTex } = tracker;

  const addRamp = (
    rx: number,
    rz: number,
    w: number,
    l: number,
    h: number,
    climbNorth: boolean,
    id: string
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(l, 0);
    shape.lineTo(l, h);
    shape.closePath();
    const geo = trackGeo(new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false }));
    geo.rotateY(climbNorth ? Math.PI / 2 : -Math.PI / 2);
    geo.translate(climbNorth ? -w / 2 : w / 2, 0, climbNorth ? l / 2 : -l / 2);
    const mesh = new THREE.Mesh(geo, frameMat);
    mesh.position.set(rx, 0, rz);
    mesh.receiveShadow = true;
    mesh.castShadow = !isCoarse;
    scene.add(mesh);

    const lipZ = climbNorth ? rz - l / 2 + 0.12 : rz + l / 2 - 0.12;
    const lip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.12, 0.22)), accentEmissiveMat);
    lip.position.set(rx, h + 0.04, lipZ);
    scene.add(lip);

    const slopeLen = Math.hypot(l, h);
    const slopeAngle = Math.atan2(h, l) * (climbNorth ? 1 : -1);
    const railGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.08, slopeLen));
    for (const side of [-w / 2 + 0.14, w / 2 - 0.14]) {
      const r = new THREE.Mesh(railGeo, accentEmissiveMat);
      r.position.set(rx + side, h / 2 + 0.05, rz);
      r.rotation.x = slopeAngle;
      scene.add(r);
    }

    ramps.push({ x: rx, z: rz, halfW: w / 2, halfL: l / 2, height: h, climbNorth });
    minimapBlips.push({ id, label: 'Stunt Ramp', x: rx, z: rz, kind: 'ramp', colorHex: '#FF4D1C' });
  };

  addRamp(-22, 13, 5.8, 10.6, 2.75, true, 'stunt-ramp-north');
  addRamp(-36, -14, 5.2, 8.6, 2.1, false, 'stunt-ramp-return');

  // 10-Pin Obsidian Monolith Bowling Triangle
  const pinGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 1.95, 12));
  const pinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x222633, metalness: 0.84, roughness: 0.22 })
  );
  const pinBandGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.18, 12));
  let pinIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col <= row; col++) {
      const px = -22 + (col - row * 0.5) * 1.48;
      const pz = -2.5 - row * 1.38;
      const pinGroup = new THREE.Group();
      const body = new THREE.Mesh(pinGeo, pinMat);
      body.castShadow = !isCoarse;
      const band = new THREE.Mesh(pinBandGeo, accentEmissiveMat);
      band.position.y = 0.45;
      pinGroup.add(body, band);
      pinGroup.position.set(px, 0.98, pz);
      scene.add(pinGroup);

      knockables.push({
        id: `pin-${pinIdx++}`,
        group: 'pin',
        mesh: pinGroup,
        homeX: px,
        homeY: 0.98,
        homeZ: pz,
        homeRotY: 0,
        x: px,
        y: 0.98,
        z: pz,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        radius: 0.46,
        halfH: 0.98,
        mass: 0.62,
        awake: false,
      });
    }
  }

  // 3-Tier Smashable Obsidian Monolith Pyramid (9 stacked cubes)
  const pyrGeo = trackGeo(new THREE.BoxGeometry(1.15, 1.15, 1.15));
  let pyrIdx = 0;
  const pyrCenterX = -36;
  const pyrCenterZ = 6;
  for (let tier = 0; tier < 3; tier++) {
    const count = 4 - tier;
    const y = 0.58 + tier * 1.17;
    for (let i = 0; i < count; i++) {
      const bx = pyrCenterX + (i - (count - 1) * 0.5) * 1.24;
      const cube = new THREE.Mesh(pyrGeo, tier === 2 ? accentEmissiveMat : pinMat);
      cube.position.set(bx, y, pyrCenterZ);
      cube.castShadow = !isCoarse;
      scene.add(cube);

      knockables.push({
        id: `pyr-${pyrIdx++}`,
        group: 'pyramid',
        mesh: cube,
        homeX: bx,
        homeY: y,
        homeZ: pyrCenterZ,
        homeRotY: 0,
        x: bx,
        y,
        z: pyrCenterZ,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        radius: 0.64,
        halfH: 0.58,
        mass: 0.75,
        awake: false,
      });
    }
  }

  // 8 Knockable Apex Drift Cones encircling the Skidpad
  const coneGeo = trackGeo(new THREE.ConeGeometry(0.4, 1.1, 10));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const cx = -34 + Math.cos(a) * 8.35;
    const cz = 28 + Math.sin(a) * 8.35;
    const cone = new THREE.Mesh(coneGeo, i % 2 === 0 ? accentEmissiveMat : pinMat);
    cone.position.set(cx, 0.55, cz);
    cone.castShadow = !isCoarse;
    scene.add(cone);

    knockables.push({
      id: `cone-${i}`,
      group: 'cone',
      mesh: cone,
      homeX: cx,
      homeY: 0.55,
      homeZ: cz,
      homeRotY: 0,
      x: cx,
      y: 0.55,
      z: cz,
      vx: 0,
      vy: 0,
      vz: 0,
      rx: 0,
      ry: 0,
      rz: 0,
      vrx: 0,
      vry: 0,
      vrz: 0,
      radius: 0.42,
      halfH: 0.55,
      mass: 0.45,
      awake: false,
    });
  }

  // 4 Animated Chevron Boost Strips
  const boostTex = trackTex(createBoostChevronTexture());
  const boostPadMat = trackMat(
    new THREE.MeshBasicMaterial({ map: boostTex, transparent: true, opacity: 0.92, depthWrite: false })
  );
  const boostPadGeo = trackGeo(new THREE.PlaneGeometry(3.2, 6.2));
  const boostConfigs = [
    { x: -22, z: 25, dirX: 0, dirZ: -1, rotZ: 0 },
    { x: 0, z: -16, dirX: 0, dirZ: -1, rotZ: 0 },
    { x: 11, z: 8, dirX: 0, dirZ: -1, rotZ: 0 },
    { x: -36, z: -24, dirX: 0, dirZ: 1, rotZ: Math.PI },
  ];
  for (const cfg of boostConfigs) {
    const padMesh = new THREE.Mesh(boostPadGeo, boostPadMat);
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.rotation.z = cfg.rotZ;
    padMesh.position.set(cfg.x, 0.035, cfg.z);
    scene.add(padMesh);
    boostPads.push({
      x: cfg.x,
      z: cfg.z,
      halfW: 1.6,
      halfL: 3.1,
      dirX: cfg.dirX,
      dirZ: cfg.dirZ,
      cooldown: 0,
    });
  }

  return { boostTex };
}
