import type {
  BoostPad,
  CarPhysicsState,
  KnockableBody,
  RampVolume,
  StaticCollider,
  WorldInputState,
  WorldZone,
} from './worldTypes';
import {
  applyShockwavePulse,
  resetKnockables,
  stepKnockableBodies,
} from './worldKnockables';

export { applyShockwavePulse, resetKnockables };

export const WORLD_HALF_EXTENT = 53.5;
const CAR_RADIUS = 1.32;
const GRAVITY = 34;

export interface PhysicsStepCallbacks {
  onKnock?: (intensity: number) => void;
  onBoostPad?: () => void;
  onLanding?: (intensity: number, airtimeSec: number) => void;
  onDriftComplete?: (meters: number) => void;
  onStrike?: () => void;
}

export function createInitialCarState(): CarPhysicsState {
  return {
    x: 0,
    y: 0,
    z: 14.5,
    vx: 0,
    vy: 0,
    vz: 0,
    heading: 0,
    speed: 0,
    steerAngle: 0,
    wheelSpin: 0,
    pitch: 0,
    roll: 0,
    suspensionY: 0,
    suspensionVel: 0,
    grounded: true,
    drifting: false,
    boosting: false,
    reversing: false,
    boostCharge: 1,
    braking: false,
    shake: 0,
    airtime: 0,
    driftDistance: 0,
  };
}

export function resetCarState(
  car: CarPhysicsState,
  x = 0,
  z = 14.5,
  heading = 0
): void {
  car.x = x;
  car.y = 0;
  car.z = z;
  car.vx = 0;
  car.vy = 0;
  car.vz = 0;
  car.heading = heading;
  car.speed = 0;
  car.steerAngle = 0;
  car.pitch = 0;
  car.roll = 0;
  car.suspensionY = 0;
  car.suspensionVel = 0;
  car.grounded = true;
  car.drifting = false;
  car.boosting = false;
  car.reversing = false;
  car.boostCharge = 1;
  car.braking = false;
  car.shake = 0;
  car.airtime = 0;
  car.driftDistance = 0;
}

