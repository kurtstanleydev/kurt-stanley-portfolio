import * as THREE from 'three';
import { supportsHalfFloatRenderTarget } from '../webglLifecycle';

const FLUID_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FLUID_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uPrev;
  uniform vec2 uPointer;
  uniform vec2 uDelta;
  uniform vec2 uTexel;
  uniform float uAspect;
  uniform float uDissipation;
  uniform float uPulse;
  uniform vec2 uPulsePos;

  varying vec2 vUv;

  void main() {
    vec4 prev = texture2D(uPrev, vUv);

    // Self-advect with subtle vorticity curl for silky Lusion-style fluid swirls
    vec4 n0 = texture2D(uPrev, vUv + vec2(0.0, uTexel.y));
    vec4 s0 = texture2D(uPrev, vUv - vec2(0.0, uTexel.y));
    vec4 e0 = texture2D(uPrev, vUv + vec2(uTexel.x, 0.0));
    vec4 w0 = texture2D(uPrev, vUv - vec2(uTexel.x, 0.0));
    float curl = (n0.x - s0.x) - (e0.y - w0.y);
    vec2 curlForce = vec2(n0.z - s0.z, -(e0.z - w0.z)) * curl * 0.42;

    vec2 advectUv = clamp(vUv - (prev.xy + curlForce) * uTexel * 3.4, vec2(0.002), vec2(0.998));
    vec4 advected = texture2D(uPrev, advectUv);

    // 4-tap silky diffusion
    vec4 n = texture2D(uPrev, advectUv + vec2(0.0, uTexel.y));
    vec4 s = texture2D(uPrev, advectUv - vec2(0.0, uTexel.y));
    vec4 e = texture2D(uPrev, advectUv + vec2(uTexel.x, 0.0));
    vec4 w = texture2D(uPrev, advectUv - vec2(uTexel.x, 0.0));
    vec4 fluid = mix(advected, (n + s + e + w) * 0.25, 0.14);

    fluid.xy *= uDissipation;
    fluid.z *= (uDissipation - 0.0045);

    vec2 diff = vUv - uPointer;
    diff.x *= uAspect;
    float speed = length(uDelta);
    float radius = 0.0028 + min(speed * 0.075, 0.0072);
    float splat = exp(-dot(diff, diff) / radius);

    fluid.xy += uDelta * splat * 24.0;
    fluid.z = min(1.8, fluid.z + speed * splat * 22.0);

    if (uPulse > 0.001) {
      vec2 pd = vUv - uPulsePos;
      pd.x *= uAspect;
      float pDist = length(pd);
      float ring = exp(-pow(pDist - 0.065, 2.0) / 0.0042) * uPulse;
      vec2 dir = pDist > 0.0001 ? pd / pDist : vec2(0.0, 1.0);
      fluid.xy += dir * ring * 0.65;
      fluid.z = min(1.6, fluid.z + ring * 1.05);
    }

    fluid.xy = clamp(fluid.xy, vec2(-1.6), vec2(1.6));
    gl_FragColor = vec4(fluid.xy, fluid.z, 1.0);
  }
`;

export interface V3FluidSim {
  readonly texture: THREE.Texture;
  readonly supported: boolean;
  update: (
    renderer: THREE.WebGLRenderer,
    pointerUvX: number,
    pointerUvY: number,
    deltaX: number,
    deltaY: number,
    aspect: number
  ) => void;
  pulse: (uvX: number, uvY: number) => void;
  dispose: () => void;
}

export function createV3FluidSim(
  renderer: THREE.WebGLRenderer,
  isCoarse: boolean
): V3FluidSim {
  if (!supportsHalfFloatRenderTarget(renderer)) {
    const emptyTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    emptyTex.needsUpdate = true;
    return {
      get texture() {
        return emptyTex;
      },
      supported: false,
      update() {},
      pulse() {},
      dispose() {
        emptyTex.dispose();
      },
    };
  }

  const size = isCoarse ? 96 : 160;
  const rtOpts: THREE.RenderTargetOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: false,
    stencilBuffer: false,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
  };

  let rtA = new THREE.WebGLRenderTarget(size, size, rtOpts);
  let rtB = new THREE.WebGLRenderTarget(size, size, rtOpts);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uPrev: { value: rtA.texture as THREE.Texture },
    uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    uDelta: { value: new THREE.Vector2(0, 0) },
    uTexel: { value: new THREE.Vector2(1 / size, 1 / size) },
    uAspect: { value: 16 / 9 },
    uDissipation: { value: 0.958 },
    uPulse: { value: 0 },
    uPulsePos: { value: new THREE.Vector2(0.5, 0.5) },
  };

  const geo = new THREE.PlaneGeometry(2, 2);
  const mat = new THREE.ShaderMaterial({
    vertexShader: FLUID_VERT,
    fragmentShader: FLUID_FRAG,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(geo, mat));

  // Sleep ping-pong offscreen passes once wakes fully dissipate (~2.3s at 60fps: 0.946^140 < 0.0005)
  let activeFrames = 0;

  return {
    get texture() {
      return rtA.texture;
    },
    supported: true,
    update(renderer, pointerUvX, pointerUvY, deltaX, deltaY, aspect) {
      const hasInput = Math.abs(deltaX) > 0.00035 || Math.abs(deltaY) > 0.00035 || uniforms.uPulse.value > 0.005;
      if (hasInput) {
        activeFrames = 140;
      } else if (activeFrames <= 0) {
        return;
      } else {
        activeFrames -= 1;
      }

      uniforms.uPrev.value = rtA.texture;
      uniforms.uPointer.value.set(pointerUvX, pointerUvY);
      uniforms.uDelta.value.set(deltaX, deltaY);
      uniforms.uAspect.value = aspect;

      const prevTarget = renderer.getRenderTarget();
      renderer.setRenderTarget(rtB);
      renderer.render(scene, camera);
      renderer.setRenderTarget(prevTarget);

      uniforms.uPulse.value *= 0.62;
      if (uniforms.uPulse.value < 0.005) uniforms.uPulse.value = 0;

      const tmp = rtA;
      rtA = rtB;
      rtB = tmp;
    },
    pulse(uvX, uvY) {
      uniforms.uPulsePos.value.set(uvX, uvY);
      uniforms.uPulse.value = 1.0;
      activeFrames = 140;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      rtA.dispose();
      rtB.dispose();
    },
  };
}
