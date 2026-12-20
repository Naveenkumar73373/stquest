import * as THREE from 'three';
import { CollisionWorld } from '../physics/collisions';
import { getGroundHeight } from '../world/terrain';
import { buildRoundedHighwayLane } from '../world/placementValidator';

export interface VehicleEntity {
  id: string;
  name: string;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  position: THREE.Vector3;
  yaw: number;
  speed: number;
  isAutonomous: boolean;
  brakingForPlayer: boolean;
  brakingForObstacle: boolean;
  routeProgress: number;
  /** Arc-length distance in meters along the validated highway loop */
  routeDist: number;
  hornCooldown: number;
  headlightL: THREE.SpotLight;
  headlightR: THREE.SpotLight;
}

interface LanePolyline {
  points: Array<{ x: number; z: number }>;
  cumLen: number[];
  totalLen: number;
}

function buildArcLengthLoop(points: Array<{ x: number; z: number }>): LanePolyline {
  const cumLen: number[] = [0];
  let total = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    total += Math.hypot(b.x - a.x, b.z - a.z);
    cumLen.push(total);
  }
  return { points, cumLen, totalLen: total };
}

function sampleLaneLoop(loop: LanePolyline, dist: number): { x: number; z: number; yaw: number } {
  const n = loop.points.length;
  const d = ((dist % loop.totalLen) + loop.totalLen) % loop.totalLen;
  // Binary search segment containing arc length d
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (loop.cumLen[mid + 1] <= d) lo = mid + 1;
    else hi = mid;
  }
  const a = loop.points[lo];
  const b = loop.points[(lo + 1) % n];
  const segLen = Math.max(0.0001, loop.cumLen[lo + 1] - loop.cumLen[lo]);
  const t = (d - loop.cumLen[lo]) / segLen;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    yaw: Math.atan2(b.x - a.x, b.z - a.z),
  };
}

/** Exact right-hand driving lane on the outer asphalt highway with smooth rounded corner fillets */
export const VALIDATED_HIGHWAY_POINTS = buildRoundedHighwayLane(1.65, 1.85, 6);
const HIGHWAY_POLY = buildArcLengthLoop(VALIDATED_HIGHWAY_POINTS);

function roadSurfaceHeight(x: number, z: number): number {
  const g = getGroundHeight(x, z);
  // Outer highway asphalt plane sits at y = 0.1; clamp tires flush onto asphalt
  return Math.max(g, 0.1);
}

export class VehicleSystem {
  public playerRover: VehicleEntity;
  public traffic: VehicleEntity[] = [];

  constructor(scene: THREE.Scene) {
    // Player-drivable Armored Survival Rover parked on gravel apron beside Ranger Vehicle Bay
    this.playerRover = this.buildVehicleMesh('rover-player', 'Survival Rover', 0x4b5c49, 0xe8b96a, false);
    const rx = -43.2;
    const rz = 46.5;
    this.playerRover.position.set(rx, getGroundHeight(rx, rz), rz);
    this.playerRover.yaw = 0; // Facing south toward Valley Perimeter Road
    this.playerRover.group.position.copy(this.playerRover.position);
    this.playerRover.group.rotation.y = this.playerRover.yaw;
    scene.add(this.playerRover.group);

    // Two autonomous patrolling transport vehicles driving strictly inside the highway right-hand lane
    const t1 = this.buildVehicleMesh('traffic-1', 'Autonomous Hauler 01', 0x384359, 0xa78adb, true);
    t1.routeProgress = 0.08;
    t1.routeDist = t1.routeProgress * HIGHWAY_POLY.totalLen;
    const s1 = sampleLaneLoop(HIGHWAY_POLY, t1.routeDist);
    t1.position.set(s1.x, roadSurfaceHeight(s1.x, s1.z), s1.z);
    t1.yaw = s1.yaw;
    t1.group.position.copy(t1.position);
    t1.group.rotation.y = t1.yaw;
    scene.add(t1.group);
    this.traffic.push(t1);

    const t2 = this.buildVehicleMesh('traffic-2', 'Autonomous Hauler 02', 0x4f3535, 0xff9b45, true);
    t2.routeProgress = 0.56;
    t2.routeDist = t2.routeProgress * HIGHWAY_POLY.totalLen;
    const s2 = sampleLaneLoop(HIGHWAY_POLY, t2.routeDist);
    t2.position.set(s2.x, roadSurfaceHeight(s2.x, s2.z), s2.z);
    t2.yaw = s2.yaw;
    t2.group.position.copy(t2.position);
    t2.group.rotation.y = t2.yaw;
    scene.add(t2.group);
    this.traffic.push(t2);
  }

