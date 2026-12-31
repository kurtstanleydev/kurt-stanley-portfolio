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
  createAsphaltPbrTextures,
  createGroundLabelTexture,
  createLetterBlockTexture,
} from './worldTextures';
import {
  buildContactPlaza,
  buildProjectBillboards,
  buildStackTotems,
} from './worldLandmarks';
import { buildStuntArena } from './worldStuntArena';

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

  // 1. Studio Lighting Rig
  scene.background = new THREE.Color(0x07080d);
  scene.fog = new THREE.FogExp2(0x07080d, 0.0115);

  scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x18151d, 0.92));

  const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.65);
  keyLight.position.set(26, 42, 24);
  if (!isCoarse) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 120;
    const d = 54;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0008;
  }
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xa4bce8, 0.58);
  rimLight.position.set(-30, 18, -28);
  scene.add(rimLight);

  // 2. Wet Architectural Basalt / Asphalt Deck (Dual Albedo + Roughness PBR Maps)
  const asphalt = createAsphaltPbrTextures();
  trackTex(asphalt.albedo);
  trackTex(asphalt.roughness);
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphalt.albedo,
      roughnessMap: asphalt.roughness,
      roughness: 0.92,
      metalness: 0.24,
    })
  );
  const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(148, 148)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const railMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1d28, metalness: 0.68, roughness: 0.34 })
  );
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x151822, metalness: 0.78, roughness: 0.26 })
  );
  const accentEmissiveMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff4d1c,
      emissiveIntensity: 1.65,
      roughness: 0.26,
    })
  );

  // Perimeter architectural barrier rails
  const perimeterPos = 54.8;
  const railLong = trackGeo(new THREE.BoxGeometry(110, 0.62, 0.5));
  const railWide = trackGeo(new THREE.BoxGeometry(0.5, 0.62, 110));
  const northRail = new THREE.Mesh(railLong, railMat);
  northRail.position.set(0, 0.31, -perimeterPos);
  const southRail = new THREE.Mesh(railLong, railMat);
  southRail.position.set(0, 0.31, perimeterPos);
  const westRail = new THREE.Mesh(railWide, railMat);
  westRail.position.set(-perimeterPos, 0.31, 0);
  const eastRail = new THREE.Mesh(railWide, railMat);
  eastRail.position.set(perimeterPos, 0.31, 0);
  scene.add(northRail, southRail, westRail, eastRail);

  // Luminous vermilion runway axis lines + Apex Drift Skidpad ring
  const lineMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff4d1c,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    })
  );
  const axisN = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 56)), lineMat);
  axisN.rotation.x = -Math.PI / 2;
  axisN.position.set(0, 0.02, -1);
  const axisEW = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(70, 0.18)), lineMat);
  axisEW.rotation.x = -Math.PI / 2;
  axisEW.position.set(-6, 0.02, 14);
  const driftRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(8.2, 8.5, 64)), lineMat);
  driftRing.rotation.x = -Math.PI / 2;
  driftRing.position.set(-34, 0.024, 28);
  scene.add(axisN, axisEW, driftRing);

  // Crisp 4:1 architectural floor stencils
  const labelGeo = trackGeo(new THREE.PlaneGeometry(12.0, 3.0));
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
  addGroundLabel(0, -11.5, '01 // North & East', 'Engineered Works');
  addGroundLabel(-22, 20.5, '02 // West Wing', 'Stunt & Bowling');
  addGroundLabel(-34, 28, '02B // Skidpad', 'Apex Drift');
  addGroundLabel(0, 29.2, '03 // South Plaza', 'Connect & Exit');

  // 3. Smashable 3D "KURT" / "STANLEY" Monolith Cubes
  const sideBlockMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1a1d28, metalness: 0.72, roughness: 0.28 })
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
        new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.28, metalness: 0.38 })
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
        group: 'letter',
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

  // 4. Museum-Grade Project Billboards, Stack Totems, Contact Plaza & Stunt Arena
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
  const stackFloaters = buildStackTotems(scene, frameMat, tracker, colliders, minimapBlips);
  buildContactPlaza(scene, data, tracker, zones, minimapBlips);
  const { boostTex } = buildStuntArena(
    scene,
    isCoarse,
    frameMat,
    accentEmissiveMat,
    tracker,
    ramps,
    boostPads,
    knockables,
    minimapBlips
  );

  return {
    colliders,
    ramps,
    boostPads,
    knockables,
    zones,
    minimapBlips,
    updateVisuals: (elapsed, activeZoneId) => {
      boostTex.offset.y = -(elapsed * 1.5) % 1;

      for (let i = 0; i < stackFloaters.length; i++) {
        const obj = stackFloaters[i];
        obj.rotation.y = elapsed * (0.55 + i * 0.12);
        obj.rotation.x = Math.sin(elapsed * 0.7 + i) * 0.25;
        obj.position.y = 2.85 + Math.sin(elapsed * 1.7 + i * 1.3) * 0.18;
      }

      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const isActive = z.id === activeZoneId;
        if (z.ringMesh) {
          const mat = z.ringMesh.material as THREE.MeshBasicMaterial;
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.4 + i);
          mat.opacity = isActive ? 0.96 : 0.36 + pulse * 0.2;
          const targetScale = isActive ? 1.12 : 1.0;
          z.ringMesh.scale.setScalar(
            z.ringMesh.scale.x + (targetScale - z.ringMesh.scale.x) * 0.16
          );
        }
        if (z.beaconMesh) {
          const bMat = z.beaconMesh.material as THREE.MeshBasicMaterial;
          const targetOp = isActive ? 0.26 + Math.sin(elapsed * 5) * 0.06 : 0;
          bMat.opacity += (targetOp - bMat.opacity) * 0.16;
          z.beaconMesh.visible = bMat.opacity > 0.01;
          if (z.beaconMesh.visible) {
            z.beaconMesh.rotation.y = elapsed * 0.8;
          }
        }
      }

      for (let i = 0; i < animatedBeacons.length; i++) {
        const mat = animatedBeacons[i].material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 1.35 + Math.sin(elapsed * 2.2 + i * 0.8) * 0.35;
      }
    },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
