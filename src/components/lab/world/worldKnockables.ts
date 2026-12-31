import type { CarPhysicsState, KnockableBody } from './worldTypes';

const CAR_RADIUS = 1.32;
const GRAVITY = 34;

export function resetKnockables(bodies: KnockableBody[]): void {
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    b.x = b.homeX;
    b.y = b.homeY;
    b.z = b.homeZ;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.rx = 0;
    b.ry = b.homeRotY;
    b.rz = 0;
    b.vrx = 0;
    b.vry = 0;
    b.vrz = 0;
    b.awake = false;
    b.mesh.position.set(b.x, b.y, b.z);
    b.mesh.rotation.set(0, b.ry, 0);
  }
}

/** Emits a physical radial shockwave around the rover, blasting nearby knockables outward */
export function applyShockwavePulse(
  car: CarPhysicsState,
  knockables: KnockableBody[]
): number {
  const radius = 14.5;
  let blasted = 0;
  car.suspensionVel = -2.1;
  car.shake = Math.max(car.shake, 0.34);

  for (let i = 0; i < knockables.length; i++) {
    const b = knockables[i];
    const dx = b.x - car.x;
    const dz = b.z - car.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01 && dist < radius) {
      const falloff = 1 - dist / radius;
      const nx = dx / dist;
      const nz = dz / dist;
      const impulse = (14 + falloff * 18) / b.mass;
      b.vx += nx * impulse;
      b.vz += nz * impulse;
      b.vy = Math.max(b.vy, 4.5 + falloff * 8.5);
      b.vrx += (Math.random() - 0.5) * 11 * falloff;
      b.vry += (Math.random() - 0.5) * 12 * falloff;
      b.vrz += (Math.random() - 0.5) * 11 * falloff;
      b.awake = true;
      blasted += 1;
    }
  }
  return blasted;
}

export function stepKnockableBodies(
  dt: number,
  car: CarPhysicsState,
  knockables: KnockableBody[],
  worldHalfExtent: number
): { knockedCount: number; knockedPins: number; maxImpact: number } {
  let knockedCount = 0;
  let knockedPins = 0;
  let maxImpact = 0;
  const carSpeedMag = Math.hypot(car.vx, car.vz);

  for (let i = 0; i < knockables.length; i++) {
    const b = knockables[i];
    const dx = b.x - car.x;
    const dz = b.z - car.z;
    const minDist = CAR_RADIUS + b.radius;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && Math.abs(b.y - car.y) < 1.9) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      b.x += nx * overlap * 1.1;
      b.z += nz * overlap * 1.1;

      const kick = Math.max(4.8, carSpeedMag * 1.2) / b.mass;
      b.vx += nx * kick + car.vx * 0.54;
      b.vz += nz * kick + car.vz * 0.54;
      b.vy = Math.max(b.vy, Math.min(12, 2.4 + carSpeedMag * 0.3));
      b.vrx += (Math.random() - 0.5) * kick * 0.85;
      b.vry += (Math.random() - 0.5) * kick * 0.95;
      b.vrz += (Math.random() - 0.5) * kick * 0.85;
      b.awake = true;

      car.vx *= 0.98;
      car.vz *= 0.98;
      maxImpact = Math.max(maxImpact, Math.min(1, carSpeedMag / 22));
    }

    if (b.awake) {
      b.vy -= GRAVITY * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.rx += b.vrx * dt;
      b.ry += b.vry * dt;
      b.rz += b.vrz * dt;

      if (b.y < b.halfH) {
        b.y = b.halfH;
        if (Math.abs(b.vy) > 1.8) {
          b.vy = -b.vy * 0.38;
          b.vx *= 0.83;
          b.vz *= 0.83;
          b.vrx *= 0.72;
          b.vry *= 0.75;
          b.vrz *= 0.72;
        } else {
          b.vy = 0;
          b.vx *= Math.exp(-5.2 * dt);
          b.vz *= Math.exp(-5.2 * dt);
          b.vrx *= Math.exp(-6.2 * dt);
          b.vry *= Math.exp(-4.8 * dt);
          b.vrz *= Math.exp(-6.2 * dt);
        }
      }

      if (Math.abs(b.x) > worldHalfExtent - 1) {
        b.x = Math.sign(b.x) * (worldHalfExtent - 1);
        b.vx *= -0.45;
      }
      if (Math.abs(b.z) > worldHalfExtent - 1) {
        b.z = Math.sign(b.z) * (worldHalfExtent - 1);
        b.vz *= -0.45;
      }

      if (Math.hypot(b.x - b.homeX, b.z - b.homeZ) > 0.38) {
        knockedCount += 1;
        if (b.group === 'pin') knockedPins += 1;
      }

      if (
        b.y <= b.halfH + 0.01 &&
        Math.hypot(b.vx, b.vz) < 0.06 &&
        Math.abs(b.vy) < 0.05 &&
        Math.hypot(b.vrx, b.vry, b.vrz) < 0.08
      ) {
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        b.vrx = 0;
        b.vry = 0;
        b.vrz = 0;
      }

      b.mesh.position.set(b.x, b.y, b.z);
      b.mesh.rotation.set(b.rx, b.ry, b.rz);
    }
  }

  // Domino chain-reaction collisions (bowling strikes & pyramid collapse)
  for (let i = 0; i < knockables.length; i++) {
    const a = knockables[i];
    if (!a.awake) continue;
    const speedA = Math.hypot(a.vx, a.vz);
    if (speedA < 1.1) continue;
    for (let j = 0; j < knockables.length; j++) {
      if (i === j) continue;
      const b = knockables[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minD = a.radius + b.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && Math.abs(b.y - a.y) < 1.55) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minD - d) * 0.5;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;
        b.vx += nx * speedA * 0.68;
        b.vz += nz * speedA * 0.68;
        b.vy = Math.max(b.vy, 2.0);
        b.vrx += (Math.random() - 0.5) * 4.5;
        b.vrz += (Math.random() - 0.5) * 4.5;
        b.awake = true;
        a.vx *= 0.66;
        a.vz *= 0.66;
      }
    }
  }

  return { knockedCount, knockedPins, maxImpact };
}
