/**
 * Custom GLSL shaders tuned to recreate a true first-person dark architectural
 * museum exhibition:
 * 1. Smoked-glass exhibition slab with diagonal studio reflection & frosted glass rim
 * 2. Anisotropic blurred wet-stone reflection pass (streaked across honed basalt roughness)
 * 3. Honed wet-basalt architectural tile floor with organic FBM sheen & subtle dark seams
 * 4. Atmospheric dark-studio mist backdrop hugging the gallery horizon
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

  // Keep plate cleanly flush in front of the glass slab body (zero Z-clipping!)
  float nx = (uv.x - 0.5) * 2.0;
  float vel = clamp(uVelocity, -2.0, 2.0);
  pos.z += sin(uv.y * 3.14159265) * vel * nx * 0.06;

  // Gentle hover pull inward toward the viewer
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
  // Inset artwork slightly inside a dark smoked-glass frame margin (like the museum glass slab)
  vec2 insetUv = (vUv - 0.5) * 1.055 + 0.5;
  bool insideArt =
    insetUv.x >= 0.0 && insetUv.x <= 1.0 &&
    insetUv.y >= 0.0 && insetUv.y <= 1.0;

  vec2 sampleUv = coverUv(clamp(insetUv, 0.002, 0.998), uPlaneAspect, uTexAspect);
  vec3 col;

  if (uIsReflection > 0.5) {
    // Anisotropic vertically-stretched & stone-roughness distorted reflection on wet basalt!
    float stoneWave = noise2(vWorldPos.xz * 1.45) - 0.5;
    float microRipple = noise2(vWorldPos.xz * 5.2) - 0.5;
    vec2 distort = vec2(stoneWave * 0.022 + microRipple * 0.01, stoneWave * 0.035);
    float blurAmt = 0.016 + (1.0 - vUv.y) * 0.045;

    vec3 acc = vec3(0.0);
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, -blurAmt * 1.4), 0.002, 0.998)).rgb * 0.14;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(-blurAmt * 0.45, -blurAmt * 0.5), 0.002, 0.998)).rgb * 0.18;
    acc += texture2D(uTexture, clamp(sampleUv + distort, 0.002, 0.998)).rgb * 0.28;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(blurAmt * 0.45, blurAmt * 0.5), 0.002, 0.998)).rgb * 0.18;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, blurAmt * 1.4), 0.002, 0.998)).rgb * 0.14;
    acc += texture2D(uTexture, clamp(sampleUv + distort + vec2(0.0, blurAmt * 2.4), 0.002, 0.998)).rgb * 0.08;

    col = insideArt ? acc : vec3(0.08, 0.09, 0.11);
    // Boost luminous highlights so glowing screens cast unmistakable wet reflections onto dark basalt
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col * 0.72, col * 1.18, smoothstep(0.18, 0.82, lum));

    // Distance fade downward from floor line + organic stone wetness modulation
    float floorFade = pow(1.0 - vUv.y, 1.25);
    float wetPatch = 0.68 + 0.32 * noise2(vWorldPos.xz * 0.68 + 2.3);
    float alpha = uOpacity * floorFade * wetPatch * (0.62 + uFocus * 0.24);
    gl_FragColor = vec4(col, alpha);
    return;
  }

  // Primary museum glass plate
  if (insideArt) {
    float chroma = min(abs(uVelocity) * 0.0028, 0.008);
    float r = texture2D(uTexture, clamp(sampleUv + vec2(chroma, 0.0), 0.002, 0.998)).r;
    float g = texture2D(uTexture, sampleUv).g;
    float b = texture2D(uTexture, clamp(sampleUv - vec2(chroma, 0.0), 0.002, 0.998)).b;
    col = vec3(r, g, b);
    // Calibrated gallery screen exposure
    col *= mix(0.84, 1.02, uFocus) + uHover * 0.06;
  } else {
    // Smoked dark architectural glass bezel surrounding the artwork
    col = vec3(0.075, 0.082, 0.102);
  }

  // Authentic diagonal glossy glass reflection band across the smoked glass surface
  vec3 V = normalize(uCameraPos - vWorldPos);
  float fresnel = pow(1.0 - abs(dot(V, vWorldNormal)), 2.5);
  float diag = smoothstep(0.56, 0.96, vUv.x * 0.52 + vUv.y * 0.68) *
               smoothstep(1.24, 0.82, vUv.x * 0.52 + vUv.y * 0.68);
  col += vec3(0.9, 0.93, 1.0) * (diag * 0.12 + fresnel * 0.22);

  // Crisp chamfered glass outer hairline rim
  vec2 edge = min(vUv, 1.0 - vUv);
  float rim = clamp(smoothstep(0.007, 0.0, edge.x) + smoothstep(0.011, 0.0, edge.y), 0.0, 1.0);
  col = mix(col, vec3(0.78, 0.82, 0.9), rim * (0.46 + uHover * 0.35 + uFocus * 0.2));

  // Subtle atmospheric depth fog so distant receding plates melt naturally into the hall mist
  float camDist = length(uCameraPos - vWorldPos);
  float fogAmt = smoothstep(14.0, 38.0, camDist);
  col = mix(col, vec3(0.036, 0.04, 0.052), fogAmt * 0.62);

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
uniform float uAngleOffset;
uniform vec3 uCameraPos;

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
    p *= 2.05;
    a *= 0.5;
  }
  return v;
}

void main() {
  // Rotate floor tile coordinates with the gallery rotunda so walking/gliding feels grounded
  float ca = cos(uAngleOffset);
  float sa = sin(uAngleOffset);
  vec2 rotXZ = vec2(
    vWorldPos.x * ca - vWorldPos.z * sa,
    vWorldPos.x * sa + vWorldPos.z * ca
  );

  // Large honed obsidian architectural stone slabs (2.6m x 2.6m)
  vec2 tileUv = rotXZ * 0.38;
  vec2 cell = floor(tileUv);
  vec2 f = fract(tileUv);

  float slabTone = hash21(cell);
  float stoneGrain = fbm(rotXZ * 0.55);
  float wetSheen = smoothstep(0.32, 0.78, fbm(rotXZ * 0.24 + 4.1));

  // Subtle recessed dark slab grout lines (NOT bright glowing wireframe!)
  float gx = smoothstep(0.011, 0.0, min(f.x, 1.0 - f.x));
  float gz = smoothstep(0.011, 0.0, min(f.y, 1.0 - f.y));
  float grout = clamp(gx + gz, 0.0, 1.0);

  vec3 V = normalize(uCameraPos - vWorldPos);
  float fresnel = pow(1.0 - max(dot(V, vec3(0.0, 1.0, 0.0)), 0.0), 3.4);

  // Honed wet basalt color with glossy studio grazing light
  vec3 basalt = vec3(0.025, 0.028, 0.036) + vec3(0.014) * slabTone + vec3(0.02) * stoneGrain;
  basalt += vec3(0.14, 0.155, 0.185) * fresnel * (0.4 + wetSheen * 0.7);
  // Subtle crisp dark grout joint with tiny grazing bevel highlight
  basalt = mix(basalt, vec3(0.006, 0.007, 0.01), grout * 0.88);
  basalt += vec3(0.09, 0.1, 0.12) * grout * fresnel * 0.45;

  // Radial horizon fade into deep gallery darkness
  float dist = length(vWorldPos.xz);
  float horizonFade = smoothstep(40.0, 9.0, dist);

  // Organic wetness window lets the blurred screen reflections gleam boldly across honed stone!
  float reflectMask = mix(0.32, 0.62, 1.0 - wetSheen * 0.78);
  float alpha = mix(reflectMask, 0.92, grout) * horizonFade;

  vec3 finalCol = mix(vec3(0.018, 0.02, 0.026), basalt, horizonFade);
  float finalAlpha = max(alpha, (1.0 - horizonFade) * 0.96);

  gl_FragColor = vec4(finalCol, finalAlpha);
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
  // Subtle smoky museum horizon haze behind the curved exhibition arc
  float band = exp(-pow((vUv.y - 0.36) * 4.4, 2.0));
  float n1 = noise2(vec2(vUv.x * 5.0 + uTime * 0.03, vUv.y * 3.0));
  float n2 = noise2(vec2(vUv.x * 11.0 - uTime * 0.02, vUv.y * 6.0));
  float smoke = (n1 * 0.65 + n2 * 0.35) * band;
  vec3 col = vec3(0.22, 0.25, 0.31) * smoke;
  gl_FragColor = vec4(col, smoke * 0.52);
}
`;
