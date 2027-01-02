import * as THREE from 'three';

export interface V3SculptGeometrySet {
  centerpiece: THREE.BufferGeometry;
  flutedRing: THREE.BufferGeometry;
  facetedPrism: THREE.BufferGeometry;
  liquidPebble: THREE.BufferGeometry;
  twistedTorus: THREE.BufferGeometry;
  all: THREE.BufferGeometry[];
}

/**
 * Fluted architectural torus: modulates minor radius sinusoidally along the tube angle
 * so specular light-bar reflections dance across sculpted ribs as the ring tumbles.
 */
function createFlutedRingGeometry(isCoarse: boolean): THREE.BufferGeometry {
  const radialSegs = isCoarse ? 22 : 36;
  const tubularSegs = isCoarse ? 52 : 84;
  const geo = new THREE.TorusGeometry(0.46, 0.13, radialSegs, tubularSegs);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const center = new THREE.Vector3();
  const offset = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const majorAngle = Math.atan2(v.y, v.x);
    center.set(Math.cos(majorAngle) * 0.46, Math.sin(majorAngle) * 0.46, 0);
    offset.subVectors(v, center);
    const minorAngle = Math.atan2(
      offset.z,
      offset.x * Math.cos(majorAngle) + offset.y * Math.sin(majorAngle)
    );
    const flute = 1 + 0.12 * Math.cos(minorAngle * 8 + majorAngle * 3);
    offset.multiplyScalar(flute);
    pos.setXYZ(i, center.x + offset.x, center.y + offset.y, center.z + offset.z);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Organic tri-harmonic sculpted pebble (indexed smooth normals — zero polygonal faceting).
 */
function createLiquidPebbleGeometry(isCoarse: boolean): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.40, isCoarse ? 28 : 44, isCoarse ? 20 : 32);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / 0.40;
    const ny = v.y / 0.40;
    const nz = v.z / 0.40;
    const warp =
      1 +
      0.14 * Math.sin(nx * 2.5 + ny * 1.8) * Math.cos(nz * 2.3) +
      0.06 * Math.cos(ny * 3.6 - nz * 2.1);
    pos.setXYZ(i, v.x * warp * 0.94, v.y * warp * 1.18, v.z * warp * 0.92);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Smooth sculpted superellipsoid cushion / rounded crystal monolith (silky continuous curvature,
 * zero low-poly faceting — catches crisp sweeping studio light-bar reflections).
 */
function createFacetedPrismGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.42, 36, 26);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const signPow = (val: number, exp: number) => Math.sign(val) * Math.pow(Math.abs(val), exp);
  for (let i = 0; i < pos.count; i += 1) {
    v.fromBufferAttribute(pos, i).divideScalar(0.42);
    const sx = signPow(v.x, 0.68) * 0.40;
    const sy = signPow(v.y, 0.68) * 0.50;
    const sz = signPow(v.z, 0.68) * 0.32;
    pos.setXYZ(i, sx, sy, sz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Bespoke procedural sculptural geometry kit for Edition v3 (zero stock spheres/capsules).
 */
export function createV3SculptGeometries(isCoarse: boolean): V3SculptGeometrySet {
  const centerpiece = new THREE.TorusKnotGeometry(
    0.72,
    0.20,
    isCoarse ? 96 : 168,
    isCoarse ? 20 : 32,
    2,
    3
  );
  const twistedTorus = new THREE.TorusKnotGeometry(
    0.34,
    0.105,
    isCoarse ? 64 : 108,
    isCoarse ? 14 : 22,
    3,
    4
  );
  const flutedRing = createFlutedRingGeometry(isCoarse);
  const liquidPebble = createLiquidPebbleGeometry(isCoarse);
  const facetedPrism = createFacetedPrismGeometry();

  return {
    centerpiece,
    flutedRing,
    facetedPrism,
    liquidPebble,
    twistedTorus,
    all: [centerpiece, flutedRing, facetedPrism, liquidPebble, twistedTorus],
  };
}
