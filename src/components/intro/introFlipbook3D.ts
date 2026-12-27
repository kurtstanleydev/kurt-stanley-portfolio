export interface PageGridMesh {
  vertices: Float32Array;
  vertexCount: number;
}

export function buildCurvedPageGrid(cols = 26, rows = 10): PageGridMesh {
  const buf: number[] = [];
  for (let r = 0; r < rows; r++) {
    const v0 = r / rows;
    const v1 = (r + 1) / rows;
    for (let c = 0; c < cols; c++) {
      const u0 = c / cols;
      const u1 = (c + 1) / cols;
      buf.push(u0, v0, u1, v0, u1, v1);
      buf.push(u0, v0, u1, v1, u0, v1);
    }
  }
  return {
    vertices: new Float32Array(buf),
    vertexCount: buf.length / 2,
  };
}

export interface FloatingPanelSpec {
  cx: number;
  cy: number;
  cz: number;
  w: number;
  h: number;
  rotY: number;
  rotX: number;
  texIdx: number;
  driftPhase: number;
}

/**
 * Generates 12 translucent 3D holographic UI/blueprint panels floating in depth space
 * around the towering 3D letter canyon (inspired by Marvel's floating storyboard sheets).
 */
export function buildFloatingPanels(wordWidth: number, textureCount: number): FloatingPanelSpec[] {
  const hw = wordWidth * 0.5;
  const presets: [number, number, number, number, number, number, number][] = [
    [-hw * 0.95, 1.55, 1.9, 1.75, 1.12, 0.28, -0.08],
    [-hw * 0.62, -1.55, 2.3, 1.65, 1.05, -0.22, 0.09],
    [-hw * 0.30, 1.72, -1.6, 2.10, 1.32, 0.16, -0.05],
    [-hw * 0.05, -1.68, 2.5, 1.70, 1.08, -0.26, 0.06],
    [hw * 0.22, 1.62, 2.1, 1.80, 1.14, 0.24, -0.07],
    [hw * 0.52, -1.52, -1.8, 2.15, 1.35, -0.18, 0.05],
    [hw * 0.78, 1.58, 2.4, 1.68, 1.06, 0.30, -0.08],
    [hw * 1.02, -1.42, 1.6, 1.85, 1.18, -0.25, 0.07],
    [-hw * 0.80, 0.25, -2.4, 2.35, 1.48, 0.14, 0.03],
    [hw * 0.02, 0.35, -2.6, 2.40, 1.50, -0.12, -0.04],
    [hw * 0.85, -0.20, -2.3, 2.30, 1.45, 0.18, 0.04],
    [hw * 0.42, 0.05, 3.2, 1.45, 0.92, -0.34, 0.06],
  ];

  const count = Math.max(1, textureCount);
  return presets.map(([cx, cy, cz, w, h, rotY, rotX], i) => ({
    cx,
    cy,
    cz,
    w,
    h,
    rotY,
    rotX,
    texIdx: i % count,
    driftPhase: i * 0.85,
  }));
}

export interface DustMoteBuffer {
  data: Float32Array;
  count: number;
}

export function buildCinemaDustMotes(count = 190): DustMoteBuffer {
  const data = new Float32Array(count * 5);
  for (let i = 0; i < count; i++) {
    const a = (i * 1.61803398875) % 1;
    const b = (i * 2.71828182846) % 1;
    const c = (i * 3.14159265359) % 1;
    data[i * 5 + 0] = (a - 0.5) * 19.0;
    data[i * 5 + 1] = (b - 0.5) * 8.0;
    data[i * 5 + 2] = (c - 0.35) * 10.0;
    data[i * 5 + 3] = 2.0 + (i % 4) * 1.45;
    data[i * 5 + 4] = i * 0.47;
  }
  return { data, count };
}
