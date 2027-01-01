export const PLATE_VERT = /* glsl */ `
  uniform float uScrollVel;
  uniform float uHover;
  uniform vec2 uHoverUv;
  uniform float uTime;
  uniform float uMixWave;
  uniform float uReveal;

  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Smooth scroll-velocity parabolic bow (settles 100% razor-flat on rest)
    float arch = sin(uv.x * 3.14159265);
    float velWarp = clamp(uScrollVel, -0.95, 0.95);
    pos.y += arch * velWarp * 0.032;
    pos.z += arch * abs(velWarp) * 0.055;

    // Tactile cursor-reactive 3D plane tilt + concentric liquid wave ripple on hover
    vec2 centeredHover = (uHoverUv - 0.5) * 2.0;
    vec2 localPt = uv - 0.5;
    float tiltZ = (localPt.x * centeredHover.x + localPt.y * centeredHover.y) * 0.068 * uHover;
    float dist = distance(uv, uHoverUv);
    float ripple = sin(dist * 17.0 - uTime * 5.6) * exp(-dist * 4.2) * uHover;

    // Liquid swell during gallery frame crossfade & subtle entrance settle
    float swapSwell = sin(uv.x * 3.14159265) * sin(uv.y * 3.14159265) * uMixWave * 0.075;
    float introWave = (1.0 - uReveal) * sin(uv.x * 3.14159265) * 0.04;
    pos.z += ripple * 0.058 + tiltZ + uHover * 0.04 + swapSwell + introWave;

    vWave = ripple + uMixWave * 0.38;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const PLATE_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform sampler2D uTexPrev;
  uniform float uMix;
  uniform float uMixWave;
  uniform float uReady;
  uniform float uReveal;
  uniform float uHover;
  uniform float uDim;
  uniform vec2 uHoverUv;
  uniform float uScrollVel;
  uniform float uParallax;
  uniform float uPlaneAspect;
  uniform float uImgAspect;
  uniform float uPrevImgAspect;

  varying vec2 vUv;
  varying float vWave;

  // Upper-weighted cover mapping so web app screenshots frame hero headers cleanly
  vec2 coverUv(vec2 uv, float imgAspect, float planeAspect) {
    vec2 outUv = uv;
    if (imgAspect > planeAspect) {
      float s = planeAspect / imgAspect;
      outUv.x = (uv.x - 0.5) * s + 0.5;
    } else {
      float s = imgAspect / planeAspect;
      float anchorY = 0.85;
      float minY = 0.0;
      float maxY = 1.0 - s;
      float offset = clamp(anchorY * (1.0 - s), minY, maxY);
      outUv.y = uv.y * s + offset;
    }
    return outUv;
  }

  vec3 sampleChromatic(sampler2D tex, vec2 uv, float ca) {
    if (ca < 0.0002) {
      return texture2D(tex, clamp(uv, vec2(0.002), vec2(0.998))).rgb;
    }
    float r = texture2D(tex, clamp(uv + vec2(ca, 0.0), vec2(0.002), vec2(0.998))).r;
    float g = texture2D(tex, clamp(uv, vec2(0.002), vec2(0.998))).g;
    float b = texture2D(tex, clamp(uv - vec2(ca, 0.0), vec2(0.002), vec2(0.998))).b;
    return vec3(r, g, b);
  }

  void main() {
    float introZoom = mix(0.89, 1.0, uReveal);
    float zoom = mix(0.96, 0.905, uHover) * introZoom;
    vec2 zoomedUv = (vUv - 0.5) * zoom + 0.5;
    zoomedUv.y += clamp(uParallax, -1.0, 1.0) * 0.024;

    vec2 rippleDir = normalize(vUv - uHoverUv + vec2(0.0001));
    vec2 swapDisp = vec2(
      sin(vUv.y * 9.0 + uMix * 6.28318) * 0.016,
      cos(vUv.x * 7.5 - uMix * 6.28318) * 0.012
    ) * uMixWave;
    vec2 warpedUv = zoomedUv + rippleDir * vWave * 0.011 + swapDisp;

    vec2 uvCur = coverUv(warpedUv, uImgAspect, uPlaneAspect);
    float ca = min(abs(uScrollVel) * 0.0014 + abs(vWave) * 0.0052 + uMixWave * 0.004, 0.008);
    vec3 col = sampleChromatic(uTex, uvCur, ca);

    if (uMix < 0.999) {
      vec2 uvPrev = coverUv(warpedUv - swapDisp * 0.65, uPrevImgAspect, uPlaneAspect);
      vec3 prevCol = sampleChromatic(uTexPrev, uvPrev, ca);
      float wipeEdge = smoothstep(
        clamp(uMix * 1.24 - 0.12, 0.0, 1.0) - 0.16,
        clamp(uMix * 1.24 - 0.12, 0.0, 1.0) + 0.16,
        vUv.x + sin(vUv.y * 5.0) * 0.06
      );
      float blend = mix(uMix, 1.0 - wipeEdge, 0.42);
      col = mix(prevCol, col, clamp(blend, 0.0, 1.0));
    }

    // Studio glass sheen centered on hovered cursor
    float spec = exp(-pow(distance(vUv, uHoverUv) * 2.4, 2.0)) * uHover * 0.13;
    col += vec3(1.0, 0.985, 0.96) * spec;

    // Synchronized spotlight focus: softly veil sibling plates when another plate is focused
    if (uDim > 0.001) {
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 muted = mix(col, vec3(lum), uDim * 0.28);
      col = mix(muted, vec3(0.925, 0.918, 0.894), uDim * 0.26);
    }

    // Subtle entrance curtain unmask from bottom-up + rounded architectural mask
    float revealEdge = smoothstep(
      clamp(1.0 - uReveal * 1.18, -0.18, 1.0),
      clamp(1.0 - uReveal * 1.18, -0.18, 1.0) + 0.16,
      vUv.y
    );
    float revealAlpha = mix(revealEdge, 1.0, smoothstep(0.86, 1.0, uReveal));

    // Aspect-corrected architectural rounded-box SDF (zero horizontal side inset, circular corners)
    vec2 halfSize = vec2(uPlaneAspect * 0.5, 0.5);
    vec2 pBox = (vUv - 0.5) * vec2(uPlaneAspect, 1.0);
    float cornerR = 0.026;
    vec2 q = abs(pBox) - (halfSize - vec2(cornerR));
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - cornerR;
    float alphaMask = 1.0 - smoothstep(-0.0022, 0.0022, sdf);

    float border = smoothstep(-0.0055, -0.001, sdf) * alphaMask;
    col = mix(col, vec3(0.08, 0.08, 0.10), border * 0.22);

    gl_FragColor = vec4(col, alphaMask * uReady * revealAlpha);
  }
`;
