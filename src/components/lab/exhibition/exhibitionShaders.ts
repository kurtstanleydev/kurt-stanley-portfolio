/**
 * Custom GLSL shaders for the Infinite 3D Spatial Exhibition:
 * 1. Curved velocity-warped glass exhibition plate (supports both primary & wet-floor mirror pass)
 * 2. Semi-transparent wet-obsidian architectural tile floor with fresnel sheen & horizon fade
 * 3. Subtle studio horizon atmospheric glow backdrop
 */

export const PLATE_VERTEX = /* glsl */ `
uniform float uVelocity;
uniform float uFocus;
uniform float uHover;
uniform float uTime;
uniform float uIsReflection;

varying vec2 vUv;
varying float vWave;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Subtle architectural concave cylinder curve across plate width
  float nx = (uv.x - 0.5) * 2.0;
  float ny = (uv.y - 0.5) * 2.0;
  pos.z += (nx * nx) * 0.14;

  // Smooth horizontal glide velocity bend & subtle silk ripple
  float velClamped = clamp(uVelocity, -2.4, 2.4);
  float curve = sin(uv.y * 3.14159265) * velClamped * 0.24;
  pos.z -= curve * nx;
  pos.x -= velClamped * (1.0 - abs(ny)) * 0.08;

  // Subtle hover lift toward camera
  pos.z += uHover * 0.16 * (1.0 - uIsReflection);

  vWave = velClamped;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`;

export const PLATE_FRAGMENT = /* glsl */ `
uniform sampler2D uTexture;
uniform float uPlaneAspect;
uniform float uTexAspect;
uniform float uFocus;
uniform float uHover;
uniform float uVelocity;
uniform float uOpacity;
uniform float uIsReflection;
uniform vec3 uMoodColor;

varying vec2 vUv;
varying float vWave;

vec2 coverUv(vec2 uv, float planeAspect, float texAspect) {
  vec2 res = uv;
  if (texAspect > planeAspect) {
    float scale = planeAspect / max(0.001, texAspect);
    res.x = (uv.x - 0.5) * scale + 0.5;
  } else {
    float scale = texAspect / max(0.001, planeAspect);
    res.y = (uv.y - 0.5) * scale + 0.5;
  }
  return res;
}

void main() {
  // Subtle zoom-in on focused/hovered plate
  float zoom = 1.0 - (uFocus * 0.025 + uHover * 0.02);
  vec2 zoomedUv = (vUv - 0.5) * zoom + 0.5;
  vec2 sampleUv = coverUv(zoomedUv, uPlaneAspect, uTexAspect);

  // Velocity-coupled subtle RGB edge split for kinetic editorial polish
  float chroma = min(abs(uVelocity) * 0.0045, 0.014);
  vec2 dir = vec2(chroma, 0.0);
  float r = texture2D(uTexture, clamp(sampleUv + dir, 0.002, 0.998)).r;
  float g = texture2D(uTexture, clamp(sampleUv, 0.002, 0.998)).g;
  float b = texture2D(uTexture, clamp(sampleUv - dir, 0.002, 0.998)).b;
  vec3 col = vec3(r, g, b);

  // Focus illumination: calibrated gallery lighting keeping light & dark screenshots crisp
  float lumLift = mix(0.48, 0.96, uFocus) + uHover * 0.06;
  col *= lumLift;

  // Subtle top-left studio glass specular sheen across the surface
  float sheen = smoothstep(0.65, 1.0, (1.0 - vUv.x) * 0.45 + vUv.y * 0.55);
  col += vec3(0.95, 0.96, 1.0) * sheen * (0.04 + uFocus * 0.045);

  // Crisp 1px architectural frosted glass bezel border
  vec2 edge = min(vUv, 1.0 - vUv);
  float borderX = smoothstep(0.006, 0.0, edge.x);
  float borderY = smoothstep(0.009, 0.0, edge.y);
  float border = clamp(borderX + borderY, 0.0, 1.0);
  vec3 rimTint = mix(vec3(0.85, 0.86, 0.9), uMoodColor, 0.25 + uFocus * 0.35);
  col = mix(col, rimTint, border * (0.28 + uFocus * 0.38));

  // Corner vignette softness
  float vig = smoothstep(0.95, 0.25, length((vUv - 0.5) * vec2(1.15, 1.0)));
  col *= mix(0.86, 1.0, vig);

  float alpha = uOpacity;

  // Synchronized wet-floor reflection pass: crisp near floor line, smooth fade down
  if (uIsReflection > 0.5) {
    float floorFade = pow(1.0 - vUv.y, 1.55);
    col = mix(col * 0.68, uMoodColor * 0.14, 0.1);
    alpha *= floorFade * (0.42 + uFocus * 0.18);
  }

  gl_FragColor = vec4(col, alpha);
}
`;

export const FLOOR_VERTEX = /* glsl */ `
varying vec3 vWorldPos;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const FLOOR_FRAGMENT = /* glsl */ `
uniform float uGlideOffset;
uniform vec3 uMoodColor;
uniform vec3 uCameraPos;

varying vec3 vWorldPos;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

void main() {
  // Infinite scrolling architectural obsidian tile coordinates coupled to gallery glide
  vec2 tileCoord = vec2(vWorldPos.x * 0.36 + uGlideOffset * 0.36, vWorldPos.z * 0.36);
  vec2 cell = floor(tileCoord);
  vec2 f = fract(tileCoord);

  // Subtle tile-to-tile tonal & sheen variation like honed wet slate slabs
  float cellRand = hash21(cell);
  vec3 baseObsidian = vec3(0.024, 0.026, 0.034) + vec3(0.008) * cellRand;

  // Crisp subtle architectural grout seams
  float gx = smoothstep(0.014, 0.0, min(f.x, 1.0 - f.x));
  float gz = smoothstep(0.014, 0.0, min(f.y, 1.0 - f.y));
  float grout = clamp(gx + gz, 0.0, 1.0);

  // View-angle Fresnel gloss (grazing angles catch subtle dark-studio mist & mood reflection)
  vec3 V = normalize(uCameraPos - vWorldPos);
  float fresnel = pow(1.0 - max(dot(V, vec3(0.0, 1.0, 0.0)), 0.0), 3.2);

  // Soft studio spotlight pool on the floor directly beneath the centered hero plate
  float poolDist = length(vec2(vWorldPos.x * 0.65, (vWorldPos.z - 0.5) * 0.52));
  float studioPool = exp(-poolDist * poolDist * 0.085);

  vec3 col = baseObsidian;
  col += vec3(0.06, 0.065, 0.085) * fresnel * (0.45 + cellRand * 0.35);
  col += uMoodColor * studioPool * 0.075;
  col += vec3(0.16, 0.17, 0.21) * grout * (0.28 + studioPool * 0.32);

  // Radial horizon fade cleanly into #050508 obsidian backdrop
  float dist = length(vWorldPos.xz);
  float horizonFade = smoothstep(32.0, 7.0, dist);

  // Semi-transparent in tile interiors so synchronized plate reflections gleam cleanly beneath!
  float reflectionWindow = mix(0.56, 0.86, smoothstep(2.0, 18.0, dist));
  float alpha = mix(reflectionWindow, 0.94, grout) * horizonFade;

  // Fade outer ring back to opaque dark backdrop so no floor edge is ever visible
  vec3 finalCol = mix(vec3(0.02, 0.02, 0.03), col, horizonFade);
  float finalAlpha = max(alpha, (1.0 - horizonFade) * 0.92);

  gl_FragColor = vec4(finalCol, finalAlpha);
}
`;
