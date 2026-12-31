import * as THREE from 'three';
import type { PortfolioData } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import type { StaticCollider, WorldMinimapBlip, WorldZone } from './worldTypes';
import {
  createGroundLabelTexture,
  createPlaqueHeaderTexture,
  createProjectFallbackTexture,
  createSoftRadialTexture,
} from './worldTextures';

export interface LandmarkTracker {
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T;
  trackMat: <T extends THREE.Material>(m: T) => T;
  trackTex: <T extends THREE.Texture>(t: T) => T;
}

const MOOD_COLORS = [
  '#FF4D1C',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#06B6D4',
];

const PROJECT_SLOTS: Array<{ x: number; z: number; rotY: number }> = [
  { x: -16, z: -26, rotY: 0.34 },
  { x: 0, z: -30, rotY: 0 },
  { x: 16, z: -26, rotY: -0.34 },
  { x: 29, z: -13, rotY: -Math.PI / 2 + 0.25 },
  { x: 31, z: 3, rotY: -Math.PI / 2 },
  { x: 27, z: 19, rotY: -Math.PI / 2 - 0.35 },
  { x: -26, z: -14, rotY: Math.PI / 2 - 0.3 },
];

export function buildProjectBillboards(
  scene: THREE.Scene,
  data: PortfolioData,
  isCoarse: boolean,
  frameMat: THREE.Material,
  tracker: LandmarkTracker,
  colliders: StaticCollider[],
  zones: WorldZone[],
  minimapBlips: WorldMinimapBlip[],
  animatedBeacons: THREE.Mesh[]
): void {
  const { trackGeo, trackMat, trackTex } = tracker;
  const plinthGeo = trackGeo(new THREE.BoxGeometry(7.2, 0.34, 1.4));
  const frameGeo = trackGeo(new THREE.BoxGeometry(7.8, 5.45, 0.46));
  const screenGeo = trackGeo(new THREE.PlaneGeometry(7.1, 4.12));
  const headerGeo = trackGeo(new THREE.PlaneGeometry(7.1, 0.96));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.46, 2.25, 0.68));
  const zoneRingGeo = trackGeo(new THREE.RingGeometry(2.75, 3.12, 40));
  const beaconCylGeo = trackGeo(new THREE.CylinderGeometry(2.85, 2.85, 1.25, 32, 1, true));
  const glowPlaneGeo = trackGeo(new THREE.PlaneGeometry(8.4, 8.4));
  const textureLoader = new THREE.TextureLoader();

  data.projects.slice(0, PROJECT_SLOTS.length).forEach((project, idx) => {
    const slot = PROJECT_SLOTS[idx];
    const moodHex = MOOD_COLORS[idx % MOOD_COLORS.length];
    const idxStr = String(idx + 1).padStart(2, '0');

    const group = new THREE.Group();
    group.position.set(slot.x, 0, slot.z);
    group.rotation.y = slot.rotY;

    // Architectural base plinth + twin structural columns
    const plinth = new THREE.Mesh(plinthGeo, frameMat);
    plinth.position.set(0, 0.17, 0);
    plinth.receiveShadow = true;
    const legL = new THREE.Mesh(legGeo, frameMat);
    legL.position.set(-2.95, 1.28, 0);
    legL.castShadow = !isCoarse;
    const legR = new THREE.Mesh(legGeo, frameMat);
    legR.position.set(2.95, 1.28, 0);
    legR.castShadow = !isCoarse;
    group.add(plinth, legL, legR);

    // Main monolithic display slab
    const board = new THREE.Mesh(frameGeo, frameMat);
    board.position.set(0, 4.45, 0);
    board.castShadow = !isCoarse;
    board.receiveShadow = true;
    group.add(board);

    // Glowing recessed crown + base mood-accent light bars
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: moodHex,
        emissive: moodHex,
        emissiveIntensity: 1.65,
        roughness: 0.25,
      })
    );
    const crownBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.84, 0.11, 0.5)), accentMat);
    crownBar.position.set(0, 7.22, 0);
    const chinBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.84, 0.06, 0.5)), accentMat);
    chinBar.position.set(0, 1.72, 0);
    group.add(crownBar, chinBar);
    animatedBeacons.push(crownBar);

    // Live project screenshot texture
    const fallbackTex = trackTex(createProjectFallbackTexture(idxStr, project.title, project.category));
    const screenMat = trackMat(new THREE.MeshBasicMaterial({ map: fallbackTex }));

    if (project.imageUrl) {
      textureLoader.load(
        project.imageUrl,
        (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.minFilter = THREE.LinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = false;
          trackTex(tex);
          screenMat.map = tex;
          screenMat.needsUpdate = true;
        },
        undefined,
        () => {}
      );
    }

    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 4.92, 0.25);
    group.add(screenMesh);

    const stackSummary = project.stack.slice(0, 3).join(' · ');
    const headerTex = trackTex(
      createPlaqueHeaderTexture(idxStr, project.title, stackSummary, project.year, moodHex)
    );
    const headerMesh = new THREE.Mesh(
      headerGeo,
      trackMat(new THREE.MeshBasicMaterial({ map: headerTex }))
    );
    headerMesh.position.set(0, 2.34, 0.25);
    group.add(headerMesh);

    scene.add(group);

    // Accurate oriented OBB collider matching slot.rotY
    colliders.push({
      x: slot.x,
      z: slot.z,
      halfW: 3.7,
      halfD: 0.9,
      cosY: Math.cos(slot.rotY),
      sinY: Math.sin(slot.rotY),
    });

    // Illuminated parking pad directly in front of each billboard
    const padDist = 5.6;
    const padX = slot.x + Math.sin(slot.rotY) * padDist;
    const padZ = slot.z + Math.cos(slot.rotY) * padDist;

    const glowTex = trackTex(
      createSoftRadialTexture(`${moodHex}44`, `${moodHex}00`)
    );
    const padGlow = new THREE.Mesh(
      glowPlaneGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          map: glowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
    );
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.set(padX, 0.025, padZ);
    scene.add(padGlow);

    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: moodHex,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ringMesh = new THREE.Mesh(zoneRingGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(padX, 0.04, padZ);
    scene.add(ringMesh);

    // Holographic vertical lock-on beacon cylinder (rises when parked inside)
    const beaconMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: moodHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beaconMesh = new THREE.Mesh(beaconCylGeo, beaconMat);
    beaconMesh.position.set(padX, 0.62, padZ);
    beaconMesh.visible = false;
    scene.add(beaconMesh);

    zones.push({
      id: `project-${project.id}`,
      kind: 'project',
      label: project.title,
      sublabel: `${idxStr} · ${project.category} · ${project.year}`,
      x: padX,
      z: padZ,
      radius: 3.7,
      colorHex: moodHex,
      project,
      ringMesh,
      beaconMesh,
    });
    minimapBlips.push({
      id: `project-${project.id}`,
      label: project.title,
      x: padX,
      z: padZ,
      kind: 'project',
      colorHex: moodHex,
    });
  });
}

