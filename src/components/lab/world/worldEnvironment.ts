import * as THREE from 'three';
import type { StaticCollider } from './worldTypes';
import { createGantryBannerTexture } from './worldTextures';

export interface StudioEnvironmentRig {
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Generates a procedural studio lightbox PMREM environment map for real metallic
 * PBR reflections across the rover, billboards, and monoliths, plus atmospheric
 * floating night embers, architectural perimeter light pylons, and district gantries.
 */
export function buildProvingGroundEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  isCoarse: boolean,
  colliders: StaticCollider[]
): StudioEnvironmentRig {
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

  // 1. Procedural Studio Softbox Environment Map via PMREMGenerator
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x06070b);

  const boxGeo = new THREE.PlaneGeometry(16, 6);
  const coolStripMat = new THREE.MeshBasicMaterial({ color: 0xdbe6ff, side: THREE.DoubleSide });
  const warmStripMat = new THREE.MeshBasicMaterial({ color: 0xff6230, side: THREE.DoubleSide });
  const topPanelMat = new THREE.MeshBasicMaterial({ color: 0xf4f2ed, side: THREE.DoubleSide });

  const overheadPanel = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), topPanelMat);
  overheadPanel.position.set(0, 14, 0);
  overheadPanel.rotation.x = Math.PI / 2;
  envScene.add(overheadPanel);

  const coolStrip = new THREE.Mesh(boxGeo, coolStripMat);
  coolStrip.position.set(14, 5, 10);
  coolStrip.lookAt(0, 0, 0);
  envScene.add(coolStrip);

  const warmStrip = new THREE.Mesh(boxGeo, warmStripMat);
  warmStrip.position.set(-14, 4, -10);
  warmStrip.lookAt(0, 0, 0);
  envScene.add(warmStrip);

  const envRT = pmrem.fromScene(envScene, 0.04);
  scene.environment = envRT.texture;
  scene.environmentIntensity = 0.85;

  boxGeo.dispose();
  overheadPanel.geometry.dispose();
  coolStripMat.dispose();
  warmStripMat.dispose();
  topPanelMat.dispose();
  pmrem.dispose();

  // 2. Subtle Night Horizon Dome Gradient (eliminates flat black sky void)
  const skyGeo = trackGeo(new THREE.SphereGeometry(135, 24, 14));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color(0x050609) },
        uHorizon: { value: new THREE.Color(0x121520) },
        uGlow: { value: new THREE.Color(0x2a1410) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTop;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y * 2.2, 0.0, 1.0);
          vec3 col = mix(uHorizon, uTop, pow(h, 0.65));
          float warmBelt = exp(-abs(dir.y - 0.04) * 9.0) * smoothstep(-0.4, 0.8, -dir.z);
          col += uGlow * warmBelt * 0.55;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // 3. Monumental Corner Architectural Light Pylons framing the Proving Ground
  const pylonBodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161822,
      metalness: 0.75,
      roughness: 0.28,
    })
  );
  const pylonGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff4d1c,
      emissive: 0xff4d1c,
      emissiveIntensity: 1.7,
      roughness: 0.25,
    })
  );
  const pylonCoolGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdbe6ff,
      emissive: 0xc2d8ff,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })
  );

  const pylonGeo = trackGeo(new THREE.BoxGeometry(1.15, 11.5, 1.15));
  const pylonStripGeo = trackGeo(new THREE.BoxGeometry(0.18, 9.2, 1.22));
  const pylonCapGeo = trackGeo(new THREE.BoxGeometry(1.75, 0.32, 1.75));
  const pylonCoords: Array<[number, number, boolean]> = [
    [-46, -46, true],
    [46, -46, false],
    [-46, 46, false],
    [46, 46, true],
    [-46, 0, true],
    [46, 0, false],
    [0, -46, true],
    [0, 46, false],
  ];

  const beaconMeshes: THREE.Mesh[] = [];
  for (const [px, pz, warm] of pylonCoords) {
    const g = new THREE.Group();
    g.position.set(px, 0, pz);
    const tower = new THREE.Mesh(pylonGeo, pylonBodyMat);
    tower.position.y = 5.75;
    const strip = new THREE.Mesh(pylonStripGeo, warm ? pylonGlowMat : pylonCoolGlowMat);
    strip.position.y = 5.75;
    const cap = new THREE.Mesh(pylonCapGeo, pylonBodyMat);
    cap.position.y = 11.65;
    g.add(tower, strip, cap);
    scene.add(g);
    beaconMeshes.push(strip);
    colliders.push({ x: px, z: pz, halfW: 0.8, halfD: 0.8, cosY: 1, sinY: 0 });
  }

  // 4. Illuminated Architectural District Overhead Gantries (wide enough to drive straight under)
  const legGeo = trackGeo(new THREE.BoxGeometry(0.55, 6.2, 0.55));
  const beamGeo = trackGeo(new THREE.BoxGeometry(12.2, 0.52, 0.62));
  const bannerGeo = trackGeo(new THREE.PlaneGeometry(7.8, 1.3));
  const gantrySpecs = [
    { x: 0, z: -6.5, rotY: 0, code: '01', title: 'Engineered Works', accent: '#FF4D1C' },
    { x: -12.5, z: 14, rotY: Math.PI / 2, code: '02', title: 'Stunt Arena', accent: '#FF4D1C' },
    { x: 0, z: 24.5, rotY: 0, code: '03', title: 'Contact Plaza', accent: '#60A5FA' },
  ];

  for (const spec of gantrySpecs) {
    const g = new THREE.Group();
    g.position.set(spec.x, 0, spec.z);
    g.rotation.y = spec.rotY;

    const legL = new THREE.Mesh(legGeo, pylonBodyMat);
    legL.position.set(-5.8, 3.1, 0);
    const legR = new THREE.Mesh(legGeo, pylonBodyMat);
    legR.position.set(5.8, 3.1, 0);
    const beam = new THREE.Mesh(beamGeo, pylonBodyMat);
    beam.position.set(0, 6.35, 0);

    const bannerTex = trackTex(createGantryBannerTexture(spec.code, spec.title, spec.accent));
    const bannerMat = trackMat(new THREE.MeshBasicMaterial({ map: bannerTex }));
    const bannerFront = new THREE.Mesh(bannerGeo, bannerMat);
    bannerFront.position.set(0, 6.35, 0.34);
    const bannerBack = new THREE.Mesh(bannerGeo, bannerMat);
    bannerBack.position.set(0, 6.35, -0.34);
    bannerBack.rotation.y = Math.PI;

    g.add(legL, legR, beam, bannerFront, bannerBack);
    scene.add(g);

    // Accurate OBB colliders for the two gantry pillars (center roadway stays completely open)
    const cosY = Math.cos(spec.rotY);
    const sinY = Math.sin(spec.rotY);
    for (const side of [-5.8, 5.8]) {
      colliders.push({
        x: spec.x + side * cosY,
        z: spec.z - side * sinY,
        halfW: 0.48,
        halfD: 0.48,
        cosY,
        sinY,
      });
    }
  }

  // 5. Atmospheric Drifting Night Embers / Studio Dust
  const dustCount = isCoarse ? 80 : 180;
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 96;
    dustPos[i * 3 + 1] = 0.8 + Math.random() * 14;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 96;
  }
  const dustGeo = trackGeo(new THREE.BufferGeometry());
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = trackMat(
    new THREE.PointsMaterial({
      color: 0xff8c66,
      size: 0.22,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const dustPoints = new THREE.Points(dustGeo, dustMat);
  scene.add(dustPoints);

  return {
    update: (elapsed) => {
      dustPoints.rotation.y = elapsed * 0.012;
      dustPoints.position.y = Math.sin(elapsed * 0.45) * 0.35;
      pylonGlowMat.emissiveIntensity = 1.45 + Math.sin(elapsed * 1.9) * 0.3;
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
