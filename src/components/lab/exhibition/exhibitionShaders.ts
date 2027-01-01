/**
 * Realistic nocturnal architectural museum shaders for the Walkable 3D Spatial Exhibition:
 * 1. Smoked-glass exhibition monolith (diagonal studio specular, Fresnel rim, calibrated exposure)
 * 2. Anisotropic blurred wet-basalt reflection pass (stone-roughness stretched reflections)
 * 3. World-fixed honed wet-basalt architectural tile floor with real per-exhibit overhead
 *    spotlight pools & camera-centered distance fog (zero spinning floor / zero circle bug!)
 * 4. Soft volumetric gallery track spotlight cones & atmospheric horizon mist
 */

export const PLATE_VERTEX = /* glsl */ `
uniform float uVelocity;
uniform float uHover;
uniform float uIsReflection;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Subtle hover lift inward toward the visitor
  pos.z += uHover * 0.16 * (1.0 - uIsReflection);

  vec4 wp = modelMatrix * vec4(pos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * wp;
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
uniform vec3 uCameraPos;

varying vec2 vUv;
varying vec3 vWorldNormal;
varying vec3 vWorldPos;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

vec2 coverUv(vec2 uv, float planeAspect, float texAspect) {
  vec2 res = uv;
  if (texAspect > planeAspect) {
    float s = planeAspect / max(0.001, texAspect);
    res.x = (uv.x - 0.5) * s + 0.5;
  } else {
    float s = texAspect / max(0.001, planeAspect);
    res.y = (uv.y - 0.5) * s + 0.5;
  }
  return res;
}

void main() {
  // Subtle dark smoked-glass inset border framing each exhibit screen
  vec2 insetUv = (vUv - 0.5) * 1.052 + 0.5;
  bool insideArt =
    insetUv.x >= 0.0 && insetUv.x <= 1.0 &&
    insetUv.y >= 0.0 && insetUv.y <= 1.0;

  vec2 sampleUv = coverUv(clamp(insetUv, 0.002, 0.998), uPlaneAspect, uTexAspect);
  vec3 col;

  if (uIsReflection > 0.5) {
    // Early-out beyond distance fade horizon (saves 6 texture taps + 3 noise evaluations per far pixel)
    float camDist = length(uCameraPos - vWorldPos);
    if (camDist > 38.2) discard;

    // Anisotropic vertically-streaked reflection distorted by wet basalt micro-roughness
    float stoneWave = noise2(vWorldPos.xz * 1.35) - 0.5;
    float microRipple = noise2(vWorldPos.xz * 4.8) - 0.5;
    vec2 distort = vec2(stoneWave * 0.02 + microRipple * 0.009, stoneWave * 0.032);
    float blurAmt = 0.015 + (1.0 - vUv.y) * 0.044;

    vec3 acc = vec3(0.0);
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, -blurAmt * 1.35), 0.002, 0.998)).rgb * 0.14;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(-blurAmt * 0.42, -blurAmt * 0.5), 0.002, 0.998)).rgb * 0.18;
    acc += texture2D(uTexture, clamp(sampleUv + distort, 0.002, 0.998)).rgb * 0.28;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(blurAmt * 0.42, blurAmt * 0.5), 0.002, 0.998)).rgb * 0.18;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, blurAmt * 1.35), 0.002, 0.998)).rgb * 0.14;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, blurAmt * 2.3), 0.002, 0.998)).rgb * 0.08;

    col = insideArt ? acc : vec3(0.07, 0.08, 0.1);
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col * 0.72, col * 1.16, smoothstep(0.18, 0.82, lum));

    float floorFade = pow(1.0 - vUv.y, 1.3);
    float wetPatch = 0.66 + 0.34 * noise2(vWorldPos.xz * 0.65 + 2.3);
    float distFade = smoothstep(38.0, 10.0, camDist);
    float alpha = uOpacity * floorFade * wetPatch * distFade * (0.58 + uFocus * 0.22);
    gl_FragColor = vec4(col, alpha);
    return;
  }

  // Primary museum glass exhibit plate
  if (insideArt) {
    float chroma = min(abs(uVelocity) * 0.0022, 0.006);
    if (chroma > 0.0002) {
      float r = texture2D(uTexture, clamp(sampleUv + vec2(chroma, 0.0), 0.002, 0.998)).r;
      float g = texture2D(uTexture, sampleUv).g;
      float b = texture2D(uTexture, clamp(sampleUv - vec2(chroma, 0.0), 0.002, 0.998)).b;
      col = vec3(r, g, b);
    } else {
      col = texture2D(uTexture, sampleUv).rgb;
    }

    // Overhead museum track spotlight falloff across top-to-bottom of artwork
    float spotFalloff = 0.88 + 0.18 * smoothstep(0.15, 0.95, vUv.y) * (1.0 - abs(vUv.x - 0.5) * 0.42);
    col *= spotFalloff * (mix(0.84, 1.0, uFocus) + uHover * 0.06);
  } else {
    col = vec3(0.065, 0.072, 0.09);
  }

  // Realistic diagonal glass specular reflection + grazing Fresnel edge reflection
  vec3 V = normalize(uCameraPos - vWorldPos);
  float fresnel = pow(1.0 - abs(dot(V, vWorldNormal)), 2.5);
  float diag = smoothstep(0.55, 0.95, vUv.x * 0.52 + vUv.y * 0.68) *
               smoothstep(1.24, 0.82, vUv.x * 0.52 + vUv.y * 0.68);
  col += vec3(0.92, 0.94, 1.0) * (diag * 0.11 + fresnel * 0.22);

  // Crisp chamfered glass outer hairline rim
  vec2 edge = min(vUv, 1.0 - vUv);
  float rim = clamp(smoothstep(0.007, 0.0, edge.x) + smoothstep(0.011, 0.0, edge.y), 0.0, 1.0);
  col = mix(col, vec3(0.78, 0.82, 0.9), rim * (0.42 + uHover * 0.36 + uFocus * 0.22));

  // Realistic museum air depth perspective
  float camDist = length(uCameraPos - vWorldPos);
  float fogAmt = smoothstep(14.0, 42.0, camDist);
  col = mix(col, vec3(0.032, 0.035, 0.044), fogAmt * 0.62);

  gl_FragColor = vec4(col, uOpacity);
}
`;