/** Architectural Engineering Stack Totems with floating rotating geometric sculptures */
export function buildStackTotems(
  scene: THREE.Scene,
  frameMat: THREE.Material,
  tracker: LandmarkTracker,
  colliders: StaticCollider[],
  minimapBlips: WorldMinimapBlip[]
): THREE.Object3D[] {
  const { trackGeo, trackMat, trackTex } = tracker;
  const pedGeo = trackGeo(new THREE.CylinderGeometry(1.15, 1.4, 1.35, 8));
  const ringGeo = trackGeo(new THREE.TorusGeometry(1.25, 0.045, 8, 28));
  const lblGeo = trackGeo(new THREE.PlaneGeometry(5.6, 1.4));

  const sculptureMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4d8e4,
      metalness: 0.92,
      roughness: 0.16,
    })
  );

  const specs = [
    { id: 'totem-fe', x: 19.5, z: -3, kicker: 'Frontend', title: 'React & TS', color: '#FF4D1C', shape: 'octa' },
    { id: 'totem-be', x: 19.5, z: 9, kicker: 'Backend', title: 'Laravel & Node', color: '#3B82F6', shape: 'torus' },
    { id: 'totem-3d', x: 19.5, z: 21, kicker: 'Graphics', title: 'WebGL & GLSL', color: '#10B981', shape: 'ico' },
  ] as const;

  const floaters: THREE.Object3D[] = [];

  for (const s of specs) {
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);

    const ped = new THREE.Mesh(pedGeo, frameMat);
    ped.position.y = 0.68;
    const haloMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: s.color,
        emissive: s.color,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      })
    );
    const halo = new THREE.Mesh(ringGeo, haloMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.y = 1.38;

    const geo =
      s.shape === 'octa'
        ? trackGeo(new THREE.OctahedronGeometry(0.88, 0))
        : s.shape === 'torus'
          ? trackGeo(new THREE.TorusKnotGeometry(0.56, 0.18, 64, 10))
          : trackGeo(new THREE.IcosahedronGeometry(0.84, 0));

    const art = new THREE.Mesh(geo, sculptureMat);
    art.position.y = 2.85;
    floaters.push(art);

    const lblTex = trackTex(createGroundLabelTexture(s.kicker, s.title, s.color));
    const lbl = new THREE.Mesh(
      lblGeo,
      trackMat(new THREE.MeshBasicMaterial({ map: lblTex, transparent: true, depthWrite: false }))
    );
    lbl.rotation.x = -Math.PI / 2;
    lbl.position.set(0, 0.03, 2.75);

    g.add(ped, halo, art, lbl);
    scene.add(g);

    colliders.push({ x: s.x, z: s.z, halfW: 1.35, halfD: 1.35, cosY: 1, sinY: 0 });
    minimapBlips.push({ id: s.id, label: s.title, x: s.x, z: s.z, kind: 'totem', colorHex: s.color });
  }

  return floaters;
}