  private buildVehicleMesh(
    id: string,
    name: string,
    bodyHex: number,
    stripeHex: number,
    isAutonomous: boolean,
  ): VehicleEntity {
    const group = new THREE.Group();
    const chassisMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.58 });
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0x1c2230, roughness: 0.25, metalness: 0.78 });
    const stripeMat = new THREE.MeshStandardMaterial({
      color: stripeHex,
      emissive: stripeHex,
      emissiveIntensity: 0.25,
      roughness: 0.4,
    });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.9 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0c8 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.92, 4.4), chassisMat);
    chassis.position.y = 0.88;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.78, 2.2), cabinMat);
    cabin.position.set(0, 1.68, -0.25);
    cabin.castShadow = true;
    group.add(cabin);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.16, 4.2), stripeMat);
    stripe.position.y = 1.05;
    group.add(stripe);

    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.34, 0.42), cabinMat);
    bumper.position.set(0, 0.62, 2.25);
    group.add(bumper);

    // Headlights & red rear taillights
    for (const side of [-1, 1]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.1), lampMat);
      lamp.position.set(side * 0.72, 0.96, 2.22);
      group.add(lamp);

      const tail = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.16, 0.08),
        new THREE.MeshBasicMaterial({ color: 0xff4242 }),
      );
      tail.position.set(side * 0.72, 0.96, -2.22);
      group.add(tail);
    }
    const headlightL = new THREE.SpotLight(0xfff0c8, 0, 28, Math.PI / 5, 0.55, 1.4);
    headlightL.position.set(-0.72, 0.96, 2.25);
    const tL = new THREE.Object3D();
    tL.position.set(-0.72, 0.5, 12);
    group.add(headlightL, tL);
    headlightL.target = tL;

    const headlightR = new THREE.SpotLight(0xfff0c8, 0, 28, Math.PI / 5, 0.55, 1.4);
    headlightR.position.set(0.72, 0.96, 2.25);
    const tR = new THREE.Object3D();
    tR.position.set(0.72, 0.5, 12);
    group.add(headlightR, tR);
    headlightR.target = tR;

    // 4 spinning tires flush with local y = 0
    const wheels: THREE.Mesh[] = [];
    const wGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.36, 14);
    wGeo.rotateZ(Math.PI / 2);
    for (const side of [-1, 1]) {
      for (const zOff of [1.38, -1.38]) {
        const w = new THREE.Mesh(wGeo, wheelMat);
        w.position.set(side * 1.15, 0.48, zOff);
        w.castShadow = true;
        group.add(w);
        wheels.push(w);
      }
    }

    return {
      id,
      name,
      group,
      wheels,
      position: new THREE.Vector3(),
      yaw: 0,
      speed: 0,
      isAutonomous,
      brakingForPlayer: false,
      brakingForObstacle: false,
      routeProgress: 0,
      routeDist: 0,
      hornCooldown: 0,
      headlightL,
      headlightR,
    };
  }

  private alignChassisSlope(v: VehicleEntity, x: number, z: number, yaw: number, dt: number, onHighway: boolean) {
    const sampleH = onHighway ? roadSurfaceHeight : getGroundHeight;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    const hFront = sampleH(x + fx * 1.4, z + fz * 1.4);
    const hBack = sampleH(x - fx * 1.4, z - fz * 1.4);
    const hRight = sampleH(x + rx * 1.1, z + rz * 1.1);
    const hLeft = sampleH(x - rx * 1.1, z - rz * 1.1);
    const targetPitch = -Math.atan2(hFront - hBack, 2.8);
    const targetRoll = Math.atan2(hRight - hLeft, 2.2);
    v.group.rotation.order = 'YXZ';
    v.group.rotation.y = yaw;
    v.group.rotation.x = THREE.MathUtils.damp(v.group.rotation.x, THREE.MathUtils.clamp(targetPitch, -0.32, 0.32), 8, dt);
    v.group.rotation.z = THREE.MathUtils.damp(v.group.rotation.z, THREE.MathUtils.clamp(targetRoll, -0.22, 0.22), 8, dt);
  }

  summonRoverNear(x: number, z: number, yaw: number) {
    const tx = x + Math.sin(yaw) * 4.5;
    const tz = z + Math.cos(yaw) * 4.5;
    this.playerRover.position.set(tx, getGroundHeight(tx, tz), tz);
    this.playerRover.yaw = yaw;
    this.playerRover.speed = 0;
    this.playerRover.group.position.copy(this.playerRover.position);
    this.playerRover.group.rotation.set(0, yaw, 0);
  }

  updatePlayerRover(params: {
    dt: number;
    throttle: number;
    steer: number;
    driving: boolean;
    nightFactor: number;
    collisions: CollisionWorld;
  }) {
    const { dt, throttle, steer, driving, nightFactor, collisions } = params;
    const v = this.playerRover;

    if (driving) {
      const accel = throttle > 0 ? 18 : throttle < 0 ? 12 : 0;
      if (throttle !== 0) {
        v.speed += throttle * accel * dt;
      } else {
        v.speed *= Math.exp(-3.4 * dt);
      }
      v.speed = THREE.MathUtils.clamp(v.speed, -9, 20);
      if (Math.abs(v.speed) > 0.35) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.yaw += steer * dirSign * 2.1 * dt * Math.min(1, Math.abs(v.speed) / 5);
      }
      // Substep motion to prevent tunneling through thin fences or walls at top speed
      const steps = 2;
      const subDt = dt / steps;
      for (let s = 0; s < steps; s += 1) {
        v.position.x += Math.sin(v.yaw) * v.speed * subDt;
        v.position.z += Math.cos(v.yaw) * v.speed * subDt;
        if (collisions.resolveCircle(v.position, 1.95, v.position.y)) {
          v.speed *= -0.18;
        }
        // Solid rover vs autonomous hauler collision
        for (const t of this.traffic) {
          const dx = v.position.x - t.position.x;
          const dz = v.position.z - t.position.z;
          const minD = 3.8;
          const dSq = dx * dx + dz * dz;
          if (dSq < minD * minD && dSq > 0.0001) {
            const d = Math.sqrt(dSq);
            const push = minD - d;
            v.position.x += (dx / d) * push;
            v.position.z += (dz / d) * push;
            v.speed *= -0.12;
          }
        }
      }
      // Clamp rover cleanly inside playable boundary
      const rFromOrigin = Math.hypot(v.position.x, v.position.z);
      if (rFromOrigin > 118) {
        v.position.x = (v.position.x / rFromOrigin) * 118;
        v.position.z = (v.position.z / rFromOrigin) * 118;
        v.speed = 0;
      }
      v.position.y = getGroundHeight(v.position.x, v.position.z);
    } else {
      v.speed *= Math.exp(-5 * dt);
    }

    v.group.position.copy(v.position);
    this.alignChassisSlope(v, v.position.x, v.position.z, v.yaw, dt, false);
    v.wheels.forEach((w) => {
      w.rotation.x += v.speed * dt * 1.9;
    });
    const lampIntensity = driving || nightFactor > 0.35 ? 6.0 : 0;
    v.headlightL.intensity = lampIntensity;
    v.headlightR.intensity = lampIntensity;
  }

  /**
   * Probes forward along the autonomous vehicle's lane for static world obstacles (buildings,
   * closed highway gates, rocks), the player rover, and other autonomous haulers.
   */
  private detectObstacleAhead(
    v: VehicleEntity,
    collisions?: CollisionWorld,
  ): { blocked: boolean; distance: number } {
    const probes = [4.0, 6.8, 9.8];
    const fwdX = Math.sin(v.yaw);
    const fwdZ = Math.cos(v.yaw);

    for (const d of probes) {
      const px = v.position.x + fwdX * d;
      const pz = v.position.z + fwdZ * d;

      // Check solid world colliders (including closed ROUTE_GATES, buildings, rocks)
      if (collisions) {
        const test = { x: px, z: pz };
        if (collisions.resolveCircle(test, 1.55, v.position.y + 0.5)) {
          return { blocked: true, distance: d };
        }
      }

      // Check other vehicles (parked/driven player rover + fellow traffic haulers)
      for (const other of [this.playerRover, ...this.traffic]) {
        if (other.id === v.id) continue;
        if (Math.hypot(other.position.x - px, other.position.z - pz) < 3.4) {
          return { blocked: true, distance: d };
        }
      }
    }
    return { blocked: false, distance: 999 };
  }

  updateTraffic(params: {
    dt: number;
    playerPos: THREE.Vector3;
    isDriving: boolean;
    nightFactor: number;
    collisions?: CollisionWorld;
    onHorn: () => void;
    onCollidePlayer: (damage: number, knockX: number, knockZ: number, source: string) => void;
  }) {
    const { dt, playerPos, isDriving, nightFactor, collisions, onHorn, onCollidePlayer } = params;

    for (const v of this.traffic) {
      v.hornCooldown = Math.max(0, v.hornCooldown - dt);
      const fwdX = Math.sin(v.yaw);
      const fwdZ = Math.cos(v.yaw);
      const dxP = playerPos.x - v.position.x;
      const dzP = playerPos.z - v.position.z;
      const distP = Math.hypot(dxP, dzP);
      const dotFwd = (dxP * fwdX + dzP * fwdZ) / Math.max(0.01, distP);

      // Detect walking player ahead
      const playerAhead = !isDriving && distP < 12.5 && dotFwd > 0.62;
      // Detect closed road gates, buildings, or other vehicles ahead
      const obs = this.detectObstacleAhead(v, collisions);
      v.brakingForPlayer = playerAhead;
      v.brakingForObstacle = obs.blocked;

      if ((playerAhead || (obs.blocked && obs.distance < 8.5)) && v.hornCooldown <= 0) {
        v.hornCooldown = 2.8;
        onHorn();
      }

      // Compute smooth target speed: full stop when blocked by gate/vehicle or very close to player
      let targetSpeed = 8.8;
      if (obs.blocked) {
        targetSpeed = obs.distance <= 6.8 ? 0 : 2.2;
      }
      if (playerAhead) {
        targetSpeed = Math.min(targetSpeed, distP <= 6.2 ? 0 : 2.0);
      }

      v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, targetSpeed < v.speed ? 6.0 : 2.2, dt);
      if (targetSpeed === 0 && v.speed < 0.08) v.speed = 0;

      // Advance strictly along arc-length parameterized asphalt lane loop
      const nextDist = (v.routeDist + v.speed * dt) % HIGHWAY_POLY.totalLen;
      const sample = sampleLaneLoop(HIGHWAY_POLY, nextDist);

      // Extra hard safety guard: never step into an enabled solid obstacle collider
      let canAdvance = true;
      if (collisions && v.speed > 0.01) {
        const probe = { x: sample.x, z: sample.z };
        if (collisions.resolveCircle(probe, 1.75, v.position.y + 0.5)) {
          canAdvance = false;
          v.speed = 0;
        }
      }

      if (canAdvance) {
        v.routeDist = nextDist;
        v.routeProgress = v.routeDist / HIGHWAY_POLY.totalLen;
        v.position.set(sample.x, roadSurfaceHeight(sample.x, sample.z), sample.z);
        v.yaw = sample.yaw;
      }

      v.group.position.copy(v.position);
      this.alignChassisSlope(v, v.position.x, v.position.z, v.yaw, dt, true);
      v.wheels.forEach((w) => {
        w.rotation.x += v.speed * dt * 1.9;
      });
      v.headlightL.intensity = nightFactor > 0.25 ? 6 : 1.5;
      v.headlightR.intensity = nightFactor > 0.25 ? 6 : 1.5;

      // Solid physical collision + knockback + health damage if moving fast
      if (!isDriving && distP < 2.65) {
        const pushX = dxP / Math.max(0.01, distP);
        const pushZ = dzP / Math.max(0.01, distP);
        if (v.speed > 1.2) {
          onCollidePlayer(
            v.speed > 5 ? 18 : 9,
            pushX * 14 + fwdX * 6,
            pushZ * 14 + fwdZ * 6,
            v.name,
          );
        }
      }
    }
  }

  /** Prevents the walking player from clipping through parked rover or autonomous vehicles */
  resolvePlayerVsVehicles(playerPos: { x: number; z: number }, isDriving: boolean) {
    if (isDriving) return;
    const all = [this.playerRover, ...this.traffic];
    for (const v of all) {
      const dx = playerPos.x - v.position.x;
      const dz = playerPos.z - v.position.z;
      const minD = 2.35;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        const push = minD - d;
        playerPos.x += (dx / d) * push;
        playerPos.z += (dz / d) * push;
      }
    }
  }
}
