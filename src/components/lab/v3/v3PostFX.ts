import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const V3_POST_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uFluid: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uDarkness: { value: 0 },
    uCobalt: { value: 0 },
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
    uniform float uCobalt;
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
      float energy = clamp(fluid.z * uFluidStrength, 0.0, 1.6);

      // Compute fluid surface gradient for real liquid-glass refraction & specular highlight
      float eps = 0.0045;
      float eR = texture2D(uFluid, vUv + vec2(eps, 0.0)).z;
      float eL = texture2D(uFluid, vUv - vec2(eps, 0.0)).z;
      float eU = texture2D(uFluid, vUv + vec2(0.0, eps)).z;
      float eD = texture2D(uFluid, vUv - vec2(0.0, eps)).z;
      vec2 grad = vec2(eR - eL, eU - eD) * uFluidStrength;

      vec2 distort = vel * 0.024 + grad * 0.018;
      vec2 uvBase = clamp(vUv + distort, vec2(0.001), vec2(0.999));

      // Subtle anamorphic edge chromatic dispersion + velocity RGB split
      vec2 centered = vUv - 0.5;
      float vigDist = dot(centered, centered);
      float scrollSplit = min(abs(uScrollVel) * 0.0018, 0.0042);
      vec2 edgeCa = centered * vigDist * 0.0022 * max(uDarkness, uCobalt * 0.6);
      vec2 caShift = vel * 0.0085 + grad * 0.0045 + vec2(0.0, scrollSplit) + edgeCa;

      vec3 col;
      if (dot(caShift, caShift) > 0.00000002) {
        float r = texture2D(tDiffuse, clamp(uvBase + caShift, vec2(0.001), vec2(0.999))).r;
        float g = texture2D(tDiffuse, uvBase).g;
        float b = texture2D(tDiffuse, clamp(uvBase - caShift, vec2(0.001), vec2(0.999))).b;
        col = vec3(r, g, b);
      } else {
        col = texture2D(tDiffuse, uvBase).rgb;
      }

      // Liquid-glass iridescent specular crest along active curl wakes
      if (energy > 0.04) {
        vec3 nFluid = normalize(vec3(-grad.x * 4.5, -grad.y * 4.5, 1.0));
        vec3 lightDir = normalize(vec3(-0.45, 0.65, 0.85));
        float specCrest = pow(max(dot(nFluid, lightDir), 0.0), 24.0) * smoothstep(0.08, 0.85, energy);
        vec3 lightSheen = mix(vec3(0.09, 0.28, 1.0), vec3(1.0, 0.26, 0.08), clamp(vel.x * 2.2 + 0.5, 0.0, 1.0));
        vec3 darkSheen = mix(vec3(0.20, 0.48, 1.0), vec3(1.0, 0.34, 0.14), clamp(vel.y * 2.2 + 0.5, 0.0, 1.0));
        vec3 wakeTint = mix(lightSheen, darkSheen, max(uDarkness, uCobalt));
        col += wakeTint * (0.06 + uDarkness * 0.08) * smoothstep(0.04, 0.9, energy);
        col += vec3(0.96, 0.97, 1.0) * specCrest * (0.08 + uDarkness * 0.12);
      }

      // Clean architectural edge vignette preserving jet-black #050508 depth
      float vigStrength = mix(0.07, 0.34, max(uDarkness, uCobalt * 0.72));
      col *= 1.0 - vigDist * vigStrength;

      // Ultra-fine cinema film grain
      float grain = (hash12(vUv * vec2(1280.0, 720.0) + fract(uTime * 17.3)) - 0.5);
      col += grain * mix(0.0045, 0.010, max(uDarkness, uCobalt));

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface V3PostFX {
  composer: EffectComposer;
  setFluidTexture: (tex: THREE.Texture) => void;
  update: (params: {
    time: number;
    darkness: number;
    cobalt: number;
    scrollVel: number;
    fluidStrength: number;
  }) => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  dispose: () => void;
}

export function createV3PostFX(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  isCoarse: boolean
): V3PostFX {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  composer.addPass(new RenderPass(scene, camera));

  const bloomRes = new THREE.Vector2(
    Math.max(1, Math.floor(width * (isCoarse ? 0.35 : 0.5))),
    Math.max(1, Math.floor(height * (isCoarse ? 0.35 : 0.5)))
  );
  const bloomPass = new UnrealBloomPass(bloomRes, 0, 0.36, 0.92);
  composer.addPass(bloomPass);

  const fluidPass = new ShaderPass(V3_POST_SHADER);
  composer.addPass(fluidPass);
  composer.addPass(new OutputPass());

  return {
    composer,
    setFluidTexture(tex) {
      fluidPass.uniforms.uFluid.value = tex;
    },
    update({ time, darkness, cobalt, scrollVel, fluidStrength }) {
      const glowAct = THREE.MathUtils.smoothstep(Math.max(darkness, cobalt * 0.72), 0.35, 0.96);
      const bloomActive = glowAct > 0.002;
      bloomPass.enabled = bloomActive;
      if (bloomActive) {
        // High threshold selective specular bloom (gleams chrome & rims without washing out colors)
        bloomPass.threshold = THREE.MathUtils.lerp(1.12, 0.94, glowAct);
        bloomPass.strength = glowAct * 0.20;
        bloomPass.radius = THREE.MathUtils.lerp(0.18, 0.30, glowAct);
      }

      fluidPass.uniforms.uTime.value = time;
      fluidPass.uniforms.uDarkness.value = darkness;
      fluidPass.uniforms.uCobalt.value = cobalt;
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
      composer.dispose();
    },
  };
}
