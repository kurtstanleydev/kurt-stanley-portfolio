export const BG_VS = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.999, 1.0);
}
`;

export const BG_FS = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform float u_time;
uniform float u_climax;
uniform float u_light;
uniform float u_mobile;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  float t = u_time * 0.16;

  float mist = noise(p * 2.1 + vec2(t, -t * 0.4)) * 0.55;
  if (u_mobile < 0.5) {
    mist += noise(p * 4.2 - vec2(t * 0.5, t)) * 0.3;
  }
  float beamA = exp(-abs(p.x * 0.62 - p.y * 0.88 - sin(t * 1.1) * 0.18) * 4.4) * (0.14 + u_climax * 0.28);
  float beamB = exp(-abs(p.x * 0.55 + p.y * 0.82 + cos(t * 0.8) * 0.22) * 5.2) * (0.11 + u_climax * 0.24);
  float horizon = exp(-abs(p.y) * 18.0) * (0.09 + u_climax * 0.42);

  float dist = length(p);
  float radial = exp(-dist * 1.55) * (0.18 + u_climax * 0.30);

  float energy = clamp((mist * 0.14 + beamA + beamB + radial + horizon) * (1.0 - smoothstep(0.55, 1.38, dist) * 0.52), 0.0, 1.0);

  vec3 darkBg = vec3(0.024, 0.024, 0.031);
  vec3 darkGlow = vec3(0.94, 0.95, 0.98);
  vec3 lightBg = vec3(0.988, 0.988, 0.984);
  vec3 lightGlow = vec3(0.12, 0.12, 0.15);

  vec3 col = mix(mix(darkBg, darkGlow, energy * 0.58), mix(lightBg, lightGlow, energy * 0.35), u_light);
  gl_FragColor = vec4(col, 1.0);
}
`;

export const PAGE_VS = `
attribute vec2 a_uv;
uniform mat4 u_vp;
uniform float u_flip;
uniform float u_pageW;
uniform float u_pageH;
uniform float u_zBase;

varying vec2 v_uv;
varying vec3 v_normal;
varying float v_curlShadow;
varying float v_isBack;

void main() {
  v_uv = vec2(a_uv.x, 1.0 - a_uv.y);
  float u = a_uv.x;
  float v = a_uv.y;

  float maxAngle = 3.04;
  float phase = clamp(u_flip * 1.25 - u * 0.25, 0.0, 1.0);
  float angle = phase * maxAngle;
  float bend = sin(u * 3.14159265) * sin(phase * 3.14159265) * 0.44;

  float xLocal = u * u_pageW;
  float yLocal = (v - 0.5) * u_pageH;

  float px = cos(angle) * xLocal;
  float pz = u_zBase + sin(angle) * xLocal + bend;
  float py = yLocal;

  vec3 n = normalize(vec3(-sin(angle), 0.0, cos(angle)));
  v_isBack = step(1.5708, angle);
  if (angle > 1.5708) n = -n;

  v_normal = n;
  v_curlShadow = 1.0 - 0.34 * sin(phase * 3.14159265) * (1.0 - u * 0.58);

  gl_Position = u_vp * vec4(px, py, pz, 1.0);
}
`;

