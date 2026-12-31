import * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';
import {
  FLOOR_FRAGMENT,
  FLOOR_VERTEX,
  MIST_FRAGMENT,
  MIST_VERTEX,
  PLATE_FRAGMENT,
  PLATE_VERTEX,
} from './exhibitionShaders';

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
    hoveredIndex: number;
    velocityAbs: number;
  };
  dispose: () => void;
}

interface PlateUniforms {
  uTexture: { value: THREE.Texture };
  uPlaneAspect: { value: number };
  uTexAspect: { value: number };
  uFocus: { value: number };
  uHover: { value: number };
  uVelocity: { value: number };
  uOpacity: { value: number };
  uIsReflection: { value: number };
  uCameraPos: { value: THREE.Vector3 };
}

interface SlotEntry {
  slotIndex: number;
  projectIndex: number;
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

/**
 * First-Person Circular 3D Spatial Exhibition Rotunda:
 * Places the viewer INSIDE a grand dark circular museum gallery hall looking diagonally
 * down a sweeping curved wall of thick smoked-glass exhibition slabs receding into
 * smoky dark-studio mist, with anisotropic blurred reflections across honed wet basalt tiles.
 */
export function createExhibitionScene(
  renderer: THREE.WebGLRenderer,
  projects: ProjectItem[],
  isCoarse: boolean
): ExhibitionSceneApi {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040508);

