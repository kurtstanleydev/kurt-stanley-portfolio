export interface ExtrudedMeshData {
  // Interleaved per vertex (10 floats):
  // px, py, pz, nx, ny, nz, u, v, faceType (0=front, 1=bevel, 2=side), letterIndex
  vertices: Float32Array;
  vertexCount: number;
  width: number;
  height: number;
}

type Pt2 = [number, number];

interface ContourGlyph {
  width: number;
  outer: Pt2[];
  holes?: Pt2[][];
  frontTris?: [Pt2, Pt2, Pt2][];
}

function arcPts(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  steps: number
): Pt2[] {
  const out: Pt2[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return out;
}

// Smooth curved monumental condensed glyphs (zero internal seams, silky rounded bowls on U/R/S)
function buildGlyphMap(): Record<string, ContourGlyph> {
  // U: smooth rounded bottom outer & inner U-bowl (CCW)
  const uOuter: Pt2[] = [
    [0, 1],
    [0, 0.24],
    ...arcPts(0.35, 0.24, 0.35, 0.24, Math.PI, 2 * Math.PI, 8),
    [0.70, 1],
    [0.47, 1],
    [0.47, 0.26],
    ...arcPts(0.35, 0.26, 0.12, 0.09, 2 * Math.PI, Math.PI, 6),
    [0.23, 1],
  ];

  // S: smooth curved top/bottom S-bends (strictly simple CCW contour, zero self-intersection)
  const sOuter: Pt2[] = [
    [0.0, 0.0],
    [0.54, 0.0],
    ...arcPts(0.54, 0.16, 0.16, 0.16, -Math.PI * 0.5, 0, 5),
    [0.70, 0.44],
    ...arcPts(0.54, 0.44, 0.16, 0.15, 0, Math.PI * 0.5, 5),
    [0.24, 0.59],
    [0.24, 0.78],
    [0.70, 0.78],
    [0.70, 1.0],
    [0.16, 1.0],
    ...arcPts(0.16, 0.84, 0.16, 0.16, Math.PI * 0.5, Math.PI, 5),
    [0.0, 0.55],
    ...arcPts(0.16, 0.55, 0.16, 0.15, Math.PI, Math.PI * 1.5, 5),
    [0.46, 0.40],
    [0.46, 0.22],
    [0.0, 0.22],
  ];

  // R: smooth rounded upper bowl outer & hole
  const rBowlOuter = arcPts(0.45, 0.72, 0.25, 0.28, -Math.PI * 0.38, Math.PI * 0.5, 6);
  const rOuter: Pt2[] = [
    [0, 0],
    [0.24, 0],
    [0.24, 0.42],
    [0.37, 0.42],
    [0.48, 0],
    [0.72, 0],
    [0.57, 0.45],
    ...rBowlOuter,
    [0, 1],
  ];
  const rHole: Pt2[] = [
    [0.24, 0.79],
    [0.43, 0.79],
    [0.48, 0.74],
    [0.48, 0.65],
    [0.43, 0.60],
    [0.24, 0.60],
  ];
  // Clean non-overlapping front triangles for R (connecting stem, outer bowl, and hole)
  const rTris: [Pt2, Pt2, Pt2][] = [
    [[0, 0], [0.24, 0], [0.24, 1]],
    [[0, 0], [0.24, 1], [0, 1]],
    [[0.24, 0.79], [0.45, 1.0], [0.24, 1]],
    [[0.24, 0.79], [0.43, 0.79], [0.45, 1.0]],
    [[0.24, 0.42], [0.57, 0.45], [0.43, 0.60]],
    [[0.24, 0.42], [0.43, 0.60], [0.24, 0.60]],
    [[0.37, 0.42], [0.48, 0], [0.72, 0]],
    [[0.37, 0.42], [0.72, 0], [0.57, 0.45]],
  ];
  // Fan triangles around the curved bowl between rBowlOuter and inner hole edge
  const rInnerRim: Pt2[] = [[0.43, 0.60], [0.48, 0.65], [0.48, 0.74], [0.43, 0.79]];
  rTris.push([[0.57, 0.45], rBowlOuter[0], rInnerRim[0]]);
  for (let i = 0; i < rBowlOuter.length - 1; i++) {
    const a = rBowlOuter[i];
    const b = rBowlOuter[i + 1];
    const idx0 = Math.min(rInnerRim.length - 1, Math.floor((i / (rBowlOuter.length - 1)) * (rInnerRim.length - 1)));
    const idx1 = Math.min(rInnerRim.length - 1, Math.floor(((i + 1) / (rBowlOuter.length - 1)) * (rInnerRim.length - 1)));
    rTris.push([a, b, rInnerRim[idx0]]);
    if (idx1 !== idx0) {
      rTris.push([b, rInnerRim[idx1], rInnerRim[idx0]]);
    }
  }

  return {
    K: {
      width: 0.72,
      outer: [
        [0, 0], [0.24, 0], [0.24, 0.42], [0.47, 0], [0.72, 0],
        [0.42, 0.52], [0.72, 1], [0.47, 1], [0.24, 0.60], [0.24, 1], [0, 1],
      ],
    },
    U: { width: 0.70, outer: uOuter },
    R: { width: 0.72, outer: rOuter, holes: [rHole], frontTris: rTris },
    T: {
      width: 0.68,
      outer: [
        [0.22, 0], [0.46, 0], [0.46, 0.76], [0.68, 0.76], [0.68, 1],
        [0, 1], [0, 0.76], [0.22, 0.76],
      ],
    },
    S: { width: 0.70, outer: sOuter },
    A: {
      width: 0.76,
      outer: [
        [0, 0], [0.23, 0], [0.28, 0.24], [0.48, 0.24], [0.53, 0], [0.76, 0],
        [0.50, 1], [0.26, 1],
      ],
      holes: [[[0.38, 0.72], [0.44, 0.43], [0.32, 0.43]]],
      frontTris: [
        [[0, 0], [0.23, 0], [0.32, 0.43]],
        [[0, 0], [0.32, 0.43], [0.26, 1]],
        [[0.53, 0], [0.76, 0], [0.50, 1]],
        [[0.53, 0], [0.50, 1], [0.44, 0.43]],
        [[0.26, 1], [0.32, 0.43], [0.38, 0.72]],
        [[0.26, 1], [0.38, 0.72], [0.50, 1]],
        [[0.50, 1], [0.38, 0.72], [0.44, 0.43]],
        [[0.28, 0.24], [0.48, 0.24], [0.44, 0.43]],
        [[0.28, 0.24], [0.44, 0.43], [0.32, 0.43]],
      ],
    },
    N: {
      width: 0.74,
      outer: [
        [0, 0], [0.23, 0], [0.23, 0.56], [0.51, 0], [0.74, 0],
        [0.74, 1], [0.51, 1], [0.51, 0.44], [0.23, 1], [0, 1],
      ],
    },
    L: {
      width: 0.62,
      outer: [[0, 0], [0.62, 0], [0.62, 0.24], [0.24, 0.24], [0.24, 1], [0, 1]],
    },
    E: {
      width: 0.64,
      outer: [
        [0, 0], [0.64, 0], [0.64, 0.23], [0.24, 0.23], [0.24, 0.40],
        [0.56, 0.40], [0.56, 0.60], [0.24, 0.60], [0.24, 0.77],
        [0.64, 0.77], [0.64, 1], [0, 1],
      ],
    },
    Y: {
      width: 0.72,
      outer: [
        [0.24, 0], [0.48, 0], [0.48, 0.44], [0.72, 1], [0.48, 1],
        [0.36, 0.66], [0.24, 1], [0, 1], [0.24, 0.44],
      ],
    },
    ' ': { width: 0.36, outer: [] },
  };
}

const GLYPHS = buildGlyphMap();

function cross2(a: Pt2, b: Pt2, c: Pt2): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

function pointInTri(p: Pt2, a: Pt2, b: Pt2, c: Pt2): boolean {
  return cross2(a, b, p) >= -1e-6 && cross2(b, c, p) >= -1e-6 && cross2(c, a, p) >= -1e-6;
}

function normalizeCCW(poly: Pt2[]): Pt2[] {
  const clean: Pt2[] = [];
  for (const p of poly) {
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 1e-4) {
      clean.push(p);
    }
  }
  if (clean.length > 2) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1e-4) {
      clean.pop();
    }
  }
  let signedArea2 = 0;
  for (let i = 0; i < clean.length; i++) {
    const a = clean[i];
    const b = clean[(i + 1) % clean.length];
    signedArea2 += a[0] * b[1] - b[0] * a[1];
  }
  return signedArea2 < 0 ? clean.reverse() : clean;
}

