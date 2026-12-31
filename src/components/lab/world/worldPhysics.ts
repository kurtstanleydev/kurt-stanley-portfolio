import type {
  BoostPad,
  CarPhysicsState,
  KnockableBody,
  RampVolume,
  StaticCollider,
  WorldInputState,
  WorldZone,
} from './worldTypes';

export const WORLD_HALF_EXTENT = 54;
const CAR_RADIUS = 1.28;
const GRAVITY = 34;

export interface PhysicsStepCallbacks {
  onKnock?: (intensity: number) => void;
  onBoostPad?: () => void;
  onLanding?: (intensity: number) => void;
}

export function createInitialCarState(): CarPhysicsState {
  return {
    x: 0,
    y: 0,
    z: 14,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    grounded: true,
    drifting: false,
    boosting: false,
    boostCharge: 1,
    braking: false,
    shake: 0,
  };
}

export function resetCarState(car: CarPhysicsState): void {
  car.x = 0;
  car.y = 0;
  car.z = 14;
  car.vx = 0;
  car.vy = 0;
  car.vz = 0;
  car.heading = 0;
  car.speed = 0;
  car.steerAngle = 0;
  car.pitch = 0;
  car.roll = 0;
  car.grounded = true;
  car.drifting = false;
  car.boosting = false;
  car.boostCharge = 1;
  car.braking = false;
  car.shake = 0;
}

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

function sampleGroundHeight(x: number, z: number, ramps: RampVolume[]): { y: number; slopePitch: number } {
  let maxY = 0;
  let slopePitch = 0;

  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    if (Math.abs(x - r.x) <= r.halfW && Math.abs(z - r.z) <= r.halfL) {
      // Normalized 0..1 along ramp climb direction
      const localZ = z - r.z; // -halfL (north) .. +halfL (south)
      const t = r.climbNorth
        ? (r.halfL - localZ) / (2 * r.halfL)
        : (localZ + r.halfL) / (2 * r.halfL);
      const clampedT = Math.max(0, Math.min(1, t));
      const h = clampedT * r.height;
      if (h > maxY) {
        maxY = h;
        const slope = Math.atan2(r.height, 2 * r.halfL);
        slopePitch = r.climbNorth ? slope : -slope;
      }
    }
  }

  return { y: maxY, slopePitch };
}

