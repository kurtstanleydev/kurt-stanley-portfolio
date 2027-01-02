import * as THREE from 'three';
import { CORE_FRAGMENT, CORE_VERTEX } from './labShaders';

const BLOCK_COUNT = 27;

interface BlockMeta {
  /** Grid coordinates in {-1, 0, 1} */
  ix: number;
  iy: number;
  iz: number;
  isCenter: boolean;
  ringIndex: number;
  ringAngle: number;
  ringRadius: number;
  ringTiltX: number;
  ringTiltZ: number;
  phase: number;
}

export interface LabMatrixSculpture {
  group: THREE.Group;
  instancedMesh: THREE.InstancedMesh;
  coreMesh: THREE.Mesh;
  coreMaterial: THREE.ShaderMaterial;
  cageMaterial: THREE.LineBasicMaterial;
  geometries: THREE.BufferGeometry[];
  update: (params: {
    dt: number;
    elapsed: number;
    progress: number;
    scrollVel: number;
    hoverActive: number;
    rippleAge: number;
    rippleAmp: number;
    rippleOrigin: THREE.Vector3;
    moodColor: THREE.Color;
    practiceMode?: 0 | 1 | 2;
    practiceFocus?: number;
  }) => void;
}

/**
 * Builds a true 1:1:1 machined cube with smooth analytic beveled edges and corners.
 * Flat faces stay razor-crisp obsidian while edges sweep smoothly through 90° to catch
 * sharp studio titanium specular highlights without ExtrudeGeometry faceting.
 */
function createBeveledCubeGeometry(totalSize: number, bevelRadius: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(totalSize, totalSize, totalSize, 5, 5, 5);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const halfInner = Math.max(0.001, totalSize * 0.5 - bevelRadius);
  const v = new THREE.Vector3();
  const c = new THREE.Vector3();
  const d = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    c.set(
      THREE.MathUtils.clamp(v.x, -halfInner, halfInner),
      THREE.MathUtils.clamp(v.y, -halfInner, halfInner),
      THREE.MathUtils.clamp(v.z, -halfInner, halfInner)
    );
    d.subVectors(v, c);
    const len = d.length();
    if (len > 1e-5) {
      d.divideScalar(len);
      pos.setXYZ(
        i,
        c.x + d.x * bevelRadius,
        c.y + d.y * bevelRadius,
        c.z + d.z * bevelRadius
      );
      norm.setXYZ(i, d.x, d.y, d.z);
    }
  }

  pos.needsUpdate = true;
  norm.needsUpdate = true;
  return geo;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function buildBlockMetadata(): BlockMeta[] {
  const blocks: BlockMeta[] = [];
  let outerIdx = 0;

  for (let ix = -1; ix <= 1; ix++) {
    for (let iy = -1; iy <= 1; iy++) {
      for (let iz = -1; iz <= 1; iz++) {
        const isCenter = ix === 0 && iy === 0 && iz === 0;
        // Distribute the 26 outer blocks evenly across 3 tilted precision orbital rings
        const ringIndex = isCenter ? -1 : outerIdx % 3;
        const slotInRing = isCenter ? 0 : Math.floor(outerIdx / 3);
        const countInRing = ringIndex === 0 ? 9 : ringIndex === 1 ? 9 : 8;
        const ringAngle = (slotInRing / countInRing) * Math.PI * 2 + ringIndex * 0.45;
        const ringRadius = ringIndex === 0 ? 1.56 : ringIndex === 1 ? 1.88 : 2.16;
        const ringTiltX = ringIndex === 0 ? 0.46 : ringIndex === 1 ? -0.62 : 0.14;
        const ringTiltZ = ringIndex === 0 ? 0.22 : ringIndex === 1 ? -0.34 : 0.78;

        if (!isCenter) outerIdx += 1;

        blocks.push({
          ix,
          iy,
          iz,
          isCenter,
          ringIndex,
          ringAngle,
          ringRadius,
          ringTiltX,
          ringTiltZ,
          phase: (ix * 1.7 + iy * 2.3 + iz * 3.1) * 0.65,
        });
      }
    }
  }
  return blocks;
}

/**
 * 4-Chapter Morphing Kinetic Obsidian Matrix (27 chamfered blocks + molten inner core):
 *  - Hero     (0.00): Solid 3x3x3 machined obsidian monolith with micro slice breathing
 *  - Work     (0.32): Exploded modular architecture — counter-rotated tiers exposing core
 *  - Practice (0.66): Interconnected 3-ring orbital node constellation
 *  - Contact  (1.00): Reassembled monumental cube radiating warm molten vermilion seams
 */