export const FLOOR_VERTEX = /* glsl */ `
varying vec3 vWorldPos;

void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const FLOOR_FRAGMENT = /* glsl */ `
uniform vec3 uCameraPos;
uniform float uRotundaRadius;

varying vec3 vWorldPos;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise2(p);
    p *= 2.04;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Physically stationary world-space honed basalt slabs (2.6m x 2.6m)
  vec2 tileUv = vWorldPos.xz * 0.38;
  vec2 cell = floor(tileUv);
  vec2 f = fract(tileUv);

  float slabTone = hash21(cell);
  float stoneGrain = fbm(vWorldPos.xz * 0.52);
  float wetSheen = smoothstep(0.30, 0.78, fbm(vWorldPos.xz * 0.22 + 3.7));

  // Crisp subtle recessed dark grout seams
  float gx = smoothstep(0.010, 0.0, min(f.x, 1.0 - f.x));
  float gz = smoothstep(0.010, 0.0, min(f.y, 1.0 - f.y));
  float grout = clamp(gx + gz, 0.0, 1.0);

  vec3 V = normalize(uCameraPos - vWorldPos);
  float fresnel = pow(1.0 - max(dot(V, vec3(0.0, 1.0, 0.0)), 0.0), 3.2);

  // Realistic soft overhead gallery ring spotlight illumination right beneath the curved wall
  float radialDist = length(vWorldPos.xz);
  float galleryRingLight = exp(-pow((radialDist - (uRotundaRadius - 1.2)) * 0.28, 2.0));
  // Soft warm ambient skylight pool at the center of the rotunda
  float centerPool = exp(-radialDist * radialDist * 0.012);

  vec3 basalt = vec3(0.022, 0.024, 0.031) + vec3(0.013) * slabTone + vec3(0.018) * stoneGrain;
  basalt += vec3(0.14, 0.155, 0.185) * fresnel * (0.36 + wetSheen * 0.68);
  basalt += vec3(0.11, 0.115, 0.13) * galleryRingLight * (0.55 + wetSheen * 0.65);
  basalt += vec3(0.055, 0.048, 0.046) * centerPool * (0.5 + wetSheen * 0.4);

  // Recessed dark slab joints with subtle grazing bevel catchlight
  basalt = mix(basalt, vec3(0.006, 0.007, 0.010), grout * 0.88);
  basalt += vec3(0.08, 0.09, 0.11) * grout * fresnel * 0.45;

  // Camera-centered horizon fade (eliminates any stationary black circle artifact!)
  float camDist = length(vWorldPos.xz - uCameraPos.xz);
  float horizonFade = smoothstep(46.0, 14.0, camDist);

  // Organic wetness window lets the blurred screen reflections gleam across honed stone
  float reflectMask = mix(0.32, 0.60, 1.0 - wetSheen * 0.78);
  float alpha = mix(reflectMask, 0.92, grout) * horizonFade;

  vec3 finalCol = mix(vec3(0.016, 0.018, 0.024), basalt, horizonFade);
  float finalAlpha = max(alpha, (1.0 - horizonFade) * 0.97);

  gl_FragColor = vec4(finalCol, finalAlpha);
}
`;

export const CONE_VERTEX = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  vUv = uv;
  vec4 localPos = vec4(position, 1.0);
  vec3 localNorm = normal;
  #ifdef USE_INSTANCING
    localPos = instanceMatrix * localPos;
    localNorm = mat3(instanceMatrix) * localNorm;
  #endif
  vec4 wp = modelMatrix * localPos;
  vNormal = normalize(mat3(modelMatrix) * localNorm);
  vViewDir = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const CONE_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
  // Soft volumetric gallery track spotlight shaft (bright near lamp, fading smoothly to floor)
  float verticalFade = pow(vUv.y, 1.65) * smoothstep(1.0, 0.88, vUv.y);
  float edgeSoft = pow(abs(dot(vNormal, vViewDir)), 1.5);
  float alpha = verticalFade * edgeSoft * uIntensity;
  gl_FragColor = vec4(uColor, alpha);
}
`;

export const MIST_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const MIST_FRAGMENT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;

float hash21(vec2 p) {
  p = fract(p * vec2(127.1, 311.7));
  p += dot(p, p + 34.5);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  float band = exp(-pow((vUv.y - 0.34) * 4.2, 2.0));
  float n1 = noise2(vec2(vUv.x * 5.0 + uTime * 0.025, vUv.y * 3.0));
  float n2 = noise2(vec2(vUv.x * 11.0 - uTime * 0.018, vUv.y * 6.0));
  float smoke = (n1 * 0.65 + n2 * 0.35) * band;
  vec3 col = vec3(0.20, 0.23, 0.29) * smoke;
  gl_FragColor = vec4(col, smoke * 0.44);
}
`;
