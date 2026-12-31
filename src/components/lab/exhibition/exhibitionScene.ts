import * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';
import {
  FLOOR_FRAGMENT,
  FLOOR_VERTEX,
  PLATE_FRAGMENT,
  PLATE_VERTEX,
} from './exhibitionShaders';

export const EXHIBITION_MOOD_COLORS = [
  '#FF4D1C',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#A855F7',
  '#EC4899',
  '#06B6D4',
] as const;

export interface ExhibitionSceneApi {
  addImpulse: (delta: number) => void;
  setDragVelocity: (deltaIndex: number) => void;
  setDragging: (active: boolean) => void;
  focusIndex: (index: number) => void;
  stepIndex: (dir: -1 | 1) => void;
  setPointerNdc: (x: number, y: number) => void;
  pickAtNdc: (x: number, y: number) => { projectIndex: number; isFocused: boolean } | null;
  resize: (width: number, height: number) => void;
  tick: (dt: number, elapsed: number) => {
    focusedIndex: number;
    velocityAbs: number;
    hovered: boolean;
  };
  dispose: () => void;
}

interface PlateEntry {
  project: ProjectItem;
  index: number;
  moodColor: THREE.Color;
  mesh: THREE.Mesh;
  mirrorMesh: THREE.Mesh;
  uniforms: {
    uTexture: { value: THREE.Texture };
    uPlaneAspect: { value: number };
    uTexAspect: { value: number };
    uFocus: { value: number };
    uHover: { value: number };
    uVelocity: { value: number };
    uOpacity: { value: number };
    uIsReflection: { value: number };
    uTime: { value: number };
    uMoodColor: { value: THREE.Color };
  };
  mirrorUniforms: {
    uTexture: { value: THREE.Texture };
    uPlaneAspect: { value: number };
    uTexAspect: { value: number };
    uFocus: { value: number };
    uHover: { value: number };
    uVelocity: { value: number };
    uOpacity: { value: number };
    uIsReflection: { value: number };
    uTime: { value: number };
    uMoodColor: { value: THREE.Color };
  };
}

