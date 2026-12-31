import type * as THREE from 'three';
import type { ProjectItem } from '../../../data/portfolio';

export type WorldCameraMode = 'isometric' | 'chase' | 'overview';

export type WorldDistrictId = 'spawn' | 'projects' | 'stunt' | 'contact';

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
  suspensionY: number;
  suspensionVel: number;
  grounded: boolean;
  drifting: boolean;
  boosting: boolean;
  reversing: boolean;
  boostCharge: number; // 0..1
  braking: boolean;
  shake: number;
  airtime: number;
  driftDistance: number;
}

/** Oriented bounding box collider in XZ plane (supports rotated billboards & pylons) */
export interface StaticCollider {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
  cosY: number;
  sinY: number;
}

export interface RampVolume {
  x: number;
  z: number;
  halfW: number;
  halfL: number;
  height: number;
  /** Direction of uphill climb: true = toward -Z (north), false = toward +Z (south) */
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

export type KnockableGroup = 'letter' | 'pin' | 'pyramid' | 'cone';

export interface KnockableBody {
  id: string;
  group: KnockableGroup;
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
  beaconMesh?: THREE.Mesh;
}

export interface WorldMinimapBlip {
  id: string;
  label: string;
  x: number;
  z: number;
  kind: 'project' | 'contact' | 'ramp' | 'totem';
  colorHex?: string;
}

export interface WorldWaypoint {
  id: string;
  label: string;
  x: number;
  z: number;
  colorHex: string;
}

export interface WorldEventNotice {
  id: number;
  kicker: string;
  detail: string;
}

export interface WorldHudTelemetry {
  speedKmh: number;
  boostPct: number;
  carX: number;
  carZ: number;
  carHeading: number;
  knockedCount: number;
  discoveredProjects: number;
  totalProjects: number;
  activeZoneId: string | null;
}