export const PAGE_FS = `
precision mediump float;
varying vec2 v_uv;
varying vec3 v_normal;
varying float v_curlShadow;
varying float v_isBack;

uniform sampler2D u_tex;
uniform float u_alpha;
uniform float u_light;
uniform float u_isBase;

void main() {
  vec2 sampleUv = v_isBack > 0.5 ? vec2(1.0 - v_uv.x, v_uv.y) : v_uv;
  vec3 tex = texture2D(u_tex, sampleUv).rgb;
  float luma = dot(tex, vec3(0.299, 0.587, 0.114));
  vec3 graded = mix(vec3(luma), tex, 0.32);
  graded = clamp((graded - 0.44) * 1.28 + 0.48, 0.0, 1.0);

  vec2 g = abs(fract(v_uv * vec2(12.0, 8.0) - 0.5) - 0.5);
  float gridLine = 1.0 - smoothstep(0.0, 0.032, min(g.x, g.y));
  graded = mix(graded, vec3(1.0), gridLine * 0.10);

  float border = smoothstep(0.0, 0.015, v_uv.x) * smoothstep(0.0, 0.015, 1.0 - v_uv.x)
               * smoothstep(0.0, 0.02, v_uv.y) * smoothstep(0.0, 0.02, 1.0 - v_uv.y);
  float spineShade = mix(0.40, 1.0, smoothstep(0.0, 0.15, v_uv.x));

  vec3 N = normalize(v_normal);
  vec3 L = normalize(vec3(0.45, 0.65, 0.95));
  vec3 V = normalize(vec3(0.1, -0.2, 1.0));
  vec3 H = normalize(L + V);

  // Smooth coated-paper sheen as page curls under studio light
  float diff = max(dot(N, L), 0.20);
  float spec = pow(max(dot(N, H), 0.0), 28.0) * 0.48;

  vec3 col = graded * (0.45 + 0.68 * diff) * spineShade * v_curlShadow + vec3(spec);
  col = mix(vec3(0.92), col, border);
  if (u_isBase > 0.5) col *= 0.85;

  gl_FragColor = vec4(col, u_alpha);
}
`;

export const LETTER_VS = `
attribute vec3 a_pos;
attribute vec3 a_normal;
attribute vec2 a_uv;
attribute float a_face;
attribute float a_letter;

uniform mat4 u_vp;
uniform float u_scale;

varying vec3 v_worldPos;
varying vec3 v_normal;
varying vec2 v_uv;
varying float v_face;
varying float v_letter;

void main() {
  vec3 wp = a_pos * u_scale;
  v_worldPos = wp;
  v_normal = a_normal;
  v_uv = a_uv;
  v_face = a_face;
  v_letter = a_letter;
  gl_Position = u_vp * vec4(wp, 1.0);
}
`;

