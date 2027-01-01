import * as THREE from 'three';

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

    // Self-advect slightly along stored velocity for organic silky fluid trails
    vec2 advectUv = clamp(vUv - prev.xy * uTexel * 2.6, vec2(0.002), vec2(0.998));
    vec4 advected = texture2D(uPrev, advectUv);

    // Soft 4-tap diffusion keeps wakes velvety without harsh pixelation
    vec4 n = texture2D(uPrev, advectUv + vec2(0.0, uTexel.y));
    vec4 s = texture2D(uPrev, advectUv - vec2(0.0, uTexel.y));
    vec4 e = texture2D(uPrev, advectUv + vec2(uTexel.x, 0.0));
    vec4 w = texture2D(uPrev, advectUv - vec2(uTexel.x, 0.0));
    vec4 fluid = mix(advected, (n + s + e + w) * 0.25, 0.14);

    // Exponential decay
    fluid.xy *= uDissipation;
    fluid.z *= (uDissipation - 0.008);

    // Pointer velocity splat (aspect-corrected Gaussian kernel)
    vec2 diff = vUv - uPointer;
    diff.x *= uAspect;
    float speed = length(uDelta);
    float radius = 0.0022 + min(speed * 0.06, 0.0055);
    float splat = exp(-dot(diff, diff) / radius);

    fluid.xy += uDelta * splat * 18.0;
    fluid.z = min(1.5, fluid.z + speed * splat * 16.0);

    // Radial click shockwave splat
    if (uPulse > 0.001) {
      vec2 pd = vUv - uPulsePos;
      pd.x *= uAspect;
      float pDist = length(pd);
      float ring = exp(-pow(pDist - 0.06, 2.0) / 0.0038) * uPulse;
      vec2 dir = pDist > 0.0001 ? pd / pDist : vec2(0.0, 1.0);
      fluid.xy += dir * ring * 0.55;
      fluid.z = min(1.5, fluid.z + ring * 0.9);
    }

    fluid.xy = clamp(fluid.xy, vec2(-1.6), vec2(1.6));
    gl_FragColor = vec4(fluid.xy, fluid.z, 1.0);
  }
`;

export interface LabFluidSim {
  readonly texture: THREE.Texture;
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

/**
 * Lightweight ping-pong GPU fluid wake simulator (zero external libs).
 * Encodes smooth 2D velocity in RG and energy density in B for screen-space
 * refraction, chromatic aberration, and iridescent cursor trails.
 */
export function createLabFluidSim(isCoarse: boolean): LabFluidSim {
  const size = isCoarse ? 96 : 144;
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
    uDissipation: { value: 0.942 },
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
  const quad = new THREE.Mesh(geo, mat);
  scene.add(quad);

  return {
    get texture() {
      return rtA.texture;
    },
    update(renderer, pointerUvX, pointerUvY, deltaX, deltaY, aspect) {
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
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      rtA.dispose();
      rtB.dispose();
    },
  };
}