export function buildContactPlaza(
  scene: THREE.Scene,
  data: PortfolioData,
  tracker: LandmarkTracker,
  zones: WorldZone[],
  minimapBlips: WorldMinimapBlip[]
): void {
  const { trackGeo, trackMat, trackTex } = tracker;
  const ringGeo = trackGeo(new THREE.RingGeometry(2.15, 2.52, 36));
  const beaconGeo = trackGeo(new THREE.CylinderGeometry(2.3, 2.3, 1.0, 28, 1, true));
  const labelGeo = trackGeo(new THREE.PlaneGeometry(6.4, 1.6));

  const pads: Array<{
    id: string;
    kind: WorldZone['kind'];
    label: string;
    sublabel: string;
    x: number;
    z: number;
    colorHex: string;
    href?: string;
  }> = [
    {
      id: 'pad-email',
      kind: 'email',
      label: 'Copy Email',
      sublabel: data.contact.email,
      x: -11.5,
      z: 35,
      colorHex: '#FF4D1C',
    },
    {
      id: 'pad-github',
      kind: 'github',
      label: 'GitHub',
      sublabel: 'Open github.com profile',
      x: -3.8,
      z: 35,
      colorHex: '#F4F2ED',
      href: safeHref(data.contact.githubUrl) ?? undefined,
    },
    {
      id: 'pad-linkedin',
      kind: 'linkedin',
      label: 'LinkedIn',
      sublabel: 'Open LinkedIn profile',
      x: 3.8,
      z: 35,
      colorHex: '#3B82F6',
      href: safeHref(data.contact.linkedinUrl) ?? undefined,
    },
    {
      id: 'pad-lab',
      kind: 'lab',
      label: 'Return to Lab',
      sublabel: 'Exit back to Studio Lab',
      x: 11.5,
      z: 35,
      colorHex: '#10B981',
    },
  ];

  for (const pad of pads) {
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: pad.colorHex,
        transparent: true,
        opacity: 0.5,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(pad.x, 0.04, pad.z);
    scene.add(ringMesh);

    const beaconMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: pad.colorHex,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    beaconMesh.position.set(pad.x, 0.5, pad.z);
    beaconMesh.visible = false;
    scene.add(beaconMesh);

    const lblTex = trackTex(createGroundLabelTexture(pad.kind, pad.label, pad.colorHex));
    const lblMesh = new THREE.Mesh(
      labelGeo,
      trackMat(new THREE.MeshBasicMaterial({ map: lblTex, transparent: true, depthWrite: false }))
    );
    lblMesh.rotation.x = -Math.PI / 2;
    lblMesh.position.set(pad.x, 0.03, pad.z + 3.6);
    scene.add(lblMesh);

    zones.push({
      id: pad.id,
      kind: pad.kind,
      label: pad.label,
      sublabel: pad.sublabel,
      x: pad.x,
      z: pad.z,
      radius: 3.1,
      colorHex: pad.colorHex,
      href: pad.href,
      ringMesh,
      beaconMesh,
    });
    minimapBlips.push({
      id: pad.id,
      label: pad.label,
      x: pad.x,
      z: pad.z,
      kind: 'contact',
      colorHex: pad.colorHex,
    });
  }
}