export const LETTER_FS = `
precision mediump float;
varying vec3 v_worldPos;
varying vec3 v_normal;
varying vec2 v_uv;
varying float v_face;
varying float v_letter;

uniform sampler2D u_tex0;
uniform sampler2D u_tex1;
uniform sampler2D u_tex2;
uniform sampler2D u_tex3;
uniform float u_solidMix;
uniform float u_alpha;
uniform vec3 u_camPos;
uniform float u_sweepX;
uniform float u_time;
uniform float u_light;
uniform float u_isFrame;

vec3 sampleLetterClip(float idx, vec2 uv) {
  float m = mod(floor(idx + 0.5), 4.0);
  // Subtle aspect-aware crop & kinetic Ken Burns drift per letter
  vec2 drift = vec2(sin(u_time * 0.7 + idx * 1.3) * 0.05, cos(u_time * 0.5 + idx) * 0.04);
  vec2 suv = clamp(vec2(0.18 + uv.x * 0.64, 0.08 + uv.y * 0.84) + drift, 0.004, 0.996);
  if (m < 0.5) return texture2D(u_tex0, suv).rgb;
  if (m < 1.5) return texture2D(u_tex1, suv).rgb;
  if (m < 2.5) return texture2D(u_tex2, suv).rgb;
  return texture2D(u_tex3, suv).rgb;
}

void main() {
  vec3 N = normalize(v_normal);
  vec3 V = normalize(u_camPos - v_worldPos);

  vec3 keyDir = normalize(vec3(-0.35, 0.64, 0.85));
  vec3 rimDir = normalize(vec3(0.76, -0.32, 0.56));
  vec3 sweepVec = vec3(u_sweepX, 1.3, 3.6) - v_worldPos;
  float sweepDist = length(sweepVec);
  vec3 sweepDir = sweepVec / max(sweepDist, 0.001);
  float sweepAtten = exp(-sweepDist * 0.22) * 1.65;

  float diffKey = max(dot(N, keyDir), 0.0);
  float diffRim = max(dot(N, rimDir), 0.0);
  float diffSweep = max(dot(N, sweepDir), 0.0) * sweepAtten;

  vec3 Hkey = normalize(keyDir + V);
  vec3 Hsweep = normalize(sweepDir + V);
  float specKey = pow(max(dot(N, Hkey), 0.0), 48.0);
  float specSweep = pow(max(dot(N, Hsweep), 0.0), 72.0) * sweepAtten * 1.75;
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

  vec3 footage = sampleLetterClip(v_letter, v_uv);
  footage = clamp((footage - 0.42) * 1.25 + 0.47, 0.0, 1.0);

  vec3 metalFront = mix(vec3(0.80, 0.82, 0.86), vec3(0.10, 0.10, 0.12), u_light);
  vec3 metalBevel = mix(vec3(1.0, 1.0, 1.0), vec3(0.28, 0.28, 0.32), u_light);
  vec3 metalSide = mix(vec3(0.11, 0.11, 0.14), vec3(0.45, 0.45, 0.50), u_light);
  // Smooth studio environment reflection band across milled titanium faces
  float envBand = exp(-pow((v_uv.y - 0.38) * 3.4, 2.0)) * 0.14;
  float sheenGrad = (0.5 - v_uv.y) * 0.12 + envBand;

  vec3 color;
  if (u_isFrame > 0.5) {
    vec3 base = mix(metalFront * 0.88, metalSide, step(1.5, v_face));
    color = base * (0.28 + 0.68 * diffKey + 0.40 * diffRim + diffSweep * 0.55)
          + vec3(specKey * 0.45 + specSweep * 0.85 + fresnel * 0.35);
  } else if (v_face < 0.5) {
    vec3 litFootage = footage * (0.76 + 0.34 * diffKey + diffSweep * 0.40) + vec3(specSweep * 0.55);
    vec3 litMetal = (metalFront + sheenGrad) * (0.56 + 0.42 * diffKey + diffSweep * 0.48)
                  + vec3(specKey * 0.35 + specSweep * 0.95);
    color = mix(litFootage, litMetal, u_solidMix);
  } else if (v_face < 1.5) {
    color = metalBevel * (0.42 + 0.72 * diffKey + 0.52 * diffRim + diffSweep * 0.85)
          + vec3(specKey * 0.90 + specSweep * 1.35 + fresnel * 0.65);
  } else {
    vec3 sideBase = mix(metalSide + footage * 0.20 * (1.0 - u_solidMix), metalSide, u_solidMix);
    color = sideBase * (0.24 + 0.80 * diffKey + 0.76 * diffRim + diffSweep * 0.68)
          + vec3(specKey * 0.40 + specSweep * 0.80 + fresnel * 0.58);
  }

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), u_alpha);
}
`;

export const PANEL_VS = `
attribute vec2 a_uv;
uniform mat4 u_vp;
uniform vec3 u_center;
uniform vec2 u_size;
uniform vec2 u_rot; // rotY, rotX

varying vec2 v_uv;

void main() {
  v_uv = vec2(a_uv.x, 1.0 - a_uv.y);
  vec3 p = vec3((a_uv.x - 0.5) * u_size.x, (a_uv.y - 0.5) * u_size.y, 0.0);

  float cy = cos(u_rot.x), sy = sin(u_rot.x);
  p = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

  float cx = cos(u_rot.y), sx = sin(u_rot.y);
  p = vec3(p.x, p.y * cx - p.z * sx, p.y * sx + p.z * cx);

  gl_Position = u_vp * vec4(p + u_center, 1.0);
}
`;

export const PANEL_FS = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform float u_alpha;

void main() {
  vec3 tex = texture2D(u_tex, v_uv).rgb;
  float luma = dot(tex, vec3(0.299, 0.587, 0.114));
  vec3 col = mix(vec3(luma), tex, 0.35);

  float edgeX = min(v_uv.x, 1.0 - v_uv.x);
  float edgeY = min(v_uv.y, 1.0 - v_uv.y);
  float border = 1.0 - smoothstep(0.0, 0.022, min(edgeX, edgeY));
  col = mix(col, vec3(1.0), border * 0.65);

  gl_FragColor = vec4(col, u_alpha * (0.42 + border * 0.38));
}
`;

export const DUST_VS = `
attribute vec3 a_pos;
attribute float a_size;
attribute float a_phase;

uniform mat4 u_vp;
uniform float u_time;
uniform float u_dpr;

varying float v_alpha;

