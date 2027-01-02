import * as THREE from 'three';

/**
 * Generates a high-contrast architectural studio IBL environment map via PMREM.
 * Replaces generic gray RoomEnvironment with razor-sharp white softbox light strips,
 * an electric cobalt bounce panel, and a molten vermilion rim bar against deep black
 * so chrome, obsidian, and crystal lacquer surfaces read like cinema darkroom renders.
 */
export function createV3StudioEnvironment(
  renderer: THREE.WebGLRenderer
): THREE.WebGLRenderTarget | null {
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#0E111A');

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];

    const addLightBar = (
      w: number,
      h: number,
      colorHex: string,
      intensity: number,
      pos: [number, number, number],
      lookAt: [number, number, number] = [0, 0, 0]
    ) => {
      const geo = new THREE.PlaneGeometry(w, h);
      const col = new THREE.Color(colorHex).multiplyScalar(intensity);
      const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], pos[1], pos[2]);
      mesh.lookAt(lookAt[0], lookAt[1], lookAt[2]);
      envScene.add(mesh);
      geos.push(geo);
      mats.push(mat);
    };

    // Overhead crisp studio softbox key strip
    addLightBar(18, 4.2, '#FFFDF9', 4.8, [0, 9.2, 2.5]);
    // Secondary crisp upper-left architectural blade reflection
    addLightBar(3.2, 15, '#FFFFFF', 4.4, [-9.2, 2.5, 4.5]);
    // Warm alabaster horizon bounce so chrome shines bright silver in light mode
    addLightBar(22, 5.5, '#EAE8E2', 2.4, [0, -8.5, 3.8]);
    // Electric Cobalt architectural bounce panel (right)
    addLightBar(5.2, 13, '#1E52FF', 3.4, [10.0, 0.5, 2.2]);
    // Molten Vermilion razor rim bar (back-left)
    addLightBar(3.2, 11, '#FF4214', 3.6, [-8.5, -1.2, -7.5]);
    // Crisp cool rim slit directly behind camera-right
    addLightBar(2.0, 12, '#C8D8FF', 3.2, [7.2, 3.5, -8.5]);

    const envRT = pmrem.fromScene(envScene, 0.022);
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    pmrem.dispose();
    return envRT;
  } catch {
    return null;
  }
}

export interface V3ClusterAssets {
  keyLight: THREE.DirectionalLight;
  cobaltFill: THREE.PointLight;
  vermilionRim: THREE.PointLight;
  haloGroup: THREE.Group;
  haloMats: THREE.LineBasicMaterial[];
  dustPoints: THREE.Points;
  dustMat: THREE.PointsMaterial;
  matCenterpiece: THREE.MeshPhysicalMaterial;
  matObsidian: THREE.MeshPhysicalMaterial;
  matCobalt: THREE.MeshPhysicalMaterial;
  matVermilion: THREE.MeshPhysicalMaterial;
  matLiquidChrome: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

/**
 * Builds Edition v3's calibrated lighting rig, architectural halo rings, depth dust field,
 * and iridescent clearcoat PBR materials.
 */
export function createV3ClusterAssets(
  group: THREE.Group,
  isCoarse: boolean
): V3ClusterAssets {
  const keyLight = new THREE.DirectionalLight('#fffdf8', 2.8);
  keyLight.position.set(-4.2, 6.8, 5.4);
  group.add(keyLight);

  const cobaltFill = new THREE.PointLight('#1A4BFF', 6.5, 22, 1.4);
  cobaltFill.position.set(5.8, -1.4, 4.2);
  group.add(cobaltFill);

  const vermilionRim = new THREE.PointLight('#FF3D0F', 5.8, 22, 1.4);
  vermilionRim.position.set(-5.4, -2.2, -2.2);
  group.add(vermilionRim);

  const haloGroup = new THREE.Group();
  const haloGeos: THREE.BufferGeometry[] = [];
  const haloMats: THREE.LineBasicMaterial[] = [];
  const ringConfigs = [
    { r: 3.7, rx: 0.46, ry: 0.18, color: 0xf4f2ed },
    { r: 4.35, rx: -0.34, ry: -0.40, color: 0x2255ff },
    { r: 5.05, rx: 0.12, ry: 0.52, color: 0xff4518 },
  ];
  for (const cfg of ringConfigs) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 112; i++) {
      const a = (i / 112) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * cfg.r, Math.sin(a) * cfg.r, 0));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color: cfg.color, transparent: true, opacity: 0, depthWrite: false });
    const line = new THREE.Line(geo, mat);
    line.rotation.set(cfg.rx, cfg.ry, 0);
    haloGroup.add(line);
    haloGeos.push(geo);
    haloMats.push(mat);
  }
  haloGroup.position.set(0, 0, -2.6);
  group.add(haloGroup);

  const dustCount = isCoarse ? 70 : 160;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 16;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 10;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 2.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: new THREE.Color('#DCE4F8'),
    size: isCoarse ? 0.032 : 0.026,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  group.add(dustPoints);

  const matCenterpiece = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#10131C'),
    metalness: 0.96,
    roughness: 0.055,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.9,
    iridescenceIOR: 1.42,
    iridescenceThicknessRange: [140, 420],
    envMapIntensity: 1.9,
  });
  const matObsidian = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#07080D'),
    metalness: 0.92,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.45,
    iridescenceIOR: 1.35,
    envMapIntensity: 1.75,
  });
  const matCobalt = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1542FF'),
    emissive: new THREE.Color('#1035E8'),
    emissiveIntensity: 0.02,
    metalness: 0.22,
    roughness: 0.07,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    iridescence: 0.6,
    iridescenceIOR: 1.38,
    envMapIntensity: 1.65,
  });
  const matVermilion = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FF380C'),
    emissive: new THREE.Color('#E82A04'),
    emissiveIntensity: 0.02,
    metalness: 0.28,
    roughness: 0.09,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.55,
  });
  const matLiquidChrome = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#F2F0EB'),
    metalness: 1.0,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    iridescence: 0.78,
    iridescenceIOR: 1.45,
    envMapIntensity: 1.95,
  });
  const materials = [matCenterpiece, matObsidian, matCobalt, matVermilion, matLiquidChrome];

  return {
    keyLight,
    cobaltFill,
    vermilionRim,
    haloGroup,
    haloMats,
    dustPoints,
    dustMat,
    matCenterpiece,
    matObsidian,
    matCobalt,
    matVermilion,
    matLiquidChrome,
    dispose() {
      materials.forEach((m) => m.dispose());
      haloGeos.forEach((g) => g.dispose());
      haloMats.forEach((m) => m.dispose());
      dustGeo.dispose();
      dustMat.dispose();
    },
  };
}