function triangulateSimpleCCW(poly: Pt2[]): [Pt2, Pt2, Pt2][] {
  const pts = normalizeCCW(poly);
  const tris: [Pt2, Pt2, Pt2][] = [];
  let guard = 0;

  while (pts.length > 3 && guard < 300) {
    guard++;
    let clipped = false;
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i - 1 + pts.length) % pts.length];
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      if (cross2(prev, curr, next) <= 1e-6) continue;

      let containsOther = false;
      for (let j = 0; j < pts.length; j++) {
        if (j === i || j === (i - 1 + pts.length) % pts.length || j === (i + 1) % pts.length) continue;
        if (pointInTri(pts[j], prev, curr, next)) {
          containsOther = true;
          break;
        }
      }
      if (!containsOther) {
        tris.push([prev, curr, next]);
        pts.splice(i, 1);
        clipped = true;
        break;
      }
    }
    if (!clipped) break;
  }

  if (pts.length === 3) tris.push([pts[0], pts[1], pts[2]]);
  return tris;
}

function pushV(
  buf: number[],
  p: [number, number, number],
  n: [number, number, number],
  uv: [number, number],
  face: number,
  letterIdx: number
) {
  buf.push(p[0], p[1], p[2], n[0], n[1], n[2], uv[0], uv[1], face, letterIdx);
}

