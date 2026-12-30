export const SCULPTURE_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScrollProgress;
  uniform float uScrollVel;
  uniform vec2 uPointer;
  uniform vec3 uRippleOrigin;
  uniform float uRippleAge;
  uniform float uRippleAmp;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying float vDisplace;
  varying float vRippleGlow;

  float organicField(vec3 p, float t) {
    float w1 = sin(p.x * 2.1 + t * 0.65) * cos(p.y * 1.9 - t * 0.52);
    float w2 = sin(p.z * 2.4 + t * 0.44 + p.x * 1.1) * 0.55;
    float w3 = cos((p.x + p.y + p.z) * 1.65 - t * 0.35) * 0.32;
    return (w1 + w2 + w3) * 0.55;
  }

  void main() {
    vec3 pos = position;
    vec3 norm = normalize(normal);

    float velAmt = clamp(uScrollVel, -1.6, 1.6);
    float twistAngle = pos.y * (0.28 * velAmt + sin(uScrollProgress * 6.28318) * 0.14);
    float ct = cos(twistAngle);
    float st = sin(twistAngle);
    pos.xz = mat2(ct, -st, st, ct) * pos.xz;
    norm.xz = mat2(ct, -st, st, ct) * norm.xz;

    float d0 = organicField(pos, uTime);
    float pointerWave = sin(pos.x * 2.2 - uPointer.x * 2.4 + pos.y * 1.6 + uPointer.y * 2.0) * 0.045;
    float disp = d0 * (0.095 + abs(velAmt) * 0.05) + pointerWave;

    // Acoustic liquid ripple impulse expanding from click origin
    float rippleGlow = 0.0;
    if (uRippleAmp > 0.001 && uRippleAge >= 0.0 && uRippleAge < 2.6) {
      vec3 dirPos = normalize(pos + vec3(0.0001));
      vec3 dirOri = normalize(uRippleOrigin + vec3(0.0001));
      float waveDist = distance(dirPos, dirOri);
      float front = uRippleAge * 2.1;
      float delta = waveDist - front;
      float env = exp(-abs(delta) * 4.2) * exp(-uRippleAge * 1.35) * uRippleAmp;
      float ring = sin(delta * 16.0) * env;
      disp += ring * 0.15;
      rippleGlow = clamp(abs(ring) * 2.6 + env * 0.55, 0.0, 1.0);
    }

    // Finite-difference normal perturbation for liquid chrome highlights
    float eps = 0.035;
    float dx = organicField(pos + vec3(eps, 0.0, 0.0), uTime) - d0;
    float dy = organicField(pos + vec3(0.0, eps, 0.0), uTime) - d0;
    float dz = organicField(pos + vec3(0.0, 0.0, eps), uTime) - d0;
    vec3 grad = vec3(dx, dy, dz) / eps;
    vec3 perturbedNormal = normalize(norm - grad * 0.11);

    pos += norm * disp;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * perturbedNormal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    vDisplace = disp;
    vRippleGlow = rippleGlow;

    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

export const SCULPTURE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uScrollProgress;
  uniform float uScrollVel;
  uniform float uHoverActive;
  uniform vec3 uMoodColor;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vWorldPos;
  varying float vDisplace;
  varying float vRippleGlow;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 R = reflect(-V, N);

    // Chapter-aware material weights:
    // Hero = glossy liquid chrome; Work = recessed matte carbon; Contact = molten vermilion rim
    float workMatte =
      smoothstep(0.15, 0.30, uScrollProgress) *
      (1.0 - smoothstep(0.50, 0.66, uScrollProgress));
    float contactWarm = smoothstep(0.75, 0.96, uScrollProgress);

    // Architectural studio three-point lighting
    vec3 keyDir = normalize(vec3(-0.65, 0.85, 0.55));
    vec3 fillDir = normalize(vec3(0.82, -0.25, 0.45));
    vec3 rimDir = normalize(vec3(0.12, 0.45, -0.88));

    float keyDiff = max(dot(N, keyDir), 0.0);
    float fillDiff = max(dot(N, fillDir), 0.0);

    vec3 H1 = normalize(keyDir + V);
    vec3 H2 = normalize(fillDir + V);
    vec3 H3 = normalize(rimDir + V);

    float specPow = mix(74.0, 26.0, workMatte);
    float specKey = pow(max(dot(N, H1), 0.0), specPow);
    float specBroad = pow(max(dot(N, H1), 0.0), 14.0);
    float specFill = pow(max(dot(N, H2), 0.0), 32.0);
    float specRim = pow(max(dot(N, H3), 0.0), 22.0);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.2);
    float fresnelTight = pow(1.0 - ndv, 5.5);

    // Studio softbox horizon reflection band
    float envBand = smoothstep(0.08, 0.62, R.y) * 0.48 + smoothstep(-0.35, 0.08, R.y) * 0.12;
    float sheenStreak = pow(max(0.0, 1.0 - abs(R.y - 0.22 + sin(R.x * 2.4 + uTime * 0.2) * 0.08)), 9.0);

    vec3 baseObsidian = mix(vec3(0.036, 0.038, 0.044), vec3(0.024, 0.025, 0.03), workMatte);
    vec3 warmStudio = vec3(0.96, 0.94, 0.89);
    vec3 coolSteel = vec3(0.62, 0.69, 0.82);
    vec3 moltenVermilion = vec3(1.0, 0.30, 0.11);

    float glossScale = mix(1.0, 0.42, workMatte);

    vec3 col = baseObsidian;
    col += warmStudio * (keyDiff * 0.13 + specBroad * 0.14 * glossScale + specKey * 0.84 * glossScale);
    col += coolSteel * (fillDiff * 0.07 + specFill * 0.22 * glossScale + envBand * 0.17 * glossScale);
    col += warmStudio * sheenStreak * 0.26 * glossScale;

    // Subtle liquid iridescence + mood accent along grazing Fresnel edges
    float velBoost = min(abs(uScrollVel) * 0.42, 0.48);
    vec3 edgeAccent = mix(uMoodColor, moltenVermilion, 0.35 + contactWarm * 0.55);
    col += mix(coolSteel, edgeAccent, 0.55 + uHoverActive * 0.3 + contactWarm * 0.35) * fresnel * (0.42 + velBoost + contactWarm * 0.28);
    col += edgeAccent * (fresnelTight * (0.58 + uHoverActive * 0.35 + contactWarm * 0.52) + specRim * (0.22 + contactWarm * 0.35));

    // Luminous acoustic ripple crest pulse
    col += mix(warmStudio, moltenVermilion, 0.42) * vRippleGlow * 0.68;

    // Micro ridge contrast from vertex displacement
    col += warmStudio * smoothstep(0.04, 0.12, vDisplace) * 0.07 * glossScale;

    // Soft atmospheric depth dim when hovering project media plane
    col *= mix(1.0, 0.64, uHoverActive);

    // Filmic tone-curve compression
    col = col / (col + vec3(0.82));
    col = pow(col, vec3(0.96));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const MEDIA_VERTEX = /* glsl */ `
  uniform vec2 uVelocity;
  uniform float uOpacity;
  uniform float uTime;

  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Parabolic velocity-driven cloth shear & subtle depth bow
    float waveX = sin(uv.y * 3.14159265);
    float waveY = sin(uv.x * 3.14159265);

    pos.x += waveX * uVelocity.x * 0.26;
    pos.y += waveY * uVelocity.y * 0.22;
    pos.z += (waveX * waveY) * (length(uVelocity) * 0.24 + 0.03 * sin(uTime * 1.6));

    // Gentle scale-in from 0.92 -> 1.0 (never from 0)
    float s = mix(0.92, 1.0, uOpacity);
    pos.xy *= s;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const MEDIA_FRAGMENT = /* glsl */ `
  uniform sampler2D uTexCurrent;
  uniform sampler2D uTexPrev;
  uniform float uMix;
  uniform float uOpacity;
  uniform vec2 uVelocity;
  uniform float uPlaneAspect;
  uniform float uCurrentAspect;
  uniform float uPrevAspect;

  varying vec2 vUv;

  vec2 coverUv(vec2 uv, float imgAspect, float planeAspect) {
    vec2 outUv = uv;
    if (imgAspect > planeAspect) {
      float scale = planeAspect / imgAspect;
      outUv.x = (uv.x - 0.5) * scale + 0.5;
    } else {
      float scale = imgAspect / planeAspect;
      outUv.y = (uv.y - 0.5) * scale + 0.5;
    }
    return outUv;
  }

  vec3 sampleWithSplit(sampler2D tex, vec2 uv, vec2 shift) {
    float r = texture2D(tex, clamp(uv + shift, 0.002, 0.998)).r;
    float g = texture2D(tex, clamp(uv, 0.002, 0.998)).g;
    float b = texture2D(tex, clamp(uv - shift, 0.002, 0.998)).b;
    return vec3(r, g, b);
  }

  void main() {
    vec2 shift = uVelocity * 0.0065;
    vec2 uvCur = coverUv(vUv, uCurrentAspect, uPlaneAspect);
    vec2 uvPrev = coverUv(vUv, uPrevAspect, uPlaneAspect);

    vec3 colPrev = sampleWithSplit(uTexPrev, uvPrev, shift);
    vec3 colCur = sampleWithSplit(uTexCurrent, uvCur, shift);
    vec3 col = mix(colPrev, colCur, smoothstep(0.0, 1.0, uMix));

    // Crisp 1px architectural frame border & subtle edge vignette
    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float edge = min(edgeX, edgeY);
    float border = 1.0 - smoothstep(0.003, 0.009, edge);
    col = mix(col, vec3(0.95, 0.94, 0.91), border * 0.28);

    // Subtle rounded corner clip
    vec2 q = abs(vUv - 0.5) - vec2(0.475);
    float dist = length(max(q, 0.0));
    float cornerAlpha = 1.0 - smoothstep(0.021, 0.026, dist);

    gl_FragColor = vec4(col, uOpacity * cornerAlpha);
  }
`;

export const DUST_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aScale;
  attribute float aPhase;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.24 + aPhase) * 0.18;
    pos.x += cos(uTime * 0.18 + aPhase * 1.3) * 0.14;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aScale * uPixelRatio * (18.0 / max(-mvPos.z, 1.2));
    vAlpha = smoothstep(14.0, 3.0, -mvPos.z) * 0.34;
  }
`;

export const DUST_FRAGMENT = /* glsl */ `
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = (1.0 - smoothstep(0.18, 0.5, d)) * vAlpha;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(0.95, 0.93, 0.89, alpha);
  }
`;
