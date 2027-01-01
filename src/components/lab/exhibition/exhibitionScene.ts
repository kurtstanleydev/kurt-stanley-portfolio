import * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';
import {
  buildExhibitionArchitecture,
  buildExhibitionPlates,
} from './exhibitionArchitecture';
import { FLOOR_FRAGMENT, FLOOR_VERTEX } from './exhibitionShaders';

export interface WalkInputState {
  forward: number; // -1..1
  strafe: number; // -1..1
  sprint: boolean;
}

export interface ExhibitionSceneApi {
  addLookDelta: (dxRad: number, dyRad: number) => void;
  addScrollWalk: (delta: number) => void;
  setDragging: (active: boolean) => void;
  walkToProject: (projectIdx: number) => void;
  stepProject: (dir: -1 | 1) => void;
  setPointerNdc: (x: number, y: number) => void;
  pickAtNdc: (x: number, y: number) => { projectIndex: number } | null;
  resize: (width: number, height: number) => void;
  renderStatic: () => void;
  tick: (
    dt: number,
    elapsed: number,
    walkInput: WalkInputState
  ) => {
    focusedIndex: number;
    hoveredIndex: number;
    moveSpeed: number;
    footstepTriggered: boolean;
  };
  dispose: () => void;
}

function wrapAngleDiff(a: number, b: number): number {
  let d = (a - b) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Walkable First-Person 3D Architectural Exhibition Hall:
 * All 14 smoked-glass monoliths, track spotlights, structural ribs, and honed basalt
 * stone slabs stand physically stationary in world space while the visitor freely walks
 * (WASD / Arrows / Scroll / Mobile Stick) and looks around 360° inside the museum rotunda.
 */
export function createExhibitionScene(
  renderer: THREE.WebGLRenderer,
  projects: ProjectItem[],
  isCoarse: boolean
): ExhibitionSceneApi {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040508);

  const camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.2, 130);
  const projectCount = Math.max(1, projects.length);
  const totalSlots = projectCount * 2;
  const rotundaRadius = 15.2;
  const plateCenterY = 2.08;
  const walkMaxRadius = 11.4;
  let disposed = false;

  const arch = buildExhibitionArchitecture(
    renderer,
    scene,
    rotundaRadius,
    totalSlots,
    projectCount,
    isCoarse
  );

  const plates = buildExhibitionPlates(
    scene,
    camera,
    projects,
    rotundaRadius,
    totalSlots,
    plateCenterY,
    renderer.capabilities.getMaxAnisotropy(),
    () => disposed
  );
  const { slots, hitMeshes } = plates;

  // Physically stationary world-space honed wet-basalt floor (zero spinning floor / zero circle bug!)
  const floorUniforms = {
    uCameraPos: { value: camera.position.clone() },
    uRotundaRadius: { value: rotundaRadius },
  };
  const floorGeo = new THREE.PlaneGeometry(140, 140);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.ShaderMaterial({
    vertexShader: FLOOR_VERTEX,
    fragmentShader: FLOOR_FRAGMENT,
    uniforms: floorUniforms,
    transparent: true,
    depthWrite: false,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = 0;
  floorMesh.renderOrder = 2;
  scene.add(floorMesh);

  // Subtle personal warm bounce light around the visitor for crisp architectural floor/slab depth
  const visitorFillLight = new THREE.PointLight(0xffe9d4, 5.5, 16, 1.6);
  scene.add(visitorFillLight);

  // First-person player state — begins slightly back & higher for a smooth 1.4s arrival dolly glide!
  const playerPos = new THREE.Vector3(-8.4, 1.48, -2.0);
  const playerVel = new THREE.Vector3(0, 0, 0);
  let yaw = -0.66;
  let pitch = 0.015;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let arrivalAge = 0;

  const autoTargetPosVec = new THREE.Vector3();
  let hasAutoTarget = false;
  let autoTargetYaw: number | null = null;
  let scrollOrbitVel = 0;
  let orbitAngle = -0.92;

  let isDragging = false;
  let stridePhase = 0;
  let lastStrideHalf = 0;
  let hoveredSlot = -1;
  let currentFocusedProject = 0;
  let raycastDirty = true;
  let lastRayCamX = NaN;
  let lastRayCamZ = NaN;
  let lastRayYaw = NaN;
  let lastRayPitch = NaN;

  const pointerTarget = new THREE.Vector2(0, 0);
  const pointerSmooth = new THREE.Vector2(0, 0);
  const raycaster = new THREE.Raycaster();
  const rayNdc = new THREE.Vector2();
  const lookDir = new THREE.Vector3();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');

  const cancelAutopilot = () => {
    hasAutoTarget = false;
    autoTargetYaw = null;
  };

  const setAutopilotToSlot = (slotIdx: number) => {
    const wrappedSlot = ((slotIdx % totalSlots) + totalSlots) % totalSlots;
    const slot = slots[wrappedSlot];
    const standR = rotundaRadius - 6.6;
    const standAngle = slot.theta - 0.14;
    const tx = Math.sin(standAngle) * standR;
    const tz = -Math.cos(standAngle) * standR;
    autoTargetPosVec.set(tx, 1.48, tz);
    hasAutoTarget = true;
    autoTargetYaw = Math.atan2(-(slot.worldX - tx), -(slot.worldZ - tz));
    orbitAngle = standAngle;
  };

  const findNearestSlotForProject = (projectIdx: number) => {
    let bestSlot = projectIdx;
    let bestDistSq = Infinity;
    for (let i = 0; i < slots.length; i++) {
      if (slots[i].projectIndex !== projectIdx) continue;
      const dSq = (slots[i].worldX - playerPos.x) ** 2 + (slots[i].worldZ - playerPos.z) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestSlot = i;
      }
    }
    return bestSlot;
  };

  const resize = (w: number, h: number) => {
    camera.aspect = w / Math.max(1, h);
    camera.fov = camera.aspect < 0.85 ? 62 : 52;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  return {
    addLookDelta: (dxRad, dyRad) => {
      cancelAutopilot();
      targetYaw += dxRad;
      targetPitch = THREE.MathUtils.clamp(targetPitch + dyRad, -0.32, 0.36);
    },
    addScrollWalk: (delta) => {
      cancelAutopilot();
      const curR = Math.hypot(playerPos.x, playerPos.z);
      if (curR > 1.5) {
        orbitAngle = Math.atan2(playerPos.x, -playerPos.z);
      }
      scrollOrbitVel = THREE.MathUtils.clamp(scrollOrbitVel + delta * 0.65, -2.4, 2.4);
    },
    setDragging: (active) => {
      isDragging = active;
    },
    walkToProject: (projectIdx) => {
      setAutopilotToSlot(findNearestSlotForProject(projectIdx));
    },
    stepProject: (dir) => {
      const nextProj = (currentFocusedProject + dir + projectCount) % projectCount;
      setAutopilotToSlot(findNearestSlotForProject(nextProj));
    },
    setPointerNdc: (x, y) => {
      if (Math.abs(x - pointerTarget.x) > 0.0005 || Math.abs(y - pointerTarget.y) > 0.0005) {
        pointerTarget.set(x, y);
        raycastDirty = true;
      }
    },
    pickAtNdc: (x, y) => {
      rayNdc.set(x, y);
      raycaster.setFromCamera(rayNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length === 0) return null;
      return { projectIndex: hits[0].object.userData.projectIndex as number };
    },
    resize,
    renderStatic: () => {
      renderer.render(scene, camera);
    },
    tick: (dt, elapsed, walkInput) => {
      arrivalAge += dt;
      const hasManualWalk =
        Math.abs(walkInput.forward) > 0.01 || Math.abs(walkInput.strafe) > 0.01;
      if (hasManualWalk) {
        cancelAutopilot();
        scrollOrbitVel = 0;
      }

      const speed = walkInput.sprint ? 8.8 : 5.4;
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);

      if (hasManualWalk) {
        const len = Math.hypot(walkInput.forward, walkInput.strafe);
        const nf = len > 1 ? walkInput.forward / len : walkInput.forward;
        const ns = len > 1 ? walkInput.strafe / len : walkInput.strafe;
        const desiredVx = (fwdX * nf + rightX * ns) * speed;
        const desiredVz = (fwdZ * nf + rightZ * ns) * speed;
        const accel = 1 - Math.exp(-8.5 * dt);
        playerVel.x += (desiredVx - playerVel.x) * accel;
        playerVel.z += (desiredVz - playerVel.z) * accel;
      } else if (Math.abs(scrollOrbitVel) > 0.008) {
        orbitAngle += scrollOrbitVel * dt * 0.46;
        scrollOrbitVel *= Math.exp(-5.4 * dt);
        const promenadeR = 8.8;
        const tx = Math.sin(orbitAngle) * promenadeR;
        const tz = -Math.cos(orbitAngle) * promenadeR;
        playerVel.x = (tx - playerPos.x) * 4.2;
        playerVel.z = (tz - playerPos.z) * 4.2;
        const lookAheadAngle = orbitAngle + 0.62;
        const lx = Math.sin(lookAheadAngle) * rotundaRadius;
        const lz = -Math.cos(lookAheadAngle) * rotundaRadius;
        const desiredOrbitYaw = Math.atan2(-(lx - playerPos.x), -(lz - playerPos.z));
        targetYaw += wrapAngleDiff(desiredOrbitYaw, targetYaw) * Math.min(1, dt * 4.5);
      } else if (hasAutoTarget && autoTargetYaw !== null) {
        const dx = autoTargetPosVec.x - playerPos.x;
        const dz = autoTargetPosVec.z - playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.12) {
          const pull = Math.min(7.5, dist * 3.2);
          playerVel.x += ((dx / dist) * pull - playerVel.x) * Math.min(1, dt * 7);
          playerVel.z += ((dz / dist) * pull - playerVel.z) * Math.min(1, dt * 7);
        } else {
          playerVel.multiplyScalar(Math.exp(-10 * dt));
          if (Math.abs(wrapAngleDiff(autoTargetYaw, yaw)) < 0.025) {
            cancelAutopilot();
          }
        }
        targetYaw += wrapAngleDiff(autoTargetYaw, targetYaw) * Math.min(1, dt * 5.2);
        targetPitch += (0.04 - targetPitch) * Math.min(1, dt * 4.5);
      } else {
        const decel = Math.exp(-7.5 * dt);
        playerVel.x *= decel;
        playerVel.z *= decel;
      }

      playerPos.x += playerVel.x * dt;
      playerPos.z += playerVel.z * dt;

      const radial = Math.hypot(playerPos.x, playerPos.z);
      if (radial > walkMaxRadius) {
        const scale = walkMaxRadius / radial;
        playerPos.x *= scale;
        playerPos.z *= scale;
      }

      pointerSmooth.lerp(pointerTarget, Math.min(1, dt * 5));
      yaw += wrapAngleDiff(targetYaw, yaw) * (1 - Math.exp(-11 * dt));
      pitch += (targetPitch - pitch) * (1 - Math.exp(-11 * dt));

      const moveSpeed = Math.hypot(playerVel.x, playerVel.z);
      let footstepTriggered = false;
      if (moveSpeed > 0.55) {
        stridePhase += dt * (2.6 + moveSpeed * 0.62);
        const curHalf = Math.floor(stridePhase / Math.PI);
        if (curHalf !== lastStrideHalf) {
          lastStrideHalf = curHalf;
          footstepTriggered = true;
        }
      }

      const headBob =
        moveSpeed > 0.2 ? Math.sin(stridePhase * 2) * Math.min(0.036, moveSpeed * 0.0055) : 0;
      const idleBreath = Math.sin(elapsed * 1.1) * 0.008;

      // Smooth 1.4s cinema arrival dolly stepping forward into the lit rotunda as vault shutters split open
      const arrivalEase = Math.exp(-arrivalAge * 2.6);
      const arrivalBack = arrivalEase * 3.8;
      const arrivalLift = arrivalEase * 0.55;

      camera.position.set(
        playerPos.x + Math.sin(yaw) * arrivalBack,
        1.5 + headBob + idleBreath + arrivalLift,
        playerPos.z + Math.cos(yaw) * arrivalBack
      );
      const parallaxYaw = isDragging || isCoarse ? 0 : -pointerSmooth.x * 0.065;
      const parallaxPitch = isDragging || isCoarse ? 0 : pointerSmooth.y * 0.035;
      euler.set(pitch + parallaxPitch - arrivalEase * 0.08, yaw + parallaxYaw, 0);
      camera.quaternion.setFromEuler(euler);

      visitorFillLight.position.set(camera.position.x, 3.2, camera.position.z);

      if (!isCoarse && !isDragging) {
        const camMoved =
          Math.abs(camera.position.x - lastRayCamX) > 0.004 ||
          Math.abs(camera.position.z - lastRayCamZ) > 0.004 ||
          Math.abs(euler.y - lastRayYaw) > 0.002 ||
          Math.abs(euler.x - lastRayPitch) > 0.002;
        if (raycastDirty || camMoved) {
          raycastDirty = false;
          lastRayCamX = camera.position.x;
          lastRayCamZ = camera.position.z;
          lastRayYaw = euler.y;
          lastRayPitch = euler.x;
          raycaster.setFromCamera(pointerTarget, camera);
          const hits = raycaster.intersectObjects(hitMeshes, false);
          hoveredSlot = hits.length > 0 ? (hits[0].object.userData.slotIndex as number) : -1;
        }
      } else {
        hoveredSlot = -1;
        raycastDirty = true;
      }

      camera.getWorldDirection(lookDir);
      let bestScore = -Infinity;
      let bestSlotIdx = 0;

      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        const toX = s.worldX - camera.position.x;
        const toY = plateCenterY - camera.position.y;
        const toZ = s.worldZ - camera.position.z;
        const dist = Math.hypot(toX, toY, toZ) || 1;
        const align = (toX * lookDir.x + toY * lookDir.y + toZ * lookDir.z) / dist;
        const score = align * 1.8 - dist * 0.045;
        if (score > bestScore) {
          bestScore = score;
          bestSlotIdx = i;
        }

        const focus = THREE.MathUtils.clamp((align - 0.55) / 0.42, 0, 1);
        const targetHover = hoveredSlot === i ? 1 : 0;
        const nextHover =
          s.uniforms.uHover.value + (targetHover - s.uniforms.uHover.value) * Math.min(1, dt * 8);

        s.uniforms.uFocus.value = focus;
        s.uniforms.uHover.value = nextHover;
        s.uniforms.uVelocity.value = moveSpeed * 0.2;
        s.uniforms.uCameraPos.value.copy(camera.position);

        // Cull reflections for exhibits well behind the visitor's view frustum
        const mirrorVisible = align > -0.35 && dist < 39.5;
        s.mirrorMesh.visible = mirrorVisible;
        if (mirrorVisible) {
          s.mirrorUniforms.uFocus.value = focus;
          s.mirrorUniforms.uHover.value = nextHover;
          s.mirrorUniforms.uVelocity.value = moveSpeed * 0.2;
          s.mirrorUniforms.uCameraPos.value.copy(camera.position);
        }
      }

      currentFocusedProject = slots[bestSlotIdx].projectIndex;
      floorUniforms.uCameraPos.value.copy(camera.position);
      arch.update(elapsed);

      renderer.render(scene, camera);

      return {
        focusedIndex: currentFocusedProject,
        hoveredIndex: hoveredSlot >= 0 ? slots[hoveredSlot].projectIndex : -1,
        moveSpeed,
        footstepTriggered,
      };
    },
    dispose: () => {
      disposed = true;
      arch.dispose();
      plates.dispose();
      floorGeo.dispose();
      floorMat.dispose();
    },
  };
}