  // Human-eye first-person perspective FOV
  const camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.2, 120);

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

  const projectCount = Math.max(1, projects.length);
  // 2 full cycles around a 360-degree rotunda (14 glass monoliths) so the curved wall never breaks!
  const totalSlots = projectCount * 2;
  const rotundaRadius = 15.2;
  const slotAngleStep = (Math.PI * 2) / totalSlots;

  const plateW = 5.25;
  const plateH = 3.18;
  const plateDepth = 0.14;
  const plateAspect = plateW / plateH;

  const frontGeo = trackGeo(new THREE.PlaneGeometry(plateW, plateH, 24, 14));
  const slabFrameGeo = trackGeo(new THREE.BoxGeometry(plateW + 0.08, plateH + 0.08, plateDepth));
  const slabMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x0b0d13,
      transparent: true,
      opacity: 0.92,
    })
  );

  // Preload one shared texture entry per unique project
  const loader = new THREE.TextureLoader();
  const projectMedia = projects.map((project, idx) => ({
    tex: trackTex(
      createPlaceholderPlateTexture(String(idx + 1).padStart(2, '0'), project.title)
    ) as THREE.Texture,
    aspect: 16 / 10,
    listeners: [] as Array<(t: THREE.Texture, a: number) => void>,
  }));

  let disposed = false;
  projects.forEach((project, idx) => {
    if (!project.imageUrl) return;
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
  const plateCenterY = 2.08;

  for (let s = 0; s < totalSlots; s++) {
    const projectIndex = s % projectCount;
    const media = projectMedia[projectIndex];

    const makeUniforms = (isReflection: number) => ({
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

    const frontMat = trackMat(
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

    const group = new THREE.Group();
    const slabBody = new THREE.Mesh(slabFrameGeo, slabMat);
    slabBody.position.z = -plateDepth * 0.5 - 0.06;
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
    mirrorMesh.scale.y = -1;
    mirrorMesh.renderOrder = 1;
    scene.add(mirrorMesh);

    slots.push({
      slotIndex: s,
      projectIndex,
      group,
      hitMesh,
      mirrorMesh,
      uniforms,
      mirrorUniforms,
    });
  }

  // Wet Honed-Basalt Architectural Floor over the blurred reflection layer
  const floorUniforms = {
    uAngleOffset: { value: 0 },
    uCameraPos: { value: camera.position.clone() },
  };
  const floorGeo = trackGeo(new THREE.CircleGeometry(42, 64));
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

  // Smoky Dark-Studio Volumetric Horizon Mist Cylinder right behind the glass wall
  const mistUniforms = { uTime: { value: 0 } };
  const mistGeo = trackGeo(new THREE.CylinderGeometry(rotundaRadius + 4.8, rotundaRadius + 4.8, 12, 48, 1, true));
  const mistMat = trackMat(
    new THREE.ShaderMaterial({
      vertexShader: MIST_VERTEX,
      fragmentShader: MIST_FRAGMENT,
      uniforms: mistUniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    })
  );
  const mistCylinder = new THREE.Mesh(mistGeo, mistMat);
  mistCylinder.position.y = 4.2;
  mistCylinder.renderOrder = 0;
  scene.add(mistCylinder);

  // Subtle ambient studio air dust motes
  const dustCount = isCoarse ? 40 : 95;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 4 + Math.random() * 14;
    dustPos[i * 3] = Math.cos(a) * r;
    dustPos[i * 3 + 1] = 0.5 + Math.random() * 5.2;
    dustPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xcbd4e8,
      size: 0.042,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  dustPoints.renderOrder = 3;
  scene.add(dustPoints);

  // Continuous first-person walk/glide state along the circular gallery wall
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
  const lookTarget = new THREE.Vector3();
  let hoveredSlot = -1;

  const getNearestProjectIndex = (val: number) =>
    ((Math.round(val) % projectCount) + projectCount) % projectCount;

  const resize = (w: number, h: number) => {
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 0.85 ? 62 : 52;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  return {
    addImpulse: (delta) => {
      targetGlide += delta;
      snapTimeout = 0.3;
    },
    setDragVelocity: (deltaIndex) => {
      targetGlide += deltaIndex;
      snapTimeout = 0.16;
    },
    setDragging: (active) => {
      isDragging = active;
      if (!active) snapTimeout = 0.16;
    },
    focusIndex: (projectIdx) => {
      const curMod = ((targetGlide % projectCount) + projectCount) % projectCount;
      let diff = projectIdx - curMod;
      if (diff > projectCount * 0.5) diff -= projectCount;
      if (diff < -projectCount * 0.5) diff += projectCount;
      targetGlide += diff;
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
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      const projectIndex = hits[0].object.userData.projectIndex as number;
      const focused = getNearestProjectIndex(glide);
      return { projectIndex, isFocused: projectIndex === focused };
    },
    resize,
    tick: (dt, elapsed) => {
      arrivalAge += dt;

      if (!isDragging) {
        if (snapTimeout > 0) {
          snapTimeout = Math.max(0, snapTimeout - dt);
        } else {
          const snapped = Math.round(targetGlide);
          targetGlide += (snapped - targetGlide) * Math.min(1, dt * 5.2);
        }
      }

      const prevGlide = glide;
      const followRate = isDragging ? 13 : 6.8;
      glide += (targetGlide - glide) * (1 - Math.exp(-followRate * dt));
      const instantVel = (glide - prevGlide) / Math.max(0.008, dt);
      smoothVel += (instantVel - smoothVel) * Math.min(1, dt * 9.5);

      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 4.8));

      // FIRST-PERSON ARCHITECTURAL GALLERY CAMERA:
      // Stands close along the left curving wall looking diagonally down the sweeping 360-deg arc
      // so the foreground plate towers close on the left while 4-5 plates curve gracefully to the right!
      const isPortrait = camera.aspect < 0.85;
      const arrivalSweep = Math.exp(-arrivalAge * 2.4);

      const eyeX = (isPortrait ? -2.4 : -9.2) + pointerSmooth.x * 0.45 - arrivalSweep * 1.8;
      const eyeY = (isPortrait ? 1.56 : 1.44) + pointerSmooth.y * 0.16 + arrivalSweep * 0.8;
      const eyeZ = (isPortrait ? 1.4 : -2.2) + arrivalSweep * 3.2;

      camera.position.set(eyeX, eyeY, eyeZ);

      // Look tangentially down the sweeping glass wall & glossy honed basalt floor
      lookTarget.set(
        (isPortrait ? -0.4 : 4.2) + pointerSmooth.x * 1.1,
        (isPortrait ? 1.58 : 1.62) + pointerSmooth.y * 0.42,
        -13.8
      );
      camera.lookAt(lookTarget);

      // Raycast hover detection
      if (!isCoarse && !isDragging) {
        raycaster.setFromCamera(pointerTarget, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        hoveredSlot = hits.length > 0 ? (hits[0].object.userData.slotIndex as number) : -1;
      } else {
        hoveredSlot = -1;
      }

      // Place slot 0 (LikhangKamay) dead-center of the first-person sightline (+0.36 rad)
      // so slots -2/-1 tower dramatically in left foreground while +1/+2/+3 curve right into depth!
      const heroAngle = isPortrait ? -0.14 : 0.36;
      const glideAngle = glide * slotAngleStep;

      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        // Angle on the 360-degree museum rotunda wall
        const theta = heroAngle + s.slotIndex * slotAngleStep - glideAngle;
        const px = Math.sin(theta) * rotundaRadius;
        const pz = -Math.cos(theta) * rotundaRadius;

        s.group.position.set(px, plateCenterY, pz);
        // Face inward toward the center of the rotunda (concave curved museum gallery!)
        s.group.rotation.set(0, -theta, 0);

        s.mirrorMesh.position.set(px, -plateCenterY + 0.04, pz);
        s.mirrorMesh.rotation.set(0, -theta, 0);

        // Compute wrapped angular distance from the hero sweet spot
        let angDiff = ((theta - heroAngle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const slotDist = Math.abs(angDiff) / slotAngleStep;
        const focus = Math.max(0, 1 - slotDist * 0.72);
        const smoothFocus = focus * focus * (3 - 2 * focus);

        const targetHover = hoveredSlot === i ? 1 : 0;
        const nextHover =
          s.uniforms.uHover.value + (targetHover - s.uniforms.uHover.value) * Math.min(1, dt * 8);

        // Hide plates far behind the viewer's back to keep GPU draw razor-clean
        const visible = Math.abs(angDiff) < Math.PI * 0.72;
        s.group.visible = visible;
        s.mirrorMesh.visible = visible;

        if (visible) {
          s.uniforms.uFocus.value = smoothFocus;
          s.uniforms.uHover.value = nextHover;
          s.uniforms.uVelocity.value = smoothVel;
          s.uniforms.uCameraPos.value.copy(camera.position);

          s.mirrorUniforms.uFocus.value = smoothFocus;
          s.mirrorUniforms.uHover.value = nextHover;
          s.mirrorUniforms.uVelocity.value = smoothVel;
          s.mirrorUniforms.uCameraPos.value.copy(camera.position);
        }
      }

      floorUniforms.uAngleOffset.value = glideAngle;
      floorUniforms.uCameraPos.value.copy(camera.position);
      mistUniforms.uTime.value = elapsed;
      dustPoints.rotation.y = -glideAngle * 0.35 + elapsed * 0.01;

      renderer.render(scene, camera);

      const hoveredProjectIdx = hoveredSlot >= 0 ? slots[hoveredSlot].projectIndex : -1;
      return {
        focusedIndex: getNearestProjectIndex(glide),
        hoveredIndex: hoveredProjectIdx,
        velocityAbs: Math.abs(smoothVel),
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