function addTri(
  buf: number[],
  a: [number, number, number],
  b: [number, number, number],
  c: [number, number, number],
  n: [number, number, number],
  uvA: [number, number],
  uvB: [number, number],
  uvC: [number, number],
  face: number,
  letterIdx: number
) {
  pushV(buf, a, n, uvA, face, letterIdx);
  pushV(buf, b, n, uvB, face, letterIdx);
  pushV(buf, c, n, uvC, face, letterIdx);
}

function extrudeLoopEdges(
  buf: number[],
  loop: Pt2[],
  zFront: number,
  zBevel: number,
  zBack: number,
  bevelOutset: number,
  toUV: (x: number, y: number) => [number, number],
  letterIdx: number
) {
  const n = loop.length;
  // Precompute per-edge outward normals and mitered outer corner vertices (watertight, zero corner cracks)
  const edgeNormals: Pt2[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % n];
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const len = Math.hypot(ex, ey) || 1;
    edgeNormals[i] = [ey / len, -ex / len];
  }

  const miteredOut: Pt2[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const nPrev = edgeNormals[(i - 1 + n) % n];
    const nNext = edgeNormals[i];
    const mx = nPrev[0] + nNext[0];
    const my = nPrev[1] + nNext[1];
    const mLen = Math.hypot(mx, my);
    if (mLen > 0.001) {
      const ux = mx / mLen;
      const uy = my / mLen;
      const dot = Math.max(0.45, ux * nNext[0] + uy * nNext[1]);
      const dist = Math.min(bevelOutset * 1.8, bevelOutset / dot);
      miteredOut[i] = [loop[i][0] + ux * dist, loop[i][1] + uy * dist];
    } else {
      miteredOut[i] = [loop[i][0] + nNext[0] * bevelOutset, loop[i][1] + nNext[1] * bevelOutset];
    }
  }

  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const a = loop[i];
    const b = loop[next];
    const aOut = miteredOut[i];
    const bOut = miteredOut[next];
    const [nx, ny] = edgeNormals[i];

    const bLen = Math.hypot(nx, ny, 0.84);
    const nBevel: [number, number, number] = [nx / bLen, ny / bLen, 0.84 / bLen];

    const bv0: [number, number, number] = [a[0], a[1], zFront];
    const bv1: [number, number, number] = [aOut[0], aOut[1], zBevel];
    const bv2: [number, number, number] = [bOut[0], bOut[1], zBevel];
    const bv3: [number, number, number] = [b[0], b[1], zFront];

    addTri(buf, bv0, bv1, bv2, nBevel, toUV(bv0[0], bv0[1]), toUV(bv1[0], bv1[1]), toUV(bv2[0], bv2[1]), 1, letterIdx);
    addTri(buf, bv0, bv2, bv3, nBevel, toUV(bv0[0], bv0[1]), toUV(bv2[0], bv2[1]), toUV(bv3[0], bv3[1]), 1, letterIdx);

    const nSide: [number, number, number] = [nx, ny, 0];
    const sw0: [number, number, number] = [aOut[0], aOut[1], zBevel];
    const sw1: [number, number, number] = [aOut[0], aOut[1], zBack];
    const sw2: [number, number, number] = [bOut[0], bOut[1], zBack];
    const sw3: [number, number, number] = [bOut[0], bOut[1], zBevel];

    addTri(buf, sw0, sw1, sw2, nSide, toUV(sw0[0], sw0[1]), toUV(sw1[0], sw1[1]), toUV(sw2[0], sw2[1]), 2, letterIdx);
    addTri(buf, sw0, sw2, sw3, nSide, toUV(sw0[0], sw0[1]), toUV(sw2[0], sw2[1]), toUV(sw3[0], sw3[1]), 2, letterIdx);
  }
}