function createPlaceholderPlateTexture(idxStr: string, title: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f1016';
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

/**
 * Pure Three.js Infinite 3D Spatial Exhibition scene:
 * Seamless wrapped concave museum arc of curved glass project plates floating over
 * a synchronized wet-obsidian reflective tile floor, with inertia glide, magnetic
 * center snapping, pointer parallax, and atmospheric dark-studio mist motes.
 */
export function createExhibitionScene(
  renderer: THREE.WebGLRenderer,
  projects: ProjectItem[],
  isCoarse: boolean
): ExhibitionSceneApi {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050508);

  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.2, 120);
  camera.position.set(0, 1.95, 11.4);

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

  const count = Math.max(1, projects.length);
  const plateW = 4.55;
  const plateH = 2.84;
  const plateAspect = plateW / plateH;
  const plateGeo = trackGeo(new THREE.PlaneGeometry(plateW, plateH, 28, 18));

  const loader = new THREE.TextureLoader();
  const entries: PlateEntry[] = [];
  const primaryMeshes: THREE.Mesh[] = [];
  let disposed = false;

  projects.forEach((project, idx) => {
    const moodHex = EXHIBITION_MOOD_COLORS[idx % EXHIBITION_MOOD_COLORS.length];
    const moodColor = new THREE.Color(moodHex);
    const placeholder = trackTex(
      createPlaceholderPlateTexture(String(idx + 1).padStart(2, '0'), project.title)
    );

    const makeUniforms = (isReflection: number) => ({
      uTexture: { value: placeholder as THREE.Texture },
      uPlaneAspect: { value: plateAspect },
      uTexAspect: { value: 16 / 10 },
      uFocus: { value: idx === 0 ? 1 : 0 },
      uHover: { value: 0 },
      uVelocity: { value: 0 },
      uOpacity: { value: 1 },
      uIsReflection: { value: isReflection },
      uTime: { value: 0 },
      uMoodColor: { value: moodColor },
    });

    const uniforms = makeUniforms(0);
    const mirrorUniforms = makeUniforms(1);

    const mat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: PLATE_VERTEX,
        fragmentShader: PLATE_FRAGMENT,
        uniforms,
        transparent: true,
        depthWrite: true,
      })
    );

    const mirrorMat = trackMat(
      new THREE.ShaderMaterial({
        vertexShader: PLATE_VERTEX,
        fragmentShader: PLATE_FRAGMENT,
        uniforms: mirrorUniforms,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    const mesh = new THREE.Mesh(plateGeo, mat);
    mesh.renderOrder = 4;
    mesh.userData.projectIndex = idx;
    scene.add(mesh);
    primaryMeshes.push(mesh);

    const mirrorMesh = new THREE.Mesh(plateGeo, mirrorMat);
    mirrorMesh.scale.y = -1;
    mirrorMesh.renderOrder = 1;
    scene.add(mirrorMesh);

    if (project.imageUrl) {
      loader.load(
        project.imageUrl,
        (tex) => {
          if (disposed) {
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
          uniforms.uTexture.value = tex;
          uniforms.uTexAspect.value = aspect;
          mirrorUniforms.uTexture.value = tex;
          mirrorUniforms.uTexAspect.value = aspect;
        },
        undefined,
        () => {}
      );
    }

    entries.push({
      project,
      index: idx,
      moodColor,
      mesh,
      mirrorMesh,
      uniforms,
      mirrorUniforms,
    });
  });

  // Wet Reflective Obsidian Tile Floor rendered over inverted mirror plates
  const activeMood = new THREE.Color(EXHIBITION_MOOD_COLORS[0]);
  const floorUniforms = {
    uGlideOffset: { value: 0 },
    uMoodColor: { value: activeMood },
    uCameraPos: { value: camera.position.clone() },
  };
  const floorGeo = trackGeo(new THREE.PlaneGeometry(76, 76));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: FLOOR_VERTEX,
      fragmentShader: FLOOR_FRAGMENT,
      uniforms: floorUniforms,
      transparent: true,
      depthWrite: false,
    })
  );
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  floorMesh.renderOrder = 2;
  scene.add(floorMesh);

  // Atmospheric dark-studio floating dust motes
  const dustCount = isCoarse ? 55 : 130;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 28;
    dustPos[i * 3 + 1] = 0.4 + Math.random() * 6.5;
    dustPos[i * 3 + 2] = -10 + Math.random() * 14;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xd8dce8,
      size: 0.055,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.renderOrder = 3;
  scene.add(dustPoints);

  // Continuous infinite glide state
  let glide = 0;
  let targetGlide = 0;
  let smoothVel = 0;
  let isDragging = false;
  let snapTimeout = 0;
  let arrivalAge = 0;

  const pointerTarget = new THREE.Vector2(0, 0);
  const pointerSmooth = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const rayNdc = new THREE.Vector2();
  const lookTarget = new THREE.Vector3(0, 1.5, -1.2);
  let hoveredIndex = -1;

  const wrapSigned = (rawDelta: number) => {
    const half = count * 0.5;
    let d = ((rawDelta % count) + count) % count;
    if (d > half) d -= count;
    return d;
  };

  const getNearestIndex = (val: number) => ((Math.round(val) % count) + count) % count;

  const resize = (w: number, h: number) => {
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  return {
    addImpulse: (delta) => {
      targetGlide += delta;
      snapTimeout = 0.28;
    },
    setDragVelocity: (deltaIndex) => {
      targetGlide += deltaIndex;
      snapTimeout = 0.16;
    },
    setDragging: (active) => {
      isDragging = active;
      if (!active) snapTimeout = 0.14;
    },
    focusIndex: (index) => {
      const currentWrapped = ((targetGlide % count) + count) % count;
      const shortest = wrapSigned(index - currentWrapped);
      targetGlide += shortest;
      snapTimeout = 0;
    },
    stepIndex: (dir) => {
      targetGlide = Math.round(targetGlide) + dir;
      snapTimeout = 0;
    },
    setPointerNdc: (x, y) => {
      pointerTarget.set(x, y);
    },
    pickAtNdc: (x, y) => {
      rayNdc.set(x, y);
      raycaster.setFromCamera(rayNdc, camera);
      const hits = raycaster.intersectObjects(primaryMeshes, false);
      if (hits.length === 0) return null;
      const idx = hits[0].object.userData.projectIndex as number;
      const focused = getNearestIndex(glide);
      return { projectIndex: idx, isFocused: idx === focused };
    },
    resize,
    tick: (dt, elapsed) => {
      arrivalAge += dt;

      if (!isDragging) {
        if (snapTimeout > 0) {
          snapTimeout = Math.max(0, snapTimeout - dt);
        } else {
          // Gentle magnetic snap toward nearest plate when idle
          const snapped = Math.round(targetGlide);
          targetGlide += (snapped - targetGlide) * Math.min(1, dt * 6.5);
        }
      }

      const prevGlide = glide;
      const followRate = isDragging ? 14 : 7.8;
      glide += (targetGlide - glide) * (1 - Math.exp(-followRate * dt));
      const instantVel = (glide - prevGlide) / Math.max(0.008, dt);
      smoothVel += (instantVel - smoothVel) * Math.min(1, dt * 10);

      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 6));

      // Pull camera back so the full sweeping gallery arc + wet obsidian floor reflections breathe cleanly
      const isPortrait = camera.aspect < 0.85;
      const baseZ = isPortrait ? 13.8 : 9.45;
      const arrivalPull = Math.exp(-arrivalAge * 3.1) * 3.6;

      camera.position.x = THREE.MathUtils.lerp(
        camera.position.x,
        pointerSmooth.x * 0.55,
        Math.min(1, dt * 5)
      );
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        (isPortrait ? 1.85 : 1.92) + pointerSmooth.y * 0.2,
        Math.min(1, dt * 5)
      );
      camera.position.z = THREE.MathUtils.lerp(
        camera.position.z,
        baseZ + arrivalPull + Math.min(0.65, Math.abs(smoothVel) * 0.18),
        Math.min(1, dt * 5.2)
      );
      lookTarget.set(pointerSmooth.x * 0.18, isPortrait ? 1.15 : 1.12, -1.6);
      camera.lookAt(lookTarget);

      // Raycast hover detection on desktop fine pointer
      if (!isCoarse && !isDragging) {
        raycaster.setFromCamera(pointerTarget, camera);
        const hits = raycaster.intersectObjects(primaryMeshes, false);
        hoveredIndex = hits.length > 0 ? (hits[0].object.userData.projectIndex as number) : -1;
      } else {
        hoveredIndex = -1;
      }

      const focusedIndex = getNearestIndex(glide);
      activeMood.lerp(entries[focusedIndex].moodColor, Math.min(1, dt * 4.5));

      const spacing = isPortrait ? 5.1 : 5.45;
      const plateCenterY = 1.72;

      for (let i = 0; i < entries.length; i++) {
        const e = entries[i];
        const delta = wrapSigned(i - glide);
        const absD = Math.abs(delta);
        const focus = Math.max(0, 1 - absD * 0.92);
        const smoothFocus = focus * focus * (3 - 2 * focus);

        // Sweeping architectural museum concave gallery arc
        const px = delta * spacing;
        const pz = -Math.pow(absD, 1.45) * 1.15 + smoothFocus * 0.55;
        const py = plateCenterY + smoothFocus * 0.08 + Math.sin(elapsed * 0.9 + i) * 0.025;
        const rotY = -delta * 0.23;

        e.mesh.position.set(px, py, pz);
        e.mesh.rotation.set(0, rotY, 0);

        e.mirrorMesh.position.set(px, -py + 0.02, pz);
        e.mirrorMesh.rotation.set(0, rotY, 0);

        const targetHover = hoveredIndex === i ? 1 : 0;
        const nextHover = e.uniforms.uHover.value + (targetHover - e.uniforms.uHover.value) * Math.min(1, dt * 8);
        const edgeFade = THREE.MathUtils.clamp(1 - Math.max(0, absD - 2.3) * 0.65, 0.05, 1);

        e.uniforms.uFocus.value = smoothFocus;
        e.uniforms.uHover.value = nextHover;
        e.uniforms.uVelocity.value = smoothVel;
        e.uniforms.uOpacity.value = edgeFade;
        e.uniforms.uTime.value = elapsed;

        e.mirrorUniforms.uFocus.value = smoothFocus;
        e.mirrorUniforms.uHover.value = nextHover;
        e.mirrorUniforms.uVelocity.value = smoothVel;
        e.mirrorUniforms.uOpacity.value = edgeFade;
        e.mirrorUniforms.uTime.value = elapsed;
      }

      floorUniforms.uGlideOffset.value = glide * spacing;
      floorUniforms.uCameraPos.value.copy(camera.position);

      dustPoints.rotation.y = elapsed * 0.012 - glide * 0.08;

      renderer.render(scene, camera);

      return {
        focusedIndex,
        velocityAbs: Math.abs(smoothVel),
        hovered: hoveredIndex !== -1,
      };
    },
    dispose: () => {
      disposed = true;
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}
