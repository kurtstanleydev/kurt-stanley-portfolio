import * as THREE from 'three';
import type { PortfolioData } from '../../../data/portfolio';
import type {
  BoostPad,
  KnockableBody,
  RampVolume,
  StaticCollider,
  WorldMinimapBlip,
  WorldZone,
} from './worldTypes';
import {
  createAsphaltGridTexture,
  createBoostChevronTexture,
  createGroundLabelTexture,
  createLetterBlockTexture,
} from './worldTextures';
import { buildContactPlaza, buildProjectBillboards } from './worldLandmarks';

export interface BuiltProvingGround {
  colliders: StaticCollider[];
  ramps: RampVolume[];
  boostPads: BoostPad[];
  knockables: KnockableBody[];
  zones: WorldZone[];
  minimapBlips: WorldMinimapBlip[];
  updateVisuals: (elapsed: number, activeZoneId: string | null) => void;
  dispose: () => void;
}

export function buildObsidianProvingGround(
  scene: THREE.Scene,
  data: PortfolioData,
  isCoarse: boolean
): BuiltProvingGround {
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

  const colliders: StaticCollider[] = [];
  const ramps: RampVolume[] = [];
  const boostPads: BoostPad[] = [];
  const knockables: KnockableBody[] = [];
  const zones: WorldZone[] = [];
  const minimapBlips: WorldMinimapBlip[] = [];
  const animatedBeacons: THREE.Mesh[] = [];

  // 1. Atmospheric Lighting & Fog
  scene.background = new THREE.Color(0x07080c);
  scene.fog = new THREE.FogExp2(0x07080c, 0.0145);

  scene.add(new THREE.HemisphereLight(0xb8c7e8, 0x16141a, 0.95));

  const keyLight = new THREE.DirectionalLight(0xfff3e2, 1.55);
  keyLight.position.set(24, 38, 22);
  if (!isCoarse) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 115;
    const d = 52;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff5a26, 0.55);
  rimLight.position.set(-28, 16, -26);
  scene.add(rimLight);

  // 2. Matte Architectural Basalt / Asphalt Deck
  const floorTex = trackTex(createAsphaltGridTexture());
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.88,
      metalness: 0.16,
    })
  );
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(140, 140)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const railMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181a22,
      metalness: 0.6,
      roughness: 0.4,
    })
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x12141a,
      metalness: 0.72,
      roughness: 0.3,
    })
  );
  const accentEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff4d1c,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    })
  );

  // Perimeter boundary rails
  const perimeterPos = 55.2;
  const railLong = trackGeo(new THREE.BoxGeometry(111, 0.55, 0.45));
  const railWide = trackGeo(new THREE.BoxGeometry(0.45, 0.55, 111));
  const northRail = new THREE.Mesh(railLong, railMat);
  northRail.position.set(0, 0.28, -perimeterPos);
  const southRail = new THREE.Mesh(railLong, railMat);
  southRail.position.set(0, 0.28, perimeterPos);
  const westRail = new THREE.Mesh(railWide, railMat);
  westRail.position.set(-perimeterPos, 0.28, 0);
  const eastRail = new THREE.Mesh(railWide, railMat);
  eastRail.position.set(perimeterPos, 0.28, 0);
  scene.add(northRail, southRail, westRail, eastRail);

  // Luminous vermilion runway axis lines
  const lineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d1c,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    })
  );
  const axisN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.16, 48)), lineMat);
  axisN.rotation.x = -Math.PI / 2;
  axisN.position.set(0, 0.02, -4);
  const axisEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 0.16)), lineMat);
  axisEW.rotation.x = -Math.PI / 2;
  axisEW.position.set(-4, 0.02, 4);
  scene.add(axisN, axisEW);

  // District architectural floor stencils
  const labelGeo = trackGeo(new THREE.PlaneGeometry(12.2, 3.05));
  const addGroundLabel = (x: number, z: number, kicker: string, title: string) => {
    const tex = trackTex(createGroundLabelTexture(kicker, title));
    const mesh = new THREE.Mesh(
      labelGeo,
      trackMat(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, 0.025, z);
    scene.add(mesh);
  };

  addGroundLabel(0, 10.6, '00 // Spawn Plaza', 'Drive To Explore');
  addGroundLabel(0, -8.5, '01 // North & East', 'Engineered Works');
  addGroundLabel(-20, 7.2, '02 // West Wing', 'Stunt & Bowling');
  addGroundLabel(0, 27.5, '03 // South Plaza', 'Connect & Exit');

  // 3. Smashable 3D "KURT STANLEY" Title Monolith Cubes directly ahead of spawn
  const sideBlockMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161820, metalness: 0.65, roughness: 0.32 })
  );
  const letterGeo = trackGeo(new THREE.BoxGeometry(1.18, 1.32, 0.62));
  const titleRows = [
    { text: 'KURT', z: 3.1, y: 0.66 },
    { text: 'STANLEY', z: 5.5, y: 0.66 },
  ];
  for (const row of titleRows) {
    const chars = row.text.split('');
    const spacing = 1.48;
    const startX = -((chars.length - 1) * spacing) / 2;
    chars.forEach((ch, idx) => {
      const isAccent = row.text === 'STANLEY' && idx === chars.length - 1;
      const frontTex = trackTex(createLetterBlockTexture(ch, isAccent));
      const frontMat = trackMat(
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.32, metalness: 0.35 })
      );
      const mesh = new THREE.Mesh(letterGeo, [
        sideBlockMat,
        sideBlockMat,
        sideBlockMat,
        sideBlockMat,
        frontMat,
        frontMat,
      ]);
      const bx = startX + idx * spacing;
      mesh.position.set(bx, row.y, row.z);
      mesh.castShadow = !isCoarse;
      mesh.receiveShadow = true;
      scene.add(mesh);

      knockables.push({
        id: `letter-${row.text}-${idx}`,
        mesh,
        homeX: bx,
        homeY: row.y,
        homeZ: row.z,
        homeRotY: 0,
        x: bx,
        y: row.y,
        z: row.z,
        vx: 0,
        vy: 0,
        vz: 0,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        radius: 0.72,
        halfH: 0.66,
        mass: 0.9,
        awake: false,
      });
    });
  }

  // 4. Projects District & South Contact Plaza
  const tracker = { trackGeo, trackMat, trackTex };
  buildProjectBillboards(
    scene,
    data,
    isCoarse,
    frameMat,
    tracker,
    colliders,
    zones,
    minimapBlips,
    animatedBeacons
  );
  buildContactPlaza(scene, data, tracker, zones, minimapBlips);

  // 5. West Wing Playground: Stunt Launch Ramp + 10-Pin Bowling + Boost Strips
  const rampW = 5.6;
  const rampL = 10.4;
  const rampH = 2.65;
  const rampX = -22;
  const rampZ = 14;

  const rampShape = new THREE.Shape();
  rampShape.moveTo(0, 0);
  rampShape.lineTo(rampL, 0);
  rampShape.lineTo(rampL, rampH);
  rampShape.closePath();
  const rampGeo = trackGeo(
    new THREE.ExtrudeGeometry(rampShape, { depth: rampW, bevelEnabled: false })
  );
  rampGeo.rotateY(Math.PI / 2);
  rampGeo.translate(-rampW / 2, 0, rampL / 2);
  const rampMesh = new THREE.Mesh(rampGeo, frameMat);
  rampMesh.position.set(rampX, 0, rampZ);
  rampMesh.receiveShadow = true;
  rampMesh.castShadow = !isCoarse;
  scene.add(rampMesh);

  const rampLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(rampW, 0.12, 0.22)),
    accentEmissiveMat
  );
  rampLip.position.set(rampX, rampH + 0.04, rampZ - rampL / 2 + 0.12);
  scene.add(rampLip);

  const rampSlopeLen = Math.hypot(rampL, rampH);
  const rampSlopeAngle = Math.atan2(rampH, rampL);
  const rampRailGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.08, rampSlopeLen));
  const rampRailL = new THREE.Mesh(rampRailGeo, accentEmissiveMat);
  rampRailL.position.set(rampX - rampW / 2 + 0.14, rampH / 2 + 0.05, rampZ);
  rampRailL.rotation.x = rampSlopeAngle;
  const rampRailR = new THREE.Mesh(rampRailGeo, accentEmissiveMat);
  rampRailR.position.set(rampX + rampW / 2 - 0.14, rampH / 2 + 0.05, rampZ);
  rampRailR.rotation.x = rampSlopeAngle;
  scene.add(rampRailL, rampRailR);

  ramps.push({
    x: rampX,
    z: rampZ,
    halfW: rampW / 2,
    halfL: rampL / 2,
    height: rampH,
    climbNorth: true,
  });
  minimapBlips.push({ id: 'stunt-ramp', x: rampX, z: rampZ, kind: 'ramp' });

  const pinGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.44, 1.95, 12));
  const pinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1b1d26, metalness: 0.78, roughness: 0.24 })
  );
  const pinBandGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.18, 12));
  let pinIdx = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col <= row; col++) {
      const px = -22 + (col - row * 0.5) * 1.45;
      const pz = -2.5 - row * 1.35;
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
        mass: 0.65,
        awake: false,
      });
    }
  }

  const boostTex = trackTex(createBoostChevronTexture());
  const boostPadMat = trackMat(
    new THREE.MeshBasicMaterial({ map: boostTex, transparent: true, opacity: 0.9, depthWrite: false })
  );
  const boostPadGeo = trackGeo(new THREE.PlaneGeometry(3.2, 6.2));
  const boostConfigs = [
    { x: -22, z: 24, dirX: 0, dirZ: -1 },
    { x: 0, z: -15, dirX: 0, dirZ: -1 },
    { x: 16, z: 10, dirX: 0, dirZ: -1 },
  ];
  for (const cfg of boostConfigs) {
    const padMesh = new THREE.Mesh(boostPadGeo, boostPadMat);
    padMesh.rotation.x = -Math.PI / 2;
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

  return {
    colliders,
    ramps,
    boostPads,
    knockables,
    zones,
    minimapBlips,
    updateVisuals: (elapsed, activeZoneId) => {
      boostTex.offset.y = -(elapsed * 1.45) % 1;

      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        if (!z.ringMesh) continue;
        const isActive = z.id === activeZoneId;
        const mat = z.ringMesh.material as THREE.MeshBasicMaterial;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + i);
        mat.opacity = isActive ? 0.95 : 0.34 + pulse * 0.18;
        const targetScale = isActive ? 1.12 : 1.0;
        z.ringMesh.scale.setScalar(
          z.ringMesh.scale.x + (targetScale - z.ringMesh.scale.x) * 0.15
        );
      }

      for (let i = 0; i < animatedBeacons.length; i++) {
        const mat = animatedBeacons[i].material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 1.2 + Math.sin(elapsed * 2.2 + i * 0.8) * 0.35;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