function sampleGroundHeight(
  x: number,
  z: number,
  ramps: RampVolume[]
): { y: number; slopePitch: number } {
  let maxY = 0;
  let slopePitch = 0;

  for (let i = 0; i < ramps.length; i++) {
    const r = ramps[i];
    if (Math.abs(x - r.x) <= r.halfW && Math.abs(z - r.z) <= r.halfL) {
      const localZ = z - r.z;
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
  callbacks: PhysicsStepCallbacks,
  strikeAlreadyAwarded: { value: boolean }
): { activeZone: WorldZone | null; knockedCount: number } {
  const fwdX = -Math.sin(car.heading);
  const fwdZ = -Math.cos(car.heading);
  const rightX = Math.cos(car.heading);
  const rightZ = -Math.sin(car.heading);

  const forwardSpeed = car.vx * fwdX + car.vz * fwdZ;
  const lateralSpeed = car.vx * rightX + car.vz * rightZ;

  // Boost charge & throttle state
  const wantsBoost = input.boost && input.throttle >= -0.05 && car.boostCharge > 0.04;
  car.boosting = wantsBoost;
  car.boostCharge = wantsBoost
    ? Math.max(0, car.boostCharge - dt * 0.38)
    : Math.min(1, car.boostCharge + dt * 0.28);

  const wasDrifting = car.drifting;
  car.drifting = input.drift && car.grounded && Math.abs(forwardSpeed) > 6.0;
  car.reversing = forwardSpeed < -0.5;
  car.braking =
    (input.throttle < -0.1 && forwardSpeed > 1.0) ||
    (input.throttle > 0.1 && forwardSpeed < -1.0) ||
    car.drifting;

  if (car.drifting) {
    car.driftDistance += Math.hypot(car.vx, car.vz) * dt;
  } else if (wasDrifting) {
    if (car.driftDistance >= 14) {
      callbacks.onDriftComplete?.(Math.round(car.driftDistance));
    }
    car.driftDistance = 0;
  }

  // Longitudinal acceleration
  const maxForward = car.boosting ? 37 : 24.5;
  const maxReverse = 13;
  let accel = 0;
  if (car.grounded) {
    if (input.throttle > 0.02) accel = input.throttle * (car.boosting ? 42 : 27);
    else if (input.throttle < -0.02) accel = input.throttle * (forwardSpeed > 0.8 ? 36 : 19);
    if (car.boosting) accel += 17;
  }

  let nextFwd = forwardSpeed + accel * dt;
  const drag = Math.abs(input.throttle) < 0.02 && !car.boosting ? 3.1 : 0.82;
  nextFwd *= Math.exp(-(car.grounded ? drag : 0.16) * dt);
  nextFwd = Math.max(-maxReverse, Math.min(maxForward, nextFwd));
  if (Math.abs(nextFwd) < 0.03 && Math.abs(input.throttle) < 0.02) nextFwd = 0;

  // Responsive steering & drift lateral slip
  car.steerAngle += (input.steer * 0.54 - car.steerAngle) * Math.min(1, dt * 14);

  const speedFactor = Math.min(1, Math.abs(nextFwd) / 5.0);
  const reverseSign = nextFwd >= -0.2 ? 1 : -1;
  const turnAuthority = car.drifting ? 3.35 : 2.55;
  const highSpeedTaper = 1 / (1 + Math.abs(nextFwd) * 0.02);
  if (car.grounded) {
    car.heading +=
      car.steerAngle * turnAuthority * speedFactor * highSpeedTaper * reverseSign * dt;
  } else {
    car.heading += car.steerAngle * 0.65 * dt;
  }

  const lateralGrip = car.grounded ? (car.drifting ? 2.3 : 11.0) : 0.35;
  const nextLat = lateralSpeed * Math.exp(-lateralGrip * dt);

  const nFwdX = -Math.sin(car.heading);
  const nFwdZ = -Math.cos(car.heading);
  const nRightX = Math.cos(car.heading);
  const nRightZ = -Math.sin(car.heading);

  car.vx = nFwdX * nextFwd + nRightX * nextLat;
  car.vz = nFwdZ * nextFwd + nRightZ * nextLat;
  car.speed = nextFwd;

  // Boost pad impulse
  for (let i = 0; i < boostPads.length; i++) {
    const pad = boostPads[i];
    if (pad.cooldown > 0) pad.cooldown = Math.max(0, pad.cooldown - dt);
    if (
      car.grounded &&
      pad.cooldown === 0 &&
      Math.abs(car.x - pad.x) < pad.halfW + 0.6 &&
      Math.abs(car.z - pad.z) < pad.halfL + 0.6
    ) {
      car.vx += pad.dirX * 21;
      car.vz += pad.dirZ * 21;
      car.boostCharge = 1;
      car.shake = Math.max(car.shake, 0.36);
      pad.cooldown = 1.05;
      callbacks.onBoostPad?.();
    }
  }

  // Horizontal integration + perimeter containment
  const prevY = car.y;
  car.x += car.vx * dt;
  car.z += car.vz * dt;

  if (Math.abs(car.x) > WORLD_HALF_EXTENT) {
    car.x = Math.sign(car.x) * WORLD_HALF_EXTENT;
    car.vx = -Math.sign(car.x) * Math.abs(car.vx) * 0.44;
  }
  if (Math.abs(car.z) > WORLD_HALF_EXTENT) {
    car.z = Math.sign(car.z) * WORLD_HALF_EXTENT;
    car.vz = -Math.sign(car.z) * Math.abs(car.vz) * 0.44;
  }

  // True Oriented Bounding Box (OBB) static collisions
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const relX = car.x - c.x;
    const relZ = car.z - c.z;
    const localX = relX * c.cosY - relZ * c.sinY;
    const localZ = relX * c.sinY + relZ * c.cosY;
    const clampedX = Math.max(-c.halfW, Math.min(c.halfW, localX));
    const clampedZ = Math.max(-c.halfD, Math.min(c.halfD, localZ));
    const diffX = localX - clampedX;
    const diffZ = localZ - clampedZ;
    const distSq = diffX * diffX + diffZ * diffZ;

    if (distSq < CAR_RADIUS * CAR_RADIUS) {
      const dist = Math.sqrt(distSq) || 0.0001;
      const lnx = diffX / dist;
      const lnz = diffZ / dist;
      const wnx = lnx * c.cosY + lnz * c.sinY;
      const wnz = -lnx * c.sinY + lnz * c.cosY;
      const overlap = CAR_RADIUS - dist;
      car.x += wnx * overlap;
      car.z += wnz * overlap;

      const vn = car.vx * wnx + car.vz * wnz;
      if (vn < 0) {
        car.vx -= wnx * vn * 1.38;
        car.vz -= wnz * vn * 1.38;
        if (Math.abs(vn) > 4.2) {
          car.shake = Math.max(car.shake, Math.min(0.46, Math.abs(vn) * 0.025));
          callbacks.onKnock?.(Math.min(1, Math.abs(vn) / 18));
        }
      }
    }
  }

  // Ramp elevation, airborne jumps, and spring-damper landing suspension
  const ground = sampleGroundHeight(car.x, car.z, ramps);
  if (car.grounded && prevY > ground.y + 0.14 && Math.abs(car.speed) > 6.5) {
    car.grounded = false;
    car.vy = Math.max(6.8, Math.abs(car.speed) * 0.39);
    car.airtime = 0;
  }

  if (car.grounded) {
    car.y = ground.y;
    car.vy = 0;
  } else {
    car.airtime += dt;
    car.vy -= GRAVITY * dt;
    car.y += car.vy * dt;
    if (car.y <= ground.y) {
      const impact = Math.abs(car.vy);
      const flightSec = car.airtime;
      car.y = ground.y;
      car.vy = 0;
      car.grounded = true;
      car.airtime = 0;
      if (impact > 5.0) {
        car.suspensionVel -= Math.min(3.4, impact * 0.18);
        car.shake = Math.max(car.shake, Math.min(0.52, impact * 0.032));
        callbacks.onLanding?.(Math.min(1, impact / 18), flightSec);
      }
    }
  }

  // Spring-damper vertical suspension + pitch/roll
  const suspForce = -95 * car.suspensionY - 12 * car.suspensionVel;
  car.suspensionVel += suspForce * dt;
  car.suspensionY = Math.max(-0.18, Math.min(0.14, car.suspensionY + car.suspensionVel * dt));

  car.wheelSpin += (nextFwd * dt) / 0.36;
  const accelPitch = -accel * 0.0021;
  const rampPitch = car.grounded
    ? ground.slopePitch
    : Math.max(-0.36, Math.min(0.36, car.vy * 0.025));
  const targetRoll =
    -car.steerAngle * Math.min(1, Math.abs(nextFwd) / 14) * (car.drifting ? 0.25 : 0.14);
  car.pitch += (rampPitch + accelPitch - car.pitch) * Math.min(1, dt * 9.5);
  car.roll += (targetRoll - car.roll) * Math.min(1, dt * 9.5);
  car.shake = Math.max(0, car.shake - dt * 1.9);

  // Knockables + bowling strike detection
  const { knockedCount, knockedPins, maxImpact } = stepKnockableBodies(
    dt,
    car,
    knockables,
    WORLD_HALF_EXTENT
  );
  if (knockedPins >= 9 && !strikeAlreadyAwarded.value) {
    strikeAlreadyAwarded.value = true;
    callbacks.onStrike?.();
  }
  if (maxImpact > 0.05) {
    callbacks.onKnock?.(maxImpact);
  }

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
