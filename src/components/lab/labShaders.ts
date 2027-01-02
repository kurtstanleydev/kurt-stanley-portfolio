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
      rippleGlow = clamp(env * 1.45, 0.0, 1.0);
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
  uniform vec2 uPointer;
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

    float workMatte =
      smoothstep(0.14, 0.30, uScrollProgress) *
      (1.0 - smoothstep(0.50, 0.66, uScrollProgress));
    float practiceNodes =
      smoothstep(0.46, 0.64, uScrollProgress) *
      (1.0 - smoothstep(0.78, 0.92, uScrollProgress));
    float contactWarm = smoothstep(0.76, 0.95, uScrollProgress);

    // Interactive cursor-tracked key softbox + cool architectural fill + ember rim
    vec3 keyDir = normalize(vec3(-0.55 + uPointer.x * 0.55, 0.84 + uPointer.y * 0.4, 0.62));
    vec3 fillDir = normalize(vec3(0.86, -0.18, 0.48));
    vec3 rimDir = normalize(vec3(0.16, 0.52, -0.84));

    float keyDiff = max(dot(N, keyDir), 0.0);
    float fillDiff = max(dot(N, fillDir), 0.0);

    vec3 H1 = normalize(keyDir + V);
    vec3 H2 = normalize(fillDir + V);
    vec3 H3 = normalize(rimDir + V);

    float specPow = mix(140.0, 68.0, workMatte);
    float specKey = pow(max(dot(N, H1), 0.0), specPow);
    float specBroad = pow(max(dot(N, H1), 0.0), 26.0);
    float specFill = pow(max(dot(N, H2), 0.0), 58.0);
    float specRim = pow(max(dot(N, H3), 0.0), 34.0);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 4.2);
    float fresnelEdge = pow(1.0 - ndv, 6.2);

    // Tight razor-edge curvature highlight strictly along machined bevel corners
    vec3 dNdx = dFdx(N);
    vec3 dNdy = dFdy(N);
    float edgeCurvature = clamp(length(dNdx) + length(dNdy), 0.0, 1.0);
    float bevelGlint = smoothstep(0.24, 0.56, edgeCurvature);

    // Narrow studio softbox reflection slits (keeps flat obsidian faces deep & sculptural)
    float barTop = pow(max(0.0, 1.0 - abs(R.y - 0.54 + sin(R.x * 1.8 + uTime * 0.22) * 0.05)), 38.0);
    float barSide = pow(max(0.0, 1.0 - abs(R.x + 0.58 - uPointer.x * 0.22)), 42.0) * smoothstep(-0.3, 0.6, R.y);
    float envHorizon = smoothstep(0.15, 0.80, R.y) * 0.055;

    float microBrush = sin(vLocalPos.x * 58.0 + vLocalPos.y * 18.0) * 0.004;

    vec3 baseObsidian = mix(vec3(0.011, 0.012, 0.016), vec3(0.008, 0.009, 0.012), workMatte) + microBrush;
    vec3 warmStudio = vec3(0.96, 0.94, 0.90);
    vec3 coolSteel = vec3(0.62, 0.72, 0.88);
    vec3 moltenVermilion = vec3(1.0, 0.27, 0.07);

    float glossScale = mix(0.88, 0.55, workMatte);

    vec3 col = baseObsidian;
    col += warmStudio * (keyDiff * 0.042 + specBroad * 0.055 * glossScale + specKey * 0.82 * glossScale);
    col += coolSteel * (fillDiff * 0.025 + specFill * 0.16 * glossScale + envHorizon * glossScale);
    col += warmStudio * (barTop * 0.22 + barSide * 0.14) * glossScale;

    // Fine machined titanium bevel highlight
    col += mix(coolSteel, warmStudio, 0.5) * bevelGlint * (0.14 + specBroad * 0.28);

    // Internal molten reactor bounce light concentrated strictly inside inner cube crevices
    float distCenter = length(vLocalPos);
    vec3 radialDir = normalize(vLocalPos + vec3(0.0001));
    float inwardFace = smoothstep(-0.10, 0.68, -dot(normalize(vLocalNorm), radialDir));
    float coreProximity = 1.0 - smoothstep(0.22, 1.24, distCenter);
    float corePulse = 0.90 + 0.14 * sin(uTime * 2.4 - distCenter * 4.2);
    float seamIntensity = coreProximity * inwardFace * corePulse * (0.68 + contactWarm * 1.15 + workMatte * 0.55);

    vec3 edgeAccent = mix(uMoodColor, moltenVermilion, 0.52 + contactWarm * 0.48);
    col += edgeAccent * seamIntensity * 1.65;

    // Grazing obsidian rim + subtle molten edge glow (stays below bloom threshold except true hot seams)
    float velBoost = min(abs(uScrollVel) * 0.22, 0.32);
    col += mix(coolSteel, warmStudio, 0.35) * fresnel * (0.24 + velBoost);
    col += edgeAccent * (fresnelEdge * (0.48 + uHoverActive * 0.34 + contactWarm * 0.68 + practiceNodes * 0.28) + specRim * (0.22 + contactWarm * 0.42));

    // Luminous ripple shockwave flash
    col += mix(warmStudio, moltenVermilion, 0.55) * vRippleGlow * 1.35;

    // Soft depth recession while hovering desktop project preview plane
    col *= mix(1.0, 0.52, uHoverActive);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const CORE_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 pos = position;
    float pulse = sin(pos.x * 8.0 + uTime * 2.6) * cos(pos.y * 8.0 - uTime * 2.1) * sin(pos.z * 8.0 + uTime * 1.7);
    pos += normal * pulse * 0.022;
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vLocalPos = pos;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const CORE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uExposure;
  uniform vec3 uCoreColor;

  varying vec3 vNormalWorld;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.2);

    float vein = 0.5 + 0.5 * sin(vLocalPos.x * 18.0 + uTime * 3.0) * cos(vLocalPos.y * 16.0 - uTime * 2.4);
    vec3 amberHot = vec3(1.0, 0.52, 0.14);
    vec3 col = mix(uCoreColor * 1.35, amberHot * 1.85, pow(ndv, 2.0) * 0.55 + vein * 0.25);
    col += uCoreColor * rim * 1.85;

    float alpha = clamp((0.28 + uExposure * 0.65) * (0.52 + rim * 0.62), 0.0, 1.0);
    gl_FragColor = vec4(col, alpha);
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

    float waveX = sin(uv.y * 3.14159265);
    float waveY = sin(uv.x * 3.14159265);

    pos.x += waveX * uVelocity.x * 0.28;
    pos.y += waveY * uVelocity.y * 0.24;
    pos.z += (waveX * waveY) * (length(uVelocity) * 0.26 + 0.03 * sin(uTime * 1.6));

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
    if (dot(shift, shift) < 0.00000004) {
      return texture2D(tex, clamp(uv, 0.002, 0.998)).rgb;
    }
    float r = texture2D(tex, clamp(uv + shift, 0.002, 0.998)).r;
    float g = texture2D(tex, clamp(uv, 0.002, 0.998)).g;
    float b = texture2D(tex, clamp(uv - shift, 0.002, 0.998)).b;
    return vec3(r, g, b);
  }

  void main() {
    vec2 shift = uVelocity * 0.008;
    vec2 uvCur = coverUv(vUv, uCurrentAspect, uPlaneAspect);
    vec3 col = sampleWithSplit(uTexCurrent, uvCur, shift);
    if (uMix < 0.999) {
      vec2 uvPrev = coverUv(vUv, uPrevAspect, uPlaneAspect);
      vec3 colPrev = sampleWithSplit(uTexPrev, uvPrev, shift);
      col = mix(colPrev, col, smoothstep(0.0, 1.0, uMix));
    }

    float edgeX = min(vUv.x, 1.0 - vUv.x);
    float edgeY = min(vUv.y, 1.0 - vUv.y);
    float edge = min(edgeX, edgeY);
    float border = 1.0 - smoothstep(0.003, 0.009, edge);
    col = mix(col, vec3(0.95, 0.94, 0.91), border * 0.34);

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
  varying float vWarm;

  void main() {
    vec3 pos = position;
    pos.y += sin(uTime * 0.28 + aPhase) * 0.22;
    pos.x += cos(uTime * 0.20 + aPhase * 1.3) * 0.16;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;
    gl_PointSize = aScale * uPixelRatio * (22.0 / max(-mvPos.z, 1.2));
    vAlpha = smoothstep(14.0, 2.8, -mvPos.z) * 0.48;
    vWarm = step(4.6, mod(aPhase * 10.0, 6.2831));
  }
`;

export const DUST_FRAGMENT = /* glsl */ `
  varying float vAlpha;
  varying float vWarm;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    float alpha = (1.0 - smoothstep(0.14, 0.5, d)) * vAlpha;
    if (alpha < 0.01) discard;
    vec3 col = mix(vec3(0.94, 0.92, 0.88), vec3(1.0, 0.38, 0.16), vWarm * 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;