export function stepWorldPhysics(
  dt: number,
  car: CarPhysicsState,
  input: WorldInputState,
  colliders: StaticCollider[],
  ramps: RampVolume[],
  boostPads: BoostPad[],
  knockables: KnockableBody[],
  zones: WorldZone[],
  callbacks: PhysicsStepCallbacks
): { activeZone: WorldZone | null; knockedCount: number } {
  const fwdX = -Math.sin(car.heading);
  const fwdZ = -Math.cos(car.heading);
  const rightX = Math.cos(car.heading);
  const rightZ = -Math.sin(car.heading);

  const forwardSpeed = car.vx * fwdX + car.vz * fwdZ;
  const lateralSpeed = car.vx * rightX + car.vz * rightZ;

  // Boost charge logic
  const wantsBoost = input.boost && input.throttle >= -0.05 && car.boostCharge > 0.04;
  car.boosting = wantsBoost;
  if (wantsBoost) {
    car.boostCharge = Math.max(0, car.boostCharge - dt * 0.42);
  } else {
    car.boostCharge = Math.min(1, car.boostCharge + dt * 0.24);
  }

  car.drifting = input.drift && car.grounded && Math.abs(forwardSpeed) > 6.5;
  car.braking =
    (input.throttle < -0.1 && forwardSpeed > 1.2) ||
    (input.throttle > 0.1 && forwardSpeed < -1.2) ||
    car.drifting;

  // Longitudinal acceleration
  const maxForward = car.boosting ? 35 : 23.5;
  const maxReverse = 12;
  let accel = 0;
  if (car.grounded) {
    if (input.throttle > 0.02) {
      accel = input.throttle * (car.boosting ? 40 : 25);
    } else if (input.throttle < -0.02) {
      accel = input.throttle * (forwardSpeed > 0.8 ? 34 : 18);
    }
    if (car.boosting) {
      accel += 16;
    }
  }

  let nextFwd = forwardSpeed + accel * dt;
  const drag = Math.abs(input.throttle) < 0.02 && !car.boosting ? 3.2 : 0.85;
  if (car.grounded) {
    nextFwd *= Math.exp(-drag * dt);
  } else {
    nextFwd *= Math.exp(-0.18 * dt);
  }
  nextFwd = Math.max(-maxReverse, Math.min(maxForward, nextFwd));
  if (Math.abs(nextFwd) < 0.03 && Math.abs(input.throttle) < 0.02) {
    nextFwd = 0;
  }

  // Steering & lateral grip (drift loosens lateral grip cleanly)
  const targetSteer = input.steer * 0.52;
  car.steerAngle += (targetSteer - car.steerAngle) * Math.min(1, dt * 13);

  const speedFactor = Math.min(1, Math.abs(nextFwd) / 5.5);
  const reverseSign = nextFwd >= -0.2 ? 1 : -1;
  const turnAuthority = car.drifting ? 3.25 : 2.45;
  const highSpeedTaper = 1 / (1 + Math.abs(nextFwd) * 0.022);
  if (car.grounded) {
    car.heading +=
      car.steerAngle * turnAuthority * speedFactor * highSpeedTaper * reverseSign * dt;
  } else {
    car.heading += car.steerAngle * 0.55 * dt;
  }

  const lateralGrip = car.grounded ? (car.drifting ? 2.5 : 10.5) : 0.4;
  const nextLat = lateralSpeed * Math.exp(-lateralGrip * dt);

  const nFwdX = -Math.sin(car.heading);
  const nFwdZ = -Math.cos(car.heading);
  const nRightX = Math.cos(car.heading);
  const nRightZ = -Math.sin(car.heading);

  car.vx = nFwdX * nextFwd + nRightX * nextLat;
  car.vz = nFwdZ * nextFwd + nRightZ * nextLat;
  car.speed = nextFwd;

  // Boost pad impulse checks
  for (let i = 0; i < boostPads.length; i++) {
    const pad = boostPads[i];
    if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);
    if (
      car.grounded &&
      pad.cooldown === 0 &&
      Math.abs(car.x - pad.x) < pad.halfW + 0.6 &&
      Math.abs(car.z - pad.z) < pad.halfL + 0.6
    ) {
      car.vx += pad.dirX * 19;
      car.vz += pad.dirZ * 19;
      car.boostCharge = 1;
      car.shake = Math.max(car.shake, 0.35);
      pad.cooldown = 1.1;
      callbacks.onBoostPad?.();
    }
  }

  // Integrate horizontal position & keep inside proving ground perimeter
  const prevY = car.y;
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  if (car.x > WORLD_HALF_EXTENT) {
    car.x = WORLD_HALF_EXTENT;
    car.vx = -Math.abs(car.vx) * 0.42;
  } else if (car.x < -WORLD_HALF_EXTENT) {
    car.x = -WORLD_HALF_EXTENT;
    car.vx = Math.abs(car.vx) * 0.42;
  }
  if (car.z > WORLD_HALF_EXTENT) {
    car.z = WORLD_HALF_EXTENT;
    car.vz = -Math.abs(car.vz) * 0.42;
  } else if (car.z < -WORLD_HALF_EXTENT) {
    car.z = -WORLD_HALF_EXTENT;
    car.vz = Math.abs(car.vz) * 0.42;
  }

  // Static billboard/pillar AABB circle push-out
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const nearestX = Math.max(c.x - c.halfW, Math.min(car.x, c.x + c.halfW));
    const nearestZ = Math.max(c.z - c.halfD, Math.min(car.z, c.z + c.halfD));
    const dx = car.x - nearestX;
    const dz = car.z - nearestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < CAR_RADIUS * CAR_RADIUS) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = CAR_RADIUS - dist;
      car.x += nx * overlap;
      car.z += nz * overlap;
      const vn = car.vx * nx + car.vz * nz;
      if (vn < 0) {
        car.vx -= nx * vn * 1.38;
        car.vz -= nz * vn * 1.38;
        if (Math.abs(vn) > 4.5) {
          car.shake = Math.max(car.shake, Math.min(0.45, Math.abs(vn) * 0.025));
          callbacks.onKnock?.(Math.min(1, Math.abs(vn) / 18));
        }
      }
    }
  }

  // Vertical ramp & airborne physics
  const ground = sampleGroundHeight(car.x, car.z, ramps);
  const wasGrounded = car.grounded;
  if (wasGrounded && prevY > ground.y + 0.14 && Math.abs(car.speed) > 7) {
    // Launched off the top lip of a ramp!
    car.grounded = false;
    car.vy = Math.max(6.2, Math.abs(car.speed) * 0.36);
  }

  if (car.grounded) {
    car.y = ground.y;
    car.vy = 0;
  } else {
    car.vy -= GRAVITY * dt;
    car.y += car.vy * dt;
    if (car.y <= ground.y) {
      const impact = Math.abs(car.vy);
      car.y = ground.y;
      car.vy = 0;
      car.grounded = true;
      if (impact > 5.5) {
        car.shake = Math.max(car.shake, Math.min(0.5, impact * 0.03));
        callbacks.onLanding?.(Math.min(1, impact / 18));
      }
    }
  }

  // Suspension chassis pitch/roll & wheel spin
  car.wheelSpin += (nextFwd * dt) / 0.34;
  const accelPitch = -accel * 0.0022;
  const rampPitch = car.grounded ? ground.slopePitch : Math.max(-0.34, Math.min(0.34, car.vy * 0.026));
  const targetPitch = rampPitch + accelPitch;
  const targetRoll = -car.steerAngle * Math.min(1, Math.abs(nextFwd) / 14) * (car.drifting ? 0.24 : 0.14);
  car.pitch += (targetPitch - car.pitch) * Math.min(1, dt * 9.5);
  car.roll += (targetRoll - car.roll) * Math.min(1, dt * 9.5);
  car.shake = Math.max(0, car.shake - dt * 1.9);

  // Knockable dynamic letters, pins & cubes
  let knockedCount = 0;
  let maxKnockImpact = 0;
  const carSpeedMag = Math.hypot(car.vx, car.vz);

  for (let i = 0; i < knockables.length; i++) {
    const b = knockables[i];
    const dx = b.x - car.x;
    const dz = b.z - car.z;
    const minDist = CAR_RADIUS + b.radius;
    const distSq = dx * dx + dz * dz;

    if (distSq < minDist * minDist && Math.abs(b.y - car.y) < 1.8) {
      const dist = Math.sqrt(distSq) || 0.001;
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      b.x += nx * overlap * 1.1;
      b.z += nz * overlap * 1.1;

      const kick = Math.max(4.5, carSpeedMag * 1.18) / b.mass;
      b.vx += nx * kick + car.vx * 0.52;
      b.vz += nz * kick + car.vz * 0.52;
      b.vy = Math.max(b.vy, Math.min(11, 2.2 + carSpeedMag * 0.28));
      b.vrx += (Math.random() - 0.5) * kick * 0.85;
      b.vry += (Math.random() - 0.5) * kick * 0.95;
      b.vrz += (Math.random() - 0.5) * kick * 0.85;
      b.awake = true;

      // Tiny resistance feedback on the car
      car.vx *= 0.978;
      car.vz *= 0.978;
      maxKnockImpact = Math.max(maxKnockImpact, Math.min(1, carSpeedMag / 22));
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
          b.vy = -b.vy * 0.36;
          b.vx *= 0.82;
          b.vz *= 0.82;
          b.vrx *= 0.72;
          b.vry *= 0.75;
          b.vrz *= 0.72;
        } else {
          b.vy = 0;
          b.vx *= Math.exp(-5.4 * dt);
          b.vz *= Math.exp(-5.4 * dt);
          b.vrx *= Math.exp(-6.5 * dt);
          b.vry *= Math.exp(-5.0 * dt);
          b.vrz *= Math.exp(-6.5 * dt);
        }
      }

      // Keep inside world perimeter
      if (Math.abs(b.x) > WORLD_HALF_EXTENT - 1) {
        b.x = Math.sign(b.x) * (WORLD_HALF_EXTENT - 1);
        b.vx *= -0.45;
      }
      if (Math.abs(b.z) > WORLD_HALF_EXTENT - 1) {
        b.z = Math.sign(b.z) * (WORLD_HALF_EXTENT - 1);
        b.vz *= -0.45;
      }

      const movedDist = Math.hypot(b.x - b.homeX, b.z - b.homeZ);
      if (movedDist > 0.35) knockedCount += 1;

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

  // Block-to-block domino chain reaction for bowling pins & stacked monoliths
  for (let i = 0; i < knockables.length; i++) {
    const a = knockables[i];
    if (!a.awake) continue;
    const speedA = Math.hypot(a.vx, a.vz);
    if (speedA < 1.2) continue;
    for (let j = i + 1; j < knockables.length; j++) {
      const b = knockables[j];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const minD = a.radius + b.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && Math.abs(b.y - a.y) < 1.4) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        const overlap = (minD - d) * 0.5;
        a.x -= nx * overlap;
        a.z -= nz * overlap;
        b.x += nx * overlap;
        b.z += nz * overlap;
        b.vx += nx * speedA * 0.65;
        b.vz += nz * speedA * 0.65;
        b.vy = Math.max(b.vy, 1.8);
        b.vrx += (Math.random() - 0.5) * 4;
        b.vrz += (Math.random() - 0.5) * 4;
        b.awake = true;
        a.vx *= 0.62;
        a.vz *= 0.62;
      }
    }
  }

  if (maxKnockImpact > 0.05) {
    callbacks.onKnock?.(maxKnockImpact);
  }

  // Detect nearest interactive parking zone
  let activeZone: WorldZone | null = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < zones.length; i++) {
    const z = zones[i];
    const dSq = (car.x - z.x) ** 2 + (car.z - z.z) ** 2;
    if (dSq <= z.radius * z.radius && dSq < bestDistSq) {
      bestDistSq = dSq;
      activeZone = z;
    }
  }

  return { activeZone, knockedCount };
}
