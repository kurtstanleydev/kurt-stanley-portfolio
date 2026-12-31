import type * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';

export interface WorldInputState {
  throttle: number; // -1..1
  steer: number; // -1..1 (positive = left, negative = right)
  boost: boolean;
  drift: boolean;
}

export interface CarPhysicsState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  heading: number; // radians, 0 = -Z (forward North)
  speed: number; // signed forward speed
  steerAngle: number;
  wheelSpin: number;
  pitch: number;
  roll: number;
  grounded: boolean;
  drifting: boolean;
  boosting: boolean;
  boostCharge: number; // 0..1
  braking: boolean;
  shake: number;
}

export interface StaticCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

export interface RampVolume {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  height: number;
  /** Direction of uphill climb: +1 = toward -Z (north), -1 = toward +Z (south) */
  climbNorth: boolean;
}

export interface BoostPad {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  dirX: number;
  dirZ: number;
  cooldown: number;
}

export interface KnockableBody {
  id: string;
  mesh: THREE.Object3D;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  radius: number;
  halfH: number;
  mass: number;
  awake: boolean;
}

export type WorldZoneKind = 'project' | 'email' | 'github' | 'linkedin' | 'lab';

export interface WorldZone {
  id: string;
  kind: WorldZoneKind;
  label: string;
  sublabel: string;
  x: number;
  z: number;
  radius: number;
  colorHex: string;
  project?: ProjectItem;
  href?: string;
  ringMesh?: THREE.Mesh;
}

export interface WorldMinimapBlip {
  id: string;
  x: number;
  z: number;
  kind: 'project' | 'contact' | 'ramp';
}

export interface WorldHudTelemetry {
  speedKmh: number;
  boostPct: number;
  carX: number;
  carZ: number;
  carHeading: number;
  knockedCount: number;
  activeZoneId: string | null;
}