export function createMatrixSculpture(
  blockMaterial: THREE.Material
): LabMatrixSculpture {
  const group = new THREE.Group();
  const blockGeo = createBeveledCubeGeometry(0.58, 0.055);
  const instancedMesh = new THREE.InstancedMesh(blockGeo, blockMaterial, BLOCK_COUNT);
  instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instancedMesh.frustumCulled = false;
  group.add(instancedMesh);

  // Tight, restrained incandescent heart nestled inside monolith crevices (no noisy wire cage)
  const coreGeo = new THREE.IcosahedronGeometry(0.24, 3);
  const coreUniforms = {
    uTime: { value: 0 },
    uExposure: { value: 0.22 },
    uCoreColor: { value: new THREE.Color('#FF4D1C') },
  };
  const coreMaterial = new THREE.ShaderMaterial({
    vertexShader: CORE_VERTEX,
    fragmentShader: CORE_FRAGMENT,
    uniforms: coreUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMaterial);
  group.add(coreMesh);

  const cageIco = new THREE.IcosahedronGeometry(0.36, 0);
  const cageGeo = new THREE.EdgesGeometry(cageIco);
  cageIco.dispose();
  const cageMaterial = new THREE.LineBasicMaterial({
    color: 0xff6633,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cageMesh = new THREE.LineSegments(cageGeo, cageMaterial);
  cageMesh.visible = false;
  group.add(cageMesh);

  const meta = buildBlockMetadata();

  // Pre-allocated scratch objects (zero per-frame allocations)
  const dummy = new THREE.Object3D();
  const pHero = new THREE.Vector3();
  const pWork = new THREE.Vector3();
  const pPractice = new THREE.Vector3();
  const pContact = new THREE.Vector3();
  const pFinal = new THREE.Vector3();
  const qHero = new THREE.Quaternion();
  const qWork = new THREE.Quaternion();
  const qPractice = new THREE.Quaternion();
  const qContact = new THREE.Quaternion();
  const qFinal = new THREE.Quaternion();
  const eScratch = new THREE.Euler();
  const dirScratch = new THREE.Vector3();
  const pStrata = new THREE.Vector3();
  const pHelix = new THREE.Vector3();
  const pOrbit = new THREE.Vector3();
  const moltenColor = new THREE.Color('#FF4D1C');
  const coreColorScratch = new THREE.Color();

  // Smoothly blended Practice sub-formation weights (0=Strata, 1=Helix, 2=Orbital Lattice)
  let smoothStrata = 1;
  let smoothHelix = 0;
  let smoothOrbit = 0;
  let smoothFocus = 0;

  const update: LabMatrixSculpture['update'] = ({
    dt,
    elapsed,
    progress,
    scrollVel,
    hoverActive,
    rippleAge,
    rippleAmp,
    rippleOrigin,
    moodColor,
    practiceMode = 0,
    practiceFocus = 0,
  }) => {
    const modeLerp = Math.min(1, dt * 5.2);
    smoothStrata += ((practiceMode === 0 ? 1 : 0) - smoothStrata) * modeLerp;
    smoothHelix += ((practiceMode === 1 ? 1 : 0) - smoothHelix) * modeLerp;
    smoothOrbit += ((practiceMode === 2 ? 1 : 0) - smoothOrbit) * modeLerp;
    smoothFocus += (practiceFocus - smoothFocus) * Math.min(1, dt * 6.0);
    // Smooth 4-stage chapter weights summing to 1.0 across scroll progress 0..1
    const tToWork = smoothstep(0.08, 0.28, progress);
    const tToPractice = smoothstep(0.44, 0.64, progress);
    const tToContact = smoothstep(0.76, 0.94, progress);

    const wHero = 1 - tToWork;
    const wWork = tToWork * (1 - tToPractice);
    const wPractice = tToPractice * (1 - tToContact);
    const wContact = tToContact;

    const velTwist = THREE.MathUtils.clamp(scrollVel, -1.6, 1.6);
    // Gentle precision slice breathing when locked in Hero or Contact monolith
    const heroSliceAngle = Math.sin(elapsed * 0.42) * 0.065;
    const contactBreathe = 0.024 * Math.sin(elapsed * 0.9);
    const hoverExpand = hoverActive * 0.14;

    const hasRipple = rippleAmp > 0.001 && rippleAge >= 0 && rippleAge < 2.6;
    const rippleFront = rippleAge * 2.6;
    const rippleDecay = hasRipple ? Math.exp(-rippleAge * 1.45) * rippleAmp : 0;

    const useHero = wHero > 0.0001;
    const useWork = wWork > 0.0001;
    const usePractice = wPractice > 0.0001;
    const useContact = wContact > 0.0001;

    for (let i = 0; i < BLOCK_COUNT; i++) {
      const b = meta[i];
      let px = 0;
      let py = 0;
      let pz = 0;

      // 1. HERO: Tight 3x3x3 machined obsidian monolith (middle Y slice subtly counter-breathes)
      if (useHero) {
        const heroStep = 0.715;
        const hx0 = b.ix * heroStep;
        const hy0 = b.iy * heroStep;
        const hz0 = b.iz * heroStep;
        const sliceRot = b.iy === 0 ? heroSliceAngle : -heroSliceAngle * 0.35;
        const cH = Math.cos(sliceRot);
        const sH = Math.sin(sliceRot);
        pHero.set(hx0 * cH - hz0 * sH, hy0, hx0 * sH + hz0 * cH);
        eScratch.set(0, sliceRot, 0);
        qHero.setFromEuler(eScratch);
        px += pHero.x * wHero;
        py += pHero.y * wHero;
        pz += pHero.z * wHero;
      }

      // 2. WORK: Exploded modular blueprint — tiered layers rotated into architectural blueprint
      if (useWork) {
        const workSpreadXZ = 1.04 + hoverExpand;
        const workSpreadY = 1.12 + hoverExpand * 0.55;
        const layerAngle = b.iy * 0.58 + Math.sin(elapsed * 0.35 + b.iy) * 0.08 + velTwist * 0.18;
        const cW = Math.cos(layerAngle);
        const sW = Math.sin(layerAngle);
        const wx0 = b.ix * workSpreadXZ;
        const wz0 = b.iz * workSpreadXZ;
        const floatY = Math.sin(elapsed * 0.85 + b.phase) * 0.055;
        pWork.set(wx0 * cW - wz0 * sW, b.iy * workSpreadY + floatY, wx0 * sW + wz0 * cW);
        eScratch.set(
          b.iz * 0.14 * Math.sin(elapsed * 0.4 + b.phase),
          layerAngle + (b.isCenter ? elapsed * 0.35 : 0),
          b.ix * 0.12
        );
        qWork.setFromEuler(eScratch);
        px += pWork.x * wWork;
        py += pWork.y * wWork;
        pz += pWork.z * wWork;
      }

      // 3. PRACTICE: Three strictly centered, axially balanced machined obsidian silhouettes
      if (usePractice) {
        // 3a. Capabilities — Centered Mechanical Precision Tiers (active tier rotates 45° cleanly around center)
        const tierIdx = 1 - b.iy; // top=0 (01), mid=1 (02), bottom=2 (03)
        const tierFocus = Math.max(0, 1 - Math.abs(smoothFocus - tierIdx));
        const slabStep = 0.67 + tierFocus * 0.04;
        const strataRot = tierFocus * (Math.PI * 0.25) + Math.sin(elapsed * 0.35 + tierIdx) * 0.03;
        const cS = Math.cos(strataRot);
        const sS = Math.sin(strataRot);
        const sx0 = b.ix * slabStep;
        const sz0 = b.iz * slabStep;
        pStrata.set(
          sx0 * cS - sz0 * sS,
          b.iy * 0.78,
          sx0 * sS + sz0 * cS
        );

        // 3b. Trajectory — Symmetrical Stepped Architectural Twist (rotates cleanly on center axis)
        const spineTwist = b.iy * 0.36 + smoothFocus * 0.64 + elapsed * 0.10;
        const cH = Math.cos(spineTwist);
        const sH = Math.sin(spineTwist);
        const spineStep = 0.66;
        const hx0 = b.ix * spineStep;
        const hz0 = b.iz * spineStep;
        pHelix.set(
          hx0 * cH - hz0 * sH,
          b.iy * 0.80,
          hx0 * sH + hz0 * cH
        );

        // 3c. Stack — Compact Faceted Obsidian Jewel Core (anchors the outer 3D orbiting stack sphere)
        const crystalStep = 0.63;
        const distManhattan = Math.abs(b.ix) + Math.abs(b.iy) + Math.abs(b.iz);
        const diamondPull = distManhattan === 3 ? 0.78 : distManhattan === 2 ? 0.90 : 1.0;
        const breathe = 1.0 + Math.sin(elapsed * 1.1 + b.phase) * 0.02;
        pOrbit.set(
          b.ix * crystalStep * diamondPull * breathe,
          b.iy * crystalStep * diamondPull * breathe,
          b.iz * crystalStep * diamondPull * breathe
        );

        const totalMode = Math.max(0.0001, smoothStrata + smoothHelix + smoothOrbit);
        pPractice.set(
          (pStrata.x * smoothStrata + pHelix.x * smoothHelix + pOrbit.x * smoothOrbit) / totalMode,
          (pStrata.y * smoothStrata + pHelix.y * smoothHelix + pOrbit.y * smoothOrbit) / totalMode,
          (pStrata.z * smoothStrata + pHelix.z * smoothHelix + pOrbit.z * smoothOrbit) / totalMode
        );
        eScratch.set(
          0,
          (strataRot * smoothStrata + spineTwist * smoothHelix) / totalMode,
          0
        );
        qPractice.setFromEuler(eScratch);

        px += pPractice.x * wPractice;
        py += pPractice.y * wPractice;
        pz += pPractice.z * wPractice;
      }

      // 4. CONTACT: Reassembled heroic 3x3x3 monolith with crisp glowing seams on all 3 axes
      if (useContact) {
        const contactStep = 0.735 + contactBreathe;
        pContact.set(b.ix * contactStep, b.iy * contactStep, b.iz * contactStep);
        qContact.identity();
        px += pContact.x * wContact;
        py += pContact.y * wContact;
        pz += pContact.z * wContact;
      }

      pFinal.set(px, py, pz);

      // Subtle scroll-velocity axial shear so fast scrolling feels tactile
      if (Math.abs(velTwist) > 0.002) {
        const twist = pFinal.y * velTwist * 0.24;
        const ct = Math.cos(twist);
        const st = Math.sin(twist);
        const rx = pFinal.x * ct - pFinal.z * st;
        const rz = pFinal.x * st + pFinal.z * ct;
        pFinal.x = rx;
        pFinal.z = rz;
      }

      // Smooth quaternion chain (exact equivalence, skipping zero-weight stages)
      if (useHero) {
        qFinal.copy(qHero);
        if (useWork) qFinal.slerp(qWork, tToWork);
        if (usePractice) qFinal.slerp(qPractice, tToPractice);
        if (useContact) qFinal.slerp(qContact, tToContact);
      } else if (useWork) {
        qFinal.copy(qWork);
        if (usePractice) qFinal.slerp(qPractice, tToPractice);
        if (useContact) qFinal.slerp(qContact, tToContact);
      } else if (usePractice) {
        qFinal.copy(qPractice);
        if (useContact) qFinal.slerp(qContact, tToContact);
      } else {
        qFinal.copy(qContact);
      }

      // Scale morph: full sculptural blocks across all stages (tight & monumental in Practice)
      const practiceBlockScale =
        0.96 * smoothStrata + 0.92 * smoothHelix + 0.84 * smoothOrbit;
      let blockScale =
        1.0 * wHero +
        (b.isCenter ? 0.78 : 0.86) * wWork +
        practiceBlockScale * wPractice +
        1.02 * wContact;

      // Tactile 3D shockwave impulse when clicking/tapping anywhere on the stage
      if (hasRipple) {
        dirScratch.copy(pFinal);
        const distFromCenter = dirScratch.length();
        if (distFromCenter > 0.001) {
          dirScratch.divideScalar(distFromCenter);
        } else {
          dirScratch.set(0, 1, 0);
        }
        const waveDist = dirScratch.distanceTo(rippleOrigin);
        const delta = waveDist - rippleFront;
        const env = Math.exp(-Math.abs(delta) * 3.8) * rippleDecay;
        const push = Math.sin(delta * 10.0) * env * 0.24 + env * 0.16;
        pFinal.addScaledVector(dirScratch, push);
        blockScale *= 1 + env * 0.09;
      }

      dummy.position.copy(pFinal);
      dummy.quaternion.copy(qFinal);
      dummy.scale.setScalar(blockScale);
      dummy.updateMatrix();
      instancedMesh.setMatrixAt(i, dummy.matrix);
    }

    instancedMesh.instanceMatrix.needsUpdate = true;

    // Restrained incandescent inner seam heart (never dominates over obsidian blocks)
    const coreExposure = Math.max(wHero * 0.22, wWork * 0.65, wPractice * 0.34, wContact * 0.62);
    const coreScale = 0.68 + coreExposure * 0.28 + Math.sin(elapsed * 2.0) * 0.03;
    coreMesh.scale.setScalar(coreScale);
    coreMesh.rotation.y = -elapsed * 0.45;
    coreMesh.rotation.x = elapsed * 0.28;
    coreColorScratch.copy(moodColor).lerp(moltenColor, wPractice > 0.3 ? 0.25 : 0.55 + wContact * 0.45);
    coreUniforms.uTime.value = elapsed;
    coreUniforms.uExposure.value = coreExposure * (1 - hoverActive * 0.55);
    coreUniforms.uCoreColor.value.copy(coreColorScratch);
    cageMaterial.opacity = 0;
  };

  return {
    group,
    instancedMesh,
    coreMesh,
    coreMaterial,
    cageMaterial,
    geometries: [blockGeo, coreGeo, cageGeo],
    update,
  };
}
