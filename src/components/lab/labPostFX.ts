import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const LUSION_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uFluid: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uDarkness: { value: 0 },
    uScrollVel: { value: 0 },
    uFluidStrength: { value: 1 },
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
    uniform sampler2D uFluid;
    uniform float uTime;
    uniform float uDarkness;
    uniform float uScrollVel;
    uniform float uFluidStrength;

    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec4 fluid = texture2D(uFluid, vUv);
      vec2 vel = fluid.xy * uFluidStrength;
      float energy = clamp(fluid.z * uFluidStrength, 0.0, 1.4);

      // Silky fluid refraction warp + directional chromatic aberration along cursor wakes & fast scroll
      vec2 distort = vel * 0.015;
      vec2 uvBase = clamp(vUv + distort, vec2(0.001), vec2(0.999));

      float scrollSplit = min(abs(uScrollVel) * 0.0022, 0.005);
      vec2 caShift = vel * 0.0055 + vec2(0.0, scrollSplit);

      float r = texture2D(tDiffuse, clamp(uvBase + caShift, vec2(0.001), vec2(0.999))).r;
      float g = texture2D(tDiffuse, uvBase).g;
      float b = texture2D(tDiffuse, clamp(uvBase - caShift, vec2(0.001), vec2(0.999))).b;
      vec3 col = vec3(r, g, b);

      // Subtle iridescent fluid wake sheen (cobalt/vermilion optical tint)
      vec3 lightSheen = mix(vec3(0.14, 0.34, 1.0), vec3(1.0, 0.30, 0.11), clamp(vel.x * 2.0 + 0.5, 0.0, 1.0));
      vec3 darkSheen = mix(vec3(0.32, 0.56, 1.0), vec3(1.0, 0.36, 0.16), clamp(vel.y * 2.0 + 0.5, 0.0, 1.0));
      vec3 wakeTint = mix(lightSheen, darkSheen, uDarkness);
      col = mix(col, col + wakeTint * (0.045 + uDarkness * 0.06), smoothstep(0.05, 0.95, energy));

      // Gentle optical vignette (subtler on alabaster light, rich obsidian edge in dark acts)
      vec2 centered = vUv - 0.5;
      float vigDist = dot(centered, centered);
      float vigStrength = mix(0.10, 0.36, uDarkness);
      col *= 1.0 - vigDist * vigStrength;

      // Whisper-subtle cinema film grain (eliminates dark banding without dusting blacks)
      float grain = (hash12(vUv * vec2(1280.0, 720.0) + fract(uTime * 17.3)) - 0.5);
      col += grain * mix(0.007, 0.014, uDarkness);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface LabPostFX {
  composer: EffectComposer;
  setFluidTexture: (tex: THREE.Texture) => void;
  update: (params: {
    time: number;
    darkness: number;
    scrollVel: number;
    fluidStrength: number;
    overscroll: number;
  }) => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

/**
 * Studio-grade Three.js post-processing pipeline:
 * RenderPass -> Selective UnrealBloomPass -> Fluid Refraction & Chromatic Grain Pass -> OutputPass.
 */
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

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomRes = new THREE.Vector2(
    Math.max(1, Math.floor(width * (isCoarse ? 0.35 : 0.5))),
    Math.max(1, Math.floor(height * (isCoarse ? 0.35 : 0.5)))
  );
  const bloomPass = new UnrealBloomPass(bloomRes, 0.24, 0.55, 0.86);
  composer.addPass(bloomPass);

  const fluidPass = new ShaderPass(LUSION_POST_SHADER);
  composer.addPass(fluidPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    setFluidTexture(tex) {
      fluidPass.uniforms.uFluid.value = tex;
    },
    update({ time, darkness, scrollVel, fluidStrength, overscroll }) {
      // Zero bloom bleed on bright Alabaster photography; tight sculptural bloom in Obsidian dark acts
      const darkBloom = THREE.MathUtils.smoothstep(darkness, 0.35, 0.95);
      bloomPass.threshold = THREE.MathUtils.lerp(1.05, 0.86, darkBloom);
      bloomPass.strength = darkBloom * 0.30 + overscroll * 0.38;
      bloomPass.radius = THREE.MathUtils.lerp(0.25, 0.44, darkBloom);

      fluidPass.uniforms.uTime.value = time;
      fluidPass.uniforms.uDarkness.value = darkness;
      fluidPass.uniforms.uScrollVel.value = scrollVel;
      fluidPass.uniforms.uFluidStrength.value = fluidStrength;
    },
    resize(w, h, dpr) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      bloomPass.resolution.set(
        Math.max(1, Math.floor(w * (isCoarse ? 0.35 : 0.5))),
        Math.max(1, Math.floor(h * (isCoarse ? 0.35 : 0.5)))
      );
    },
    dispose() {
      bloomPass.dispose();
      fluidPass.dispose();
      outputPass.dispose();
      composer.dispose();
    },
  };
}
