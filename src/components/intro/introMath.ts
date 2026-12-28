export type Vec3 = [number, number, number];
export type Mat4 = Float32Array;

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - Math.pow(1 - c, 3);
}

export function easeInOutCubic(t: number): number {
  const c = clamp01(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function catmullRomVec3Into(out: Vec3, p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, t: number): void {
  out[0] = catmullRom(p0[0], p1[0], p2[0], p3[0], t);
  out[1] = catmullRom(p0[1], p1[1], p2[1], p3[1], t);
  out[2] = catmullRom(p0[2], p1[2], p2[2], p3[2], t);
}

export function mat4PerspectiveInto(
  out: Mat4,
  fovRad: number,
  aspect: number,
  near: number,
  far: number
): Mat4 {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1 / (near - far);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[14] = 2 * far * near * nf;
  return out;
}

export function mat4LookAtInto(out: Mat4, eye: Vec3, center: Vec3, up: Vec3): Mat4 {
  let zx = eye[0] - center[0];
  let zy = eye[1] - center[1];
  let zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len;
  zy /= len;
  zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len;
  xy /= len;
  xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;
  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;
  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

export function mat4MultiplyInto(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  for (let col = 0; col < 4; col++) {
    const b0 = b[col * 4];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    out[col * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[col * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[col * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[col * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

export interface CameraKeyframe {
  t: number;
  eye: Vec3;
  target: Vec3;
  roll?: number;
  fov?: number;
}

export interface CameraSample {
  eye: Vec3;
  target: Vec3;
  roll: number;
  fov: number;
}

/**
 * Zero-allocation C1-continuous Catmull-Rom 3D cinema camera spline sampler.
 * Uses linear parameter `local` across spline segments so velocity flows smoothly
 * without stop-and-go slowdowns at intermediate keyframes.
 */
export function sampleCameraTrackInto(
  out: CameraSample,
  keys: readonly CameraKeyframe[],
  timeSec: number
): CameraSample {
  const lastIdx = keys.length - 1;
  if (timeSec <= keys[0].t) {
    out.eye[0] = keys[0].eye[0];
    out.eye[1] = keys[0].eye[1];
    out.eye[2] = keys[0].eye[2];
    out.target[0] = keys[0].target[0];
    out.target[1] = keys[0].target[1];
    out.target[2] = keys[0].target[2];
    out.roll = keys[0].roll ?? 0;
    out.fov = keys[0].fov ?? 44;
    return out;
  }
  if (timeSec >= keys[lastIdx].t) {
    const k = keys[lastIdx];
    out.eye[0] = k.eye[0];
    out.eye[1] = k.eye[1];
    out.eye[2] = k.eye[2];
    out.target[0] = k.target[0];
    out.target[1] = k.target[1];
    out.target[2] = k.target[2];
    out.roll = k.roll ?? 0;
    out.fov = k.fov ?? 44;
    return out;
  }

  for (let i = 0; i < lastIdx; i++) {
    const k1 = keys[i];
    const k2 = keys[i + 1];
    if (timeSec >= k1.t && timeSec <= k2.t) {
      const k0 = keys[Math.max(0, i - 1)];
      const k3 = keys[Math.min(lastIdx, i + 2)];
      const local = (timeSec - k1.t) / Math.max(0.0001, k2.t - k1.t);
      catmullRomVec3Into(out.eye, k0.eye, k1.eye, k2.eye, k3.eye, local);
      catmullRomVec3Into(out.target, k0.target, k1.target, k2.target, k3.target, local);
      out.roll = catmullRom(k0.roll ?? 0, k1.roll ?? 0, k2.roll ?? 0, k3.roll ?? 0, local);
      out.fov = lerp(k1.fov ?? 44, k2.fov ?? 44, smoothstep(0, 1, local));
      return out;
    }
  }

  return out;
}
