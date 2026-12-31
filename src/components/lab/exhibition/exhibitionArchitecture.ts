import * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';
import {
  CONE_FRAGMENT,
  CONE_VERTEX,
  MIST_FRAGMENT,
  MIST_VERTEX,
  PLATE_FRAGMENT,
  PLATE_VERTEX,
} from './exhibitionShaders';

export type PlateUniforms = {
  [uniform: string]: THREE.IUniform;
  uTexture: { value: THREE.Texture };
  uPlaneAspect: { value: number };
  uTexAspect: { value: number };
  uFocus: { value: number };
  uHover: { value: number };
  uVelocity: { value: number };
  uOpacity: { value: number };
  uIsReflection: { value: number };
  uCameraPos: { value: THREE.Vector3 };
};

export interface SlotEntry {
  slotIndex: number;
  projectIndex: number;
  theta: number;
  worldX: number;
  worldZ: number;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  mirrorMesh: THREE.Mesh;
  uniforms: PlateUniforms;
  mirrorUniforms: PlateUniforms;
}

function createPlaceholderPlateTexture(idxStr: string, title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0e1016';
    ctx.fillRect(0, 0, 512, 320);
    ctx.fillStyle = '#FF4D1C';
    ctx.font = '600 22px ui-monospace, monospace';
    ctx.fillText(idxStr, 36, 64);
    ctx.fillStyle = '#F4F2ED';
    ctx.font = '600 34px Inter, system-ui, sans-serif';
    ctx.fillText(title.slice(0, 24), 36, 174, 440);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildExhibitionPlates(
  scene: THREE.Scene,
  camera: THREE.Camera,
  projects: ProjectItem[],
  rotundaRadius: number,
  totalSlots: number,
  plateCenterY: number,
  isDisposed: () => boolean
): { slots: SlotEntry[]; hitMeshes: THREE.Mesh[]; dispose: () => void } {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const projectCount = Math.max(1, projects.length);
  const slotStep = (Math.PI * 2) / totalSlots;
  const plateW = 5.25;
  const plateH = 3.18;
  const plateDepth = 0.14;
  const plateAspect = plateW / plateH;

  const frontGeo = new THREE.PlaneGeometry(plateW, plateH, 16, 10);
  const slabFrameGeo = new THREE.BoxGeometry(plateW + 0.08, plateH + 0.08, plateDepth);
  geometries.push(frontGeo, slabFrameGeo);

  const slabMat = new THREE.MeshStandardMaterial({
    color: 0x10131b,
    metalness: 0.78,
    roughness: 0.26,
  });
  materials.push(slabMat);

  const loader = new THREE.TextureLoader();
  const projectMedia = projects.map((project, idx) => {
    const tex = createPlaceholderPlateTexture(String(idx + 1).padStart(2, '0'), project.title);
    textures.push(tex);
    return {
      tex: tex as THREE.Texture,
      aspect: 16 / 10,
      listeners: [] as Array<(t: THREE.Texture, a: number) => void>,
    };
  });

  projects.forEach((project, idx) => {
    if (!project.imageUrl) return;
    loader.load(
      project.imageUrl,
      (tex) => {
        if (isDisposed()) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.generateMipmaps = false;
        textures.push(tex);
        const img = tex.image as { width?: number; height?: number } | undefined;
        const aspect = img && img.width && img.height ? img.width / img.height : 16 / 10;
        projectMedia[idx].tex = tex;
        projectMedia[idx].aspect = aspect;
        projectMedia[idx].listeners.forEach((fn) => fn(tex, aspect));
      },
      undefined,
      () => {}
    );
  });

  const slots: SlotEntry[] = [];
  const hitMeshes: THREE.Mesh[] = [];

  for (let s = 0; s < totalSlots; s++) {
    const projectIndex = s % projectCount;
    const media = projectMedia[projectIndex];
    const theta = s * slotStep;
    const worldX = Math.sin(theta) * rotundaRadius;
    const worldZ = -Math.cos(theta) * rotundaRadius;

    const makeUniforms = (isReflection: number): PlateUniforms => ({
      uTexture: { value: media.tex },
      uPlaneAspect: { value: plateAspect },
      uTexAspect: { value: media.aspect },
      uFocus: { value: 0 },
      uHover: { value: 0 },
      uVelocity: { value: 0 },
      uOpacity: { value: 1 },
      uIsReflection: { value: isReflection },
      uCameraPos: { value: camera.position.clone() },
    });

    const uniforms = makeUniforms(0);
    const mirrorUniforms = makeUniforms(1);

    media.listeners.push((tex, aspect) => {
      uniforms.uTexture.value = tex;
      uniforms.uTexAspect.value = aspect;
      mirrorUniforms.uTexture.value = tex;
      mirrorUniforms.uTexAspect.value = aspect;
    });

    const frontMat = new THREE.ShaderMaterial({
      vertexShader: PLATE_VERTEX,
      fragmentShader: PLATE_FRAGMENT,
      uniforms,
      transparent: true,
      depthWrite: true,
    });
    const mirrorMat = new THREE.ShaderMaterial({
      vertexShader: PLATE_VERTEX,
      fragmentShader: PLATE_FRAGMENT,
      uniforms: mirrorUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    materials.push(frontMat, mirrorMat);

    const group = new THREE.Group();
    group.position.set(worldX, plateCenterY, worldZ);
    group.rotation.set(0, -theta, 0);

    const slabBody = new THREE.Mesh(slabFrameGeo, slabMat);
    slabBody.position.z = -plateDepth * 0.5 - 0.05;
    slabBody.renderOrder = 3;

    const hitMesh = new THREE.Mesh(frontGeo, frontMat);
    hitMesh.position.z = 0.02;
    hitMesh.renderOrder = 4;
    hitMesh.userData.projectIndex = projectIndex;
    hitMesh.userData.slotIndex = s;
    group.add(slabBody, hitMesh);
    scene.add(group);
    hitMeshes.push(hitMesh);

    const mirrorMesh = new THREE.Mesh(frontGeo, mirrorMat);
    mirrorMesh.position.set(worldX, -plateCenterY + 0.04, worldZ);
    mirrorMesh.rotation.set(0, -theta, 0);
    mirrorMesh.scale.y = -1;
    mirrorMesh.renderOrder = 1;
    scene.add(mirrorMesh);

    slots.push({
      slotIndex: s,
      projectIndex,
      theta,
      worldX,
      worldZ,
      group,
      hitMesh,
      mirrorMesh,
      uniforms,
      mirrorUniforms,
    });
  }

  return {
    slots,
    hitMeshes,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

export interface ExhibitionArchitectureRig {
  update: (elapsed: number) => void;
  dispose: () => void;
}

function createBayStencilTexture(indexStr: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(255, 77, 28, 0.72)';
    ctx.fillRect(96, 26, 64, 3);
    ctx.fillStyle = 'rgba(244, 242, 237, 0.36)';
    ctx.font = '600 42px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(indexStr, 128, 76);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds the physical dark architectural museum rotunda:
 * - Procedural PMREM studio environment map for crisp metallic & glass reflections
 * - Overhead circular anodized light-track ring with angled LED spotlights + soft volumetric cones
 * - Dark obsidian perimeter structural ribs & subtle recessed floor boundary ring
 * - Subtle illuminated exhibit bay numbers stenciled on the basalt floor
 * - Volumetric dark-studio mist wall & floating atmospheric dust motes
 */
export function buildExhibitionArchitecture(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  rotundaRadius: number,
  totalSlots: number,
  projectCount: number,
  isCoarse: boolean
): ExhibitionArchitectureRig {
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

  // 1. Procedural Studio Softbox PMREM Environment Map (gives track fixtures & pillars realistic glints)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x05060a);
  const stripGeo = new THREE.PlaneGeometry(18, 4);
  const warmMat = new THREE.MeshBasicMaterial({ color: 0xffd7ba, side: THREE.DoubleSide });
  const coolMat = new THREE.MeshBasicMaterial({ color: 0xd0dfff, side: THREE.DoubleSide });
  const s1 = new THREE.Mesh(stripGeo, warmMat);
  s1.position.set(12, 8, 8);
  s1.lookAt(0, 0, 0);
  const s2 = new THREE.Mesh(stripGeo, coolMat);
  s2.position.set(-12, 8, -8);
  s2.lookAt(0, 0, 0);
  envScene.add(s1, s2);
  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.72;
  stripGeo.dispose();
  warmMat.dispose();
  coolMat.dispose();
  pmrem.dispose();

  // 2. Real Gallery Lights (warm museum overhead key + subtle cool architectural fill)
  scene.add(new THREE.HemisphereLight(0xb8c8e8, 0x0c0d12, 0.62));

  const centerOculusLight = new THREE.PointLight(0xfff1e0, 14, 34, 1.4);
  centerOculusLight.position.set(0, 8.5, 0);
  scene.add(centerOculusLight);

  // 3. Overhead Circular Gallery Lighting Track & Architectural Oculus Ring
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161820,
      metalness: 0.85,
      roughness: 0.28,
    })
  );
  const lampLensMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3df,
      emissive: 0xffebd0,
      emissiveIntensity: 2.6,
      roughness: 0.2,
    })
  );

  const trackRadius = rotundaRadius - 2.35;
  const trackHeight = 5.95;
  const trackRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(trackRadius, 0.065, 10, 96)),
    darkMetalMat
  );
  trackRing.rotation.x = Math.PI / 2;
  trackRing.position.y = trackHeight;
  scene.add(trackRing);

  // Subtle recessed architectural floor curb hairline inside the exhibition ring
  const curbMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    })
  );
  const floorCurb = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(rotundaRadius - 2.45, rotundaRadius - 2.4, 96)),
    curbMat
  );
  floorCurb.rotation.x = -Math.PI / 2;
  floorCurb.position.y = 0.015;
  scene.add(floorCurb);

  // 4. Per-Exhibit Track Spotlights, Volumetric Light Shafts, Structural Ribs & Bay Stencils
  const lampHousingGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.36, 12));
  const lampLensGeo = trackGeo(new THREE.CircleGeometry(0.12, 12));
  const coneGeo = trackGeo(new THREE.CylinderGeometry(0.18, 2.55, 5.8, 20, 1, true));
  const coneMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: CONE_VERTEX,
      fragmentShader: CONE_FRAGMENT,
      uniforms: {
        uColor: { value: new THREE.Color(0xfff0dc) },
        uIntensity: { value: isCoarse ? 0.055 : 0.072 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
  );

  const ribGeo = trackGeo(new THREE.BoxGeometry(0.28, 7.6, 0.55));
  const stencilGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.75));
  const slotStep = (Math.PI * 2) / totalSlots;

  const stencilTextures = Array.from({ length: projectCount }, (_, i) =>
    trackTex(createBayStencilTexture(String(i + 1).padStart(2, '0')))
  );

  for (let s = 0; s < totalSlots; s++) {
    const theta = s * slotStep;
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Overhead angled spotlight fixture targeting the glass monolith
    const lampGroup = new THREE.Group();
    const lx = sinT * trackRadius;
    const lz = -cosT * trackRadius;
    lampGroup.position.set(lx, trackHeight - 0.18, lz);
    lampGroup.lookAt(sinT * rotundaRadius, 2.2, -cosT * rotundaRadius);

    const housing = new THREE.Mesh(lampHousingGeo, darkMetalMat);
    housing.rotation.x = Math.PI / 2;
    const lens = new THREE.Mesh(lampLensGeo, lampLensMat);
    lens.position.z = 0.185;
    lampGroup.add(housing, lens);
    scene.add(lampGroup);

    // Soft volumetric spotlight shaft descending onto each exhibit
    const cone = new THREE.Mesh(coneGeo, coneMat);
    const midR = rotundaRadius - 1.2;
    cone.position.set(sinT * midR, 3.05, -cosT * midR);
    cone.rotation.y = -theta;
    cone.rotation.x = -0.34;
    cone.renderOrder = 5;
    scene.add(cone);

    // Dark obsidian architectural structural rib midway between every exhibit
    const ribAngle = theta + slotStep * 0.5;
    const ribR = rotundaRadius + 1.35;
    const rib = new THREE.Mesh(ribGeo, darkMetalMat);
    rib.position.set(Math.sin(ribAngle) * ribR, 3.8, -Math.cos(ribAngle) * ribR);
    rib.rotation.y = -ribAngle;
    scene.add(rib);

    // Subtle bay index stenciled onto the wet basalt floor in front of each monolith
    const stencilR = rotundaRadius - 2.0;
    const stencilMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: stencilTextures[s % projectCount],
        transparent: true,
        depthWrite: false,
      })
    );
    const stencil = new THREE.Mesh(stencilGeo, stencilMat);
    stencil.rotation.x = -Math.PI / 2;
    stencil.rotation.z = -theta;
    stencil.position.set(sinT * stencilR, 0.02, -cosT * stencilR);
    stencil.renderOrder = 3;
    scene.add(stencil);
  }

  // 5. Smoky Dark-Studio Horizon Mist Wall & Floating Air Dust Motes
  const mistUniforms = { uTime: { value: 0 } };
  const mistCylinder = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(rotundaRadius + 5.5, rotundaRadius + 5.5, 13, 48, 1, true)),
    trackMat(
      new THREE.ShaderMaterial({
        vertexShader: MIST_VERTEX,
        fragmentShader: MIST_FRAGMENT,
        uniforms: mistUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  mistCylinder.position.y = 4.4;
  mistCylinder.renderOrder = 0;
  scene.add(mistCylinder);

  const dustCount = isCoarse ? 45 : 110;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 2 + Math.random() * (rotundaRadius - 1.5);
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 5.2;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustPoints = new THREE.Points(
    dustGeo,
    trackMat(
      new THREE.PointsMaterial({
        color: 0xdce4f4,
        size: 0.044,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  dustPoints.renderOrder = 3;
  scene.add(dustPoints);

  return {
    update: (elapsed) => {
      mistUniforms.uTime.value = elapsed;
      dustPoints.rotation.y = elapsed * 0.008;
    },
    dispose: () => {
      scene.environment = null;
      envRT.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
