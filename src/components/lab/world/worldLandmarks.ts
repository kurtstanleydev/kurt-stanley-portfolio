import * as THREE from 'three';
import type { PortfolioData } from '../../../data/portfolio';
import { safeHref } from '../../../utils/url';
import type { StaticCollider, WorldMinimapBlip, WorldZone } from './worldTypes';
import {
  createGroundLabelTexture,
  createPlaqueHeaderTexture,
  createProjectFallbackTexture,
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
  { x: -16, z: -24, rotY: 0.34 },
  { x: 0, z: -28, rotY: 0 },
  { x: 16, z: -24, rotY: -0.34 },
  { x: 28, z: -12, rotY: -Math.PI / 2 + 0.25 },
  { x: 30, z: 4, rotY: -Math.PI / 2 },
  { x: 26, z: 20, rotY: -Math.PI / 2 - 0.35 },
  { x: -24, z: -12, rotY: Math.PI / 2 - 0.3 },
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
  const frameGeo = trackGeo(new THREE.BoxGeometry(7.6, 5.2, 0.44));
  const screenGeo = trackGeo(new THREE.PlaneGeometry(7.0, 4.1));
  const headerGeo = trackGeo(new THREE.PlaneGeometry(7.0, 0.76));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.42, 2.2, 0.62));
  const zoneRingGeo = trackGeo(new THREE.RingGeometry(2.7, 3.05, 36));
  const textureLoader = new THREE.TextureLoader();

  data.projects.slice(0, PROJECT_SLOTS.length).forEach((project, idx) => {
    const slot = PROJECT_SLOTS[idx];
    const moodHex = MOOD_COLORS[idx % MOOD_COLORS.length];
    const idxStr = String(idx + 1).padStart(2, '0');

    const group = new THREE.Group();
    group.position.set(slot.x, 0, slot.z);
    group.rotation.y = slot.rotY;

    const legL = new THREE.Mesh(legGeo, frameMat);
    legL.position.set(-2.9, 1.1, 0);
    legL.castShadow = !isCoarse;
    const legR = new THREE.Mesh(legGeo, frameMat);
    legR.position.set(2.9, 1.1, 0);
    legR.castShadow = !isCoarse;
    group.add(legL, legR);

    const board = new THREE.Mesh(frameGeo, frameMat);
    board.position.set(0, 4.15, 0);
    board.castShadow = !isCoarse;
    board.receiveShadow = true;
    group.add(board);

    const accentBar = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(7.62, 0.11, 0.48)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: moodHex,
          emissive: moodHex,
          emissiveIntensity: 1.4,
          roughness: 0.3,
        })
      )
    );
    accentBar.position.set(0, 6.8, 0);
    group.add(accentBar);
    animatedBeacons.push(accentBar);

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
    screenMesh.position.set(0, 4.5, 0.24);
    group.add(screenMesh);

    const headerTex = trackTex(createPlaqueHeaderTexture(idxStr, project.title, project.year));
    const headerMesh = new THREE.Mesh(
      headerGeo,
      trackMat(new THREE.MeshBasicMaterial({ map: headerTex }))
    );
    headerMesh.position.set(0, 2.02, 0.24);
    group.add(headerMesh);

    scene.add(group);
    colliders.push({ x: slot.x, z: slot.z, halfW: 3.4, halfD: 1.2 });

    const padDist = 5.4;
    const padX = slot.x + Math.sin(slot.rotY) * padDist;
    const padZ = slot.z + Math.cos(slot.rotY) * padDist;
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: moodHex,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ringMesh = new THREE.Mesh(zoneRingGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(padX, 0.04, padZ);
    scene.add(ringMesh);

    zones.push({
      id: `project-${project.id}`,
      kind: 'project',
      label: project.title,
      sublabel: `${idxStr} · ${project.category} · ${project.year}`,
      x: padX,
      z: padZ,
      radius: 3.6,
      colorHex: moodHex,
      project,
      ringMesh,
    });
    minimapBlips.push({ id: project.id, x: padX, z: padZ, kind: 'project' });
  });
}

export function buildContactPlaza(
  scene: THREE.Scene,
  data: PortfolioData,
  tracker: LandmarkTracker,
  zones: WorldZone[],
  minimapBlips: WorldMinimapBlip[]
): void {
  const { trackGeo, trackMat, trackTex } = tracker;
  const ringGeo = trackGeo(new THREE.RingGeometry(2.15, 2.5, 32));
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
      x: -10.5,
      z: 34,
      colorHex: '#FF4D1C',
    },
    {
      id: 'pad-github',
      kind: 'github',
      label: 'GitHub',
      sublabel: 'Open github.com profile',
      x: -3.5,
      z: 34,
      colorHex: '#F4F2ED',
      href: safeHref(data.contact.githubUrl) ?? undefined,
    },
    {
      id: 'pad-linkedin',
      kind: 'linkedin',
      label: 'LinkedIn',
      sublabel: 'Open LinkedIn profile',
      x: 3.5,
      z: 34,
      colorHex: '#3B82F6',
      href: safeHref(data.contact.linkedinUrl) ?? undefined,
    },
    {
      id: 'pad-lab',
      kind: 'lab',
      label: 'Return to Lab',
      sublabel: 'Exit back to Studio Lab',
      x: 10.5,
      z: 34,
      colorHex: '#10B981',
    },
  ];

  for (const pad of pads) {
    const ringMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: pad.colorHex,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.position.set(pad.x, 0.04, pad.z);
    scene.add(ringMesh);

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
    });
    minimapBlips.push({ id: pad.id, x: pad.x, z: pad.z, kind: 'contact' });
  }
}