export function buildExtrudedWordmark(text: string): ExtrudedMeshData {
  const upper = text.trim().toUpperCase();
  const chars = upper.split('').filter((c) => Boolean(GLYPHS[c]));
  const scaleX = 1.24;
  const scaleY = 2.48;
  const gap = 0.15;
  const depth = 1.56; // Deeper cinema 3D extrusion!
  const bevelZ = 0.04;
  const bevelOut = 0.02;

  let rawWidth = 0;
  for (let i = 0; i < chars.length; i++) {
    rawWidth += GLYPHS[chars[i]].width * scaleX;
    if (i < chars.length - 1) rawWidth += gap;
  }

  const buf: number[] = [];
  let cursorX = -rawWidth * 0.5;
  const offsetY = -scaleY * 0.5;
  const zFront = depth * 0.5;
  const zBevel = zFront - bevelZ;
  const zBack = -depth * 0.5;

  const mapPt = (p: Pt2, ox: number): Pt2 => [ox + p[0] * scaleX, offsetY + p[1] * scaleY];
  let letterCounter = 0;

  for (let i = 0; i < chars.length; i++) {
    const g = GLYPHS[chars[i]];
    const glyphW = g.width * scaleX;
    // Aspect-correct per-letter local UV so projected footage/video is crisp & unstretched inside every letter!
    const toLocalUV = (x: number, y: number): [number, number] => [
      (x - cursorX) / Math.max(0.001, glyphW),
      1 - (y - offsetY) / scaleY,
    ];

    if (g.outer.length > 0) {
      const worldOuter = normalizeCCW(g.outer.map((p) => mapPt(p, cursorX)));
      const tris = g.frontTris
        ? g.frontTris.map(([a, b, c]) => [mapPt(a, cursorX), mapPt(b, cursorX), mapPt(c, cursorX)] as [Pt2, Pt2, Pt2])
        : triangulateSimpleCCW(worldOuter);

      for (const [a, b, c] of tris) {
        addTri(
          buf,
          [a[0], a[1], zFront],
          [b[0], b[1], zFront],
          [c[0], c[1], zFront],
          [0, 0, 1],
          toLocalUV(a[0], a[1]),
          toLocalUV(b[0], b[1]),
          toLocalUV(c[0], c[1]),
          0,
          letterCounter
        );
      }

      extrudeLoopEdges(buf, worldOuter, zFront, zBevel, zBack, bevelOut, toLocalUV, letterCounter);
      if (g.holes) {
        for (const hole of g.holes) {
          extrudeLoopEdges(buf, hole.map((p) => mapPt(p, cursorX)), zFront, zBevel, zBack, bevelOut, toLocalUV, letterCounter);
        }
      }
      letterCounter++;
    }
    cursorX += glyphW + gap;
  }

  return {
    vertices: new Float32Array(buf),
    vertexCount: buf.length / 10,
    width: rawWidth,
    height: scaleY,
  };
}

export function buildEnclosureFrame(innerWidth: number, innerHeight: number): ExtrudedMeshData {
  const padX = 0.54;
  const padY = 0.42;
  const bar = 0.11;
  const outerW = innerWidth + padX * 2;
  const outerH = innerHeight + padY * 2;
  const hw = outerW * 0.5;
  const hh = outerH * 0.5;
  const ihw = hw - bar;
  const ihh = hh - bar;
  const depth = 1.05;
  const zFront = depth * 0.5;
  const zBevel = zFront - 0.03;
  const zBack = -depth * 0.5;

  const toUV = (x: number, y: number): [number, number] => [
    (x + hw) / outerW,
    1 - (y + hh) / outerH,
  ];

  const outer: Pt2[] = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
  const hole: Pt2[] = [[-ihw, -ihh], [-ihw, ihh], [ihw, ihh], [ihw, -ihh]];

  const frontTris: [Pt2, Pt2, Pt2][] = [
    [[-hw, hh], [-ihw, ihh], [hw, hh]],
    [[hw, hh], [-ihw, ihh], [ihw, ihh]],
    [[hw, hh], [ihw, ihh], [hw, -hh]],
    [[hw, -hh], [ihw, ihh], [ihw, -ihh]],
    [[hw, -hh], [ihw, -ihh], [-hw, -hh]],
    [[-hw, -hh], [ihw, -ihh], [-ihw, -ihh]],
    [[-hw, -hh], [-ihw, -ihh], [-hw, hh]],
    [[-hw, hh], [-ihw, -ihh], [-ihw, ihh]],
  ];

  const buf: number[] = [];
  for (const [a, b, c] of frontTris) {
    addTri(
      buf,
      [a[0], a[1], zFront],
      [b[0], b[1], zFront],
      [c[0], c[1], zFront],
      [0, 0, 1],
      toUV(a[0], a[1]),
      toUV(b[0], b[1]),
      toUV(c[0], c[1]),
      0,
      0
    );
  }

  extrudeLoopEdges(buf, outer, zFront, zBevel, zBack, 0.014, toUV, 0);
  extrudeLoopEdges(buf, hole, zFront, zBevel, zBack, 0.014, toUV, 0);

  return {
    vertices: new Float32Array(buf),
    vertexCount: buf.length / 10,
    width: outerW,
    height: outerH,
  };
}