void main() {
  vec3 pos = a_pos;
  pos.x += sin(u_time * 0.45 + a_phase) * 0.35;
  pos.y += cos(u_time * 0.38 + a_phase * 1.3) * 0.25;
  vec4 clip = u_vp * vec4(pos, 1.0);
  gl_Position = clip;
  float depthScale = clamp(12.0 / max(clip.w, 1.0), 0.5, 3.2);
  gl_PointSize = a_size * depthScale * u_dpr;
  v_alpha = 0.24 + 0.30 * sin(u_time * 1.6 + a_phase);
}
`;

export const DUST_FS = `
precision mediump float;
varying float v_alpha;
uniform float u_fade;
uniform float u_light;

void main() {
  float d = length(gl_PointCoord - 0.5);
  float soft = smoothstep(0.5, 0.08, d);
  vec3 col = mix(vec3(0.95, 0.96, 1.0), vec3(0.1, 0.1, 0.12), u_light);
  gl_FragColor = vec4(col, soft * v_alpha * u_fade);
}
`;

export const POST_VS = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const POST_FS = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_scene;
uniform vec2 u_texel;
uniform float u_time;
uniform float u_bloom;
uniform float u_light;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 brightPass(vec3 c) {
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  return c * smoothstep(0.84, 1.0, l);
}

void main() {
  vec2 centered = v_uv - 0.5;
  float dist = length(centered);

  // Subtle lens edge dispersion (sub-pixel at edges, zero double-vision)
  vec2 ca = centered * dist * u_texel * 0.85;
  vec3 base = vec3(
    texture2D(u_scene, v_uv + ca).r,
    texture2D(u_scene, v_uv).g,
    texture2D(u_scene, v_uv - ca).b
  );

  // Tight, smooth radial optical bloom (zero stepped ghost copies)
  vec3 glow = vec3(0.0);
  if (u_light < 0.5) {
    vec2 r1 = u_texel * 1.6;
    vec2 r2 = u_texel * 3.4;
    glow += brightPass(texture2D(u_scene, v_uv + vec2(-r1.x, 0.0)).rgb) * 0.18;
    glow += brightPass(texture2D(u_scene, v_uv + vec2( r1.x, 0.0)).rgb) * 0.18;
    glow += brightPass(texture2D(u_scene, v_uv + vec2(0.0, -r1.y)).rgb) * 0.18;
    glow += brightPass(texture2D(u_scene, v_uv + vec2(0.0,  r1.y)).rgb) * 0.18;
    glow += brightPass(texture2D(u_scene, v_uv + vec2(-r2.x, -r2.y)).rgb) * 0.11;
    glow += brightPass(texture2D(u_scene, v_uv + vec2( r2.x, -r2.y)).rgb) * 0.11;
    glow += brightPass(texture2D(u_scene, v_uv + vec2(-r2.x,  r2.y)).rgb) * 0.11;
    glow += brightPass(texture2D(u_scene, v_uv + vec2( r2.x,  r2.y)).rgb) * 0.11;
    glow *= 0.36 * u_bloom;
  }

  vec3 col = base + glow;

  // Soft 35mm cinema grain & optical vignette
  float grain = (hash(v_uv * 1024.0 + fract(u_time) * 97.0) - 0.5) * 0.028;
  float vig = 1.0 - smoothstep(0.45, 0.98, dist) * (u_light > 0.5 ? 0.12 : 0.32);
  col = clamp(col * vig + grain, 0.0, 1.0);

  gl_FragColor = vec4(col, 1.0);
}
`;

export function compileProgram(
  gl: WebGLRenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const vs = gl.createShader(gl.VERTEX_SHADER);
  const fs = gl.createShader(gl.FRAGMENT_SHADER);
  if (!vs || !fs) return null;
  gl.shaderSource(vs, vsSrc);
  gl.compileShader(vs);
  if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.shaderSource(fs, fsSrc);
  gl.compileShader(fs);
  if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export function createPlaceholderTexture(gl: WebGLRenderingContext, dark: boolean): WebGLTexture {
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  const v = dark ? 28 : 225;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([v, v, v + 4, 255]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return tex;
}
