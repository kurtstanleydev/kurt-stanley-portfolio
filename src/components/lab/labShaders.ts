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
  varying vec3 vLocalPos;
  varying vec3 vLocalNorm;
  varying float vRippleGlow;

  void main() {
    vec4 localPos = vec4(position, 1.0);
    vec3 localNorm = normalize(normal);

    #ifdef USE_INSTANCING
      localPos = instanceMatrix * localPos;
      localNorm = normalize(mat3(instanceMatrix) * localNorm);
    #endif

    // Luminous acoustic shockwave crest travelling across the 27-block matrix
    float rippleGlow = 0.0;
    if (uRippleAmp > 0.001 && uRippleAge >= 0.0 && uRippleAge < 2.6) {
      vec3 dirPos = normalize(localPos.xyz + vec3(0.0001));
      vec3 dirOri = normalize(uRippleOrigin + vec3(0.0001));
      float waveDist = distance(dirPos, dirOri);
      float front = uRippleAge * 2.6;
      float delta = waveDist - front;
      float env = exp(-abs(delta) * 4.0) * exp(-uRippleAge * 1.45) * uRippleAmp;
      rippleGlow = clamp(env * 1.35, 0.0, 1.0);
    }

    vec4 worldPosition = modelMatrix * localPos;
    vLocalPos = localPos.xyz;
    vLocalNorm = localNorm;
    vNormalWorld = normalize(mat3(modelMatrix) * localNorm);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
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
  varying vec3 vLocalPos;
  varying vec3 vLocalNorm;
  varying float vRippleGlow;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    vec3 R = reflect(-V, N);

    // Chapter-aware surface balance:
    // Hero = brushed obsidian titanium; Work = matte architectural carbon; Contact = molten seam monolith
    float workMatte =
      smoothstep(0.14, 0.30, uScrollProgress) *
      (1.0 - smoothstep(0.50, 0.66, uScrollProgress));
    float practiceNodes =
      smoothstep(0.46, 0.64, uScrollProgress) *
      (1.0 - smoothstep(0.78, 0.92, uScrollProgress));
    float contactWarm = smoothstep(0.76, 0.95, uScrollProgress);

    // Crisp studio three-point key / fill / rim lighting for machined beveled edges
    vec3 keyDir = normalize(vec3(-0.62, 0.86, 0.58));
    vec3 fillDir = normalize(vec3(0.84, -0.22, 0.46));
    vec3 rimDir = normalize(vec3(0.14, 0.48, -0.86));

    float keyDiff = max(dot(N, keyDir), 0.0);
    float fillDiff = max(dot(N, fillDir), 0.0);

    vec3 H1 = normalize(keyDir + V);
    vec3 H2 = normalize(fillDir + V);
    vec3 H3 = normalize(rimDir + V);

    float specPow = mix(96.0, 38.0, workMatte);
    float specKey = pow(max(dot(N, H1), 0.0), specPow);
    float specBroad = pow(max(dot(N, H1), 0.0), 16.0);
    float specFill = pow(max(dot(N, H2), 0.0), 42.0);
    float specRim = pow(max(dot(N, H3), 0.0), 26.0);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.0);
    float fresnelEdge = pow(1.0 - ndv, 5.2);

    // Subtle brushed-titanium studio softbox strip reflection
    float envBand = smoothstep(0.06, 0.66, R.y) * 0.46 + smoothstep(-0.35, 0.06, R.y) * 0.10;
    float sheenStreak = pow(max(0.0, 1.0 - abs(R.y - 0.24 + sin(R.x * 2.2 + uTime * 0.18) * 0.06)), 11.0);

    // Subtle machined micro-grain along titanium planes
    float microBrush = sin(vLocalPos.x * 48.0 + vLocalPos.y * 12.0) * 0.012;

    vec3 baseObsidian = mix(vec3(0.038, 0.040, 0.046), vec3(0.025, 0.026, 0.031), workMatte) + microBrush;
    vec3 warmStudio = vec3(0.96, 0.94, 0.89);
    vec3 coolSteel = vec3(0.66, 0.73, 0.85);
    vec3 moltenVermilion = vec3(1.0, 0.30, 0.11);

    float glossScale = mix(1.0, 0.55, workMatte);

    vec3 col = baseObsidian;
    col += warmStudio * (keyDiff * 0.16 + specBroad * 0.16 * glossScale + specKey * 0.92 * glossScale);
    col += coolSteel * (fillDiff * 0.08 + specFill * 0.26 * glossScale + envBand * 0.20 * glossScale);
    col += warmStudio * sheenStreak * 0.30 * glossScale;

    // Internal molten seam bounce light (strongest on inner faces near core (0,0,0))
    float distCenter = length(vLocalPos);
    vec3 radialDir = normalize(vLocalPos + vec3(0.0001));
    float inwardFace = clamp(-dot(normalize(vLocalNorm), radialDir) * 0.75 + 0.35, 0.0, 1.0);
    float coreProximity = 1.0 - smoothstep(0.28, 1.38, distCenter);
    float seamIntensity = coreProximity * inwardFace * (0.48 + contactWarm * 0.82 + workMatte * 0.22);

    vec3 edgeAccent = mix(uMoodColor, moltenVermilion, 0.42 + contactWarm * 0.55);
    col += edgeAccent * seamIntensity * 1.15;

    // Grazing titanium & mood rim highlights
    float velBoost = min(abs(uScrollVel) * 0.36, 0.44);
    col += mix(coolSteel, edgeAccent, 0.38 + uHoverActive * 0.38 + contactWarm * 0.45 + practiceNodes * 0.18)
      * fresnel * (0.40 + velBoost + contactWarm * 0.24);
    col += edgeAccent * (fresnelEdge * (0.48 + uHoverActive * 0.35 + contactWarm * 0.55) + specRim * (0.20 + contactWarm * 0.36));

    // Luminous ripple shockwave flash
    col += mix(warmStudio, moltenVermilion, 0.45) * vRippleGlow * 0.78;

    // Soft atmospheric depth recession while hovering desktop project preview plane
    col *= mix(1.0, 0.62, uHoverActive);

    // Filmic tone-curve compression
    col = col / (col + vec3(0.80));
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
