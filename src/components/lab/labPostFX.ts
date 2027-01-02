import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const LAB_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uScrollVel: { value: 0 },
    uRippleAmp: { value: 0 },
    uOverscroll: { value: 0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uScrollVel;
    uniform float uRippleAmp;
    uniform float uOverscroll;

    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);

      // Clean optics at rest — subtle dispersion ONLY during active scroll velocity, click pulse, or overscroll
      float velSplit = min(abs(uScrollVel) * 0.0014, 0.0032);
      float burstSplit = uRippleAmp * 0.0022 + uOverscroll * 0.0034;
      vec2 ca = centered * burstSplit + vec2(0.0, velSplit);

      vec3 col;
      if (dot(ca, ca) > 0.00000001) {
        col.r = texture2D(tDiffuse, clamp(vUv + ca, vec2(0.001), vec2(0.999))).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, clamp(vUv - ca, vec2(0.001), vec2(0.999))).b;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      // Subtle cinema vignette keeping edges pure obsidian
      col *= 1.0 - r2 * 0.28;

      // Ultra-fine dynamic darkroom grain
      float grain = hash12(vUv * vec2(1280.0, 720.0) + fract(uTime * 19.1)) - 0.5;
      col += grain * 0.0105;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface LabPostFX {
  composer: EffectComposer;
  update: (params: {
    time: number;
    scrollVel: number;
    rippleAmp: number;
    overscroll: number;
    hoverActive: number;
  }) => void;
  resize: (w: number, h: number, dpr: number) => void;
  dispose: () => void;
}

export function createLabPostFX(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isCoarse: boolean
): LabPostFX {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  composer.addPass(new RenderPass(scene, camera));

  const scale = isCoarse ? 0.38 : 0.5;
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, Math.floor(width * scale)), Math.max(1, Math.floor(height * scale))),
    0.34,
    0.32,
    1.04
  );
  composer.addPass(bloomPass);

  const cinemaPass = new ShaderPass(LAB_POST_SHADER);
  composer.addPass(cinemaPass);
  composer.addPass(new OutputPass());

  return {
    composer,
    update({ time, scrollVel, rippleAmp, overscroll, hoverActive }) {
      bloomPass.strength = THREE.MathUtils.lerp(0.36 + overscroll * 0.24 + rippleAmp * 0.20, 0.14, hoverActive);
      cinemaPass.uniforms.uTime.value = time;
      cinemaPass.uniforms.uScrollVel.value = scrollVel;
      cinemaPass.uniforms.uRippleAmp.value = rippleAmp;
      cinemaPass.uniforms.uOverscroll.value = overscroll;
    },
    resize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(w * scale)),
        Math.max(1, Math.floor(h * scale))
      );
    },
    dispose() {
      bloomPass.dispose();
      cinemaPass.dispose();
      composer.dispose();
    },
  };
}
