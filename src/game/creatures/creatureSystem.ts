import * as THREE from 'three';
import { CollisionWorld } from '../physics/collisions';
import { getGroundHeight, WATER_BASE_LEVEL } from '../world/terrain';

export type CreatureKind = 'stalker' | 'hunter' | 'territorial' | 'night' | 'experimental';

export type CreatureState =
  | 'idle'
  | 'patrol'
  | 'detect'
  | 'investigate'
  | 'chase'
  | 'attack'
  | 'recover'
  | 'retreat';

export interface ActiveCreature {
  id: string;
  name: string;
  kind: CreatureKind;
  group: THREE.Group;
  legs: THREE.Object3D[];
  tail: THREE.Object3D | null;
  position: THREE.Vector3;
  yaw: number;
  homePos: THREE.Vector3;
  lastSeenPos: THREE.Vector3;
  patrolAngle: number;
  speed: number;
  detectionRadius: number;
  state: CreatureState;
  stateTimer: number;
  attackDidHit: boolean;
  stunTimer: number;
  gaitWeight: number;
  gaitCycle: number;
  eyeMat: THREE.MeshBasicMaterial;
  phase: number;
}

/** Shortest-angle interpolation avoiding 360-degree spin flips across -PI/+PI */
function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * Authoritative 8-state finite-state machine for all creatures:
 * IDLE -> PATROL -> DETECT -> INVESTIGATE -> CHASE -> ATTACK -> RECOVER -> RETREAT
 * Guarantees smooth ground contact, wrapped yaw turning, zero spinning/jitter, and idle pose blending.
 */
export class CreatureSystem {
  public creatures: ActiveCreature[] = [];

  constructor(scene: THREE.Scene) {
    const specs: Array<{
      id: string;
      name: string;
      kind: CreatureKind;
      x: number;
      z: number;
      det: number;
      spd: number;
      bodyHex: number;
      eyeHex: number;
    }> = [
      { id: 'cr-stalker-1', name: 'Forest Stalker', kind: 'stalker', x: -78, z: 32, det: 18, spd: 3.7, bodyHex: 0x262430, eyeHex: 0xffa645 },
      { id: 'cr-hunter-1', name: 'Heavy Predator', kind: 'hunter', x: -76, z: 66, det: 17, spd: 4.3, bodyHex: 0x3b1f29, eyeHex: 0xff4c58 },
      { id: 'cr-terr-1', name: 'Cave Crawler', kind: 'territorial', x: 76, z: 34, det: 14, spd: 3.0, bodyHex: 0x312c27, eyeHex: 0xffc652 },
      { id: 'cr-hunter-2', name: 'Rogue Security Bot', kind: 'experimental', x: -78, z: -38, det: 17, spd: 4.1, bodyHex: 0x1d233a, eyeHex: 0xb185ff },
      { id: 'cr-night-1', name: 'Mutated Night Stag', kind: 'night', x: 42, z: -72, det: 20, spd: 4.7, bodyHex: 0x1c172a, eyeHex: 0xff4785 },
      { id: 'cr-terr-2', name: 'Relay Stalker', kind: 'stalker', x: 78, z: -54, det: 18, spd: 3.5, bodyHex: 0x222938, eyeHex: 0xa78adb },
    ];

    specs.forEach((s, idx) => {
      const eyeMat = new THREE.MeshBasicMaterial({ color: s.eyeHex });
      const { group, legs, tail } = this.buildCreatureMesh(s.kind, s.bodyHex, eyeMat);
      const gy = Math.max(WATER_BASE_LEVEL + 0.1, getGroundHeight(s.x, s.z));
      const pos = new THREE.Vector3(s.x, gy, s.z);
      group.position.copy(pos);
      scene.add(group);

      this.creatures.push({
        id: s.id,
        name: s.name,
        kind: s.kind,
        group,
        legs,
        tail,
        position: pos,
        yaw: idx * 1.1,
        homePos: pos.clone(),
        lastSeenPos: pos.clone(),
        patrolAngle: idx * 1.4,
        speed: s.spd,
        detectionRadius: s.det,
        state: 'patrol',
        stateTimer: 1.5,
        attackDidHit: false,
        stunTimer: 0,
        gaitWeight: 0,
        gaitCycle: idx * 1.7,
        eyeMat,
        phase: idx * 1.7,
      });
    });
  }

  private buildCreatureMesh(
    kind: CreatureKind,
    bodyHex: number,
    eyeMat: THREE.MeshBasicMaterial,
  ): { group: THREE.Group; legs: THREE.Object3D[]; tail: THREE.Object3D | null } {
    const group = new THREE.Group();
    const legs: THREE.Object3D[] = [];
    let tail: THREE.Object3D | null = null;

    const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.65, metalness: 0.22 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x15171e, roughness: 0.42, metalness: 0.58 });
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xded9cf, roughness: 0.5 });

    if (kind === 'experimental') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), armorMat);
      core.scale.set(1.0, 0.78, 1.28);
      core.position.y = 1.45;
      core.castShadow = true;
      group.add(core);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), eyeMat);
      eye.position.set(0, 1.42, 0.75);
      group.add(eye);

      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.06, 8, 24), bodyMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.45;
      group.add(ring);

      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.1, 6), armorMat);
        arm.rotation.x = Math.PI / 2.2;
        arm.position.set(side * 0.78, 1.18, 0.45);
        group.add(arm);
        legs.push(arm);
      }
      return { group, legs, tail: null };
    }

    if (kind === 'territorial') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.75, 14, 10), bodyMat);
      shell.scale.set(1.15, 0.55, 1.45);
      shell.position.y = 0.58;
      shell.castShadow = true;
      group.add(shell);

      const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), armorMat);
      ridge.scale.set(1.0, 0.7, 1.4);
      ridge.position.set(0, 0.82, -0.1);
      group.add(ridge);

      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), eyeMat);
        eye.position.set(side * 0.24, 0.65, 0.92);
        group.add(eye);
        const fang = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.35, 6), toothMat);
        fang.rotation.x = Math.PI / 2;
        fang.position.set(side * 0.18, 0.45, 1.12);
        group.add(fang);
        for (let l = -1; l <= 1; l += 1) {
          const legPivot = new THREE.Group();
          legPivot.position.set(side * 0.7, 0.55, l * 0.46);
          const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.65, 4, 8), armorMat);
          limb.rotation.z = side * 0.65;
          limb.position.set(side * 0.24, -0.22, 0);
          legPivot.add(limb);
          group.add(legPivot);
          legs.push(legPivot);
        }
      }
      return { group, legs, tail: null };
    }

    const isHeavy = kind === 'hunter';
    const isStag = kind === 'night';
    const scale = isHeavy ? 1.28 : isStag ? 1.12 : 1.0;

    const ribcage = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.34 * scale, 0.62 * scale, 6, 12),
      bodyMat,
    );
    ribcage.rotation.x = Math.PI / 2;
    ribcage.scale.set(isHeavy ? 1.2 : 0.9, 1.0, 1.05);
    ribcage.position.set(0, 0.88 * scale, 0.16 * scale);
    ribcage.castShadow = true;
    group.add(ribcage);

    const flank = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.28 * scale, 0.45 * scale, 6, 10),
      bodyMat,
    );
    flank.rotation.x = Math.PI / 2;
    flank.position.set(0, 0.82 * scale, -0.45 * scale);
    flank.castShadow = true;
    group.add(flank);

    if (isHeavy) {
      for (let i = 0; i < 3; i += 1) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.48, 6), armorMat);
        sp.position.set(0, 1.32 * scale, (0.35 - i * 0.36) * scale);
        sp.rotation.x = -0.3;
        group.add(sp);
      }
    }

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.19 * scale, 0.36 * scale, 5, 10), bodyMat);
    neck.position.set(0, (isStag ? 1.25 : 1.02) * scale, 0.68 * scale);
    neck.rotation.x = isStag ? 0.35 : 0.85;
    group.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.23 * scale, 12, 10), armorMat);
    head.scale.set(0.9, 0.88, 1.32);
    head.position.set(0, (isStag ? 1.52 : 1.08) * scale, 0.95 * scale);
    head.castShadow = true;
    group.add(head);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scale, 0.42 * scale, 8), bodyMat);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, (isStag ? 1.44 : 1.02) * scale, 1.28 * scale);
    group.add(snout);

    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 8, 8), eyeMat);
      eye.position.set(side * 0.13 * scale, (isStag ? 1.56 : 1.13) * scale, 1.12 * scale);
      group.add(eye);

      if (isHeavy) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.56 * scale, 7), toothMat);
        horn.position.set(side * 0.22 * scale, 1.38 * scale, 0.92 * scale);
        horn.rotation.set(0.55, 0, side * -0.45);
        group.add(horn);
      } else if (isStag) {
        const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.95, 6), toothMat);
        antler.position.set(side * 0.26, 1.98, 0.88);
        antler.rotation.z = side * -0.45;
        group.add(antler);
        const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.032, 0.52, 5), eyeMat);
        branch.position.set(side * 0.42, 2.22, 0.92);
        branch.rotation.z = side * 0.2;
        group.add(branch);
      } else {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.24, 5), bodyMat);
        ear.position.set(side * 0.13, 1.28, 0.88);
        group.add(ear);
      }

      for (const front of [1, -1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(side * 0.28 * scale, 0.72 * scale, front * 0.46 * scale);
        const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * scale, 0.48 * scale, 5, 8), bodyMat);
        upper.position.y = -0.34 * scale;
        upper.castShadow = true;
        legPivot.add(upper);
        const paw = new THREE.Mesh(new THREE.SphereGeometry(0.095 * scale, 8, 6), armorMat);
        paw.scale.set(1.0, 0.58, 1.3);
        paw.position.set(0, -0.64 * scale, 0.06 * scale);
        legPivot.add(paw);
        group.add(legPivot);
        legs.push(legPivot);
      }
    }

    tail = new THREE.Group();
    tail.position.set(0, 0.82 * scale, -0.78 * scale);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.07 * scale, 0.75 * scale, 6), bodyMat);
    tailMesh.rotation.x = -Math.PI / 2.2;
    tailMesh.position.set(0, 0.08, -0.32 * scale);
    tail.add(tailMesh);
    group.add(tail);

    return { group, legs, tail };
  }

  repelNear(origin: THREE.Vector3, radius: number): number {
    let count = 0;
    for (const cr of this.creatures) {
      const d = Math.hypot(cr.position.x - origin.x, cr.position.z - origin.z);
      if (d <= radius) {
        cr.stunTimer = 3.5;
        cr.state = 'retreat';
        cr.stateTimer = 3.0;
        count += 1;
      }
    }
    return count;
  }

  update(params: {
    dt: number;
    time: number;
    playerPos: THREE.Vector3;
    isCrouching: boolean;
    isNight: boolean;
    isDriving: boolean;
    collisions: CollisionWorld;
    onHitPlayer: (damage: number, knockX: number, knockZ: number, source: string) => void;
  }) {
    const { dt, time, playerPos, isCrouching, isNight, isDriving, collisions, onHitPlayer } = params;

    for (const cr of this.creatures) {
      cr.stateTimer = Math.max(0, cr.stateTimer - dt);

      // Stunned: hold position and gently lower head/flash blue eyes (NO wild spinning!)
      if (cr.stunTimer > 0) {
        cr.stunTimer -= dt;
        cr.eyeMat.color.setHex(0x63b3ed);
        cr.gaitWeight = THREE.MathUtils.damp(cr.gaitWeight, 0, 8, dt);
        this.applyPose(cr, time, dt, 0);
        continue;
      }

      const stealthMul = isCrouching ? 0.55 : 1.0;
      const distPlayer = Math.hypot(playerPos.x - cr.position.x, playerPos.z - cr.position.z);
      const distHome = Math.hypot(cr.position.x - cr.homePos.x, cr.position.z - cr.homePos.z);
      const canAggro =
        !isDriving &&
        (cr.kind === 'night'
          ? isNight && distPlayer < cr.detectionRadius * 1.2 * stealthMul
          : distPlayer < cr.detectionRadius * stealthMul);

      // 8-State Finite-State Machine transitions
      switch (cr.state) {
        case 'idle':
          if (canAggro) {
            cr.state = 'detect';
            cr.stateTimer = 0.55;
            cr.lastSeenPos.copy(playerPos);
          } else if (cr.stateTimer <= 0) {
            cr.state = 'patrol';
            cr.patrolAngle += 1.05;
            cr.stateTimer = 5.0;
          }
          break;
        case 'patrol':
          if (canAggro) {
            cr.state = 'detect';
            cr.stateTimer = 0.55;
            cr.lastSeenPos.copy(playerPos);
          } else if (cr.stateTimer <= 0) {
            cr.state = 'idle';
            cr.stateTimer = 1.6;
          }
          break;
        case 'detect':
          if (!canAggro && distPlayer > cr.detectionRadius * 1.15) {
            cr.state = 'patrol';
            cr.stateTimer = 4.0;
          } else if (cr.stateTimer <= 0) {
            cr.state = canAggro ? 'chase' : 'investigate';
            cr.stateTimer = 3.5;
          }
          break;
        case 'investigate': {
          const dLast = Math.hypot(cr.lastSeenPos.x - cr.position.x, cr.lastSeenPos.z - cr.position.z);
          if (canAggro) {
            cr.state = 'chase';
          } else if (dLast < 2.2 || cr.stateTimer <= 0) {
            cr.state = 'retreat';
          }
          break;
        }
        case 'chase':
          cr.lastSeenPos.copy(playerPos);
          if (distHome > 34 || distPlayer > cr.detectionRadius * 1.55) {
            cr.state = 'retreat';
          } else if (distPlayer <= 2.35 && !isDriving) {
            cr.state = 'attack';
            cr.stateTimer = 0.65;
            cr.attackDidHit = false;
          }
          break;
        case 'attack':
          // Telegraph first 0.25s, deliver one clean strike, then recover
          if (!cr.attackDidHit && cr.stateTimer <= 0.35 && !isDriving) {
            cr.attackDidHit = true;
            if (distPlayer <= 2.75) {
              const kx = (playerPos.x - cr.position.x) / Math.max(0.1, distPlayer);
              const kz = (playerPos.z - cr.position.z) / Math.max(0.1, distPlayer);
              onHitPlayer(cr.kind === 'hunter' ? 14 : 9, kx * 8.5, kz * 8.5, cr.name);
            }
          }
          if (cr.stateTimer <= 0) {
            cr.state = 'recover';
            cr.stateTimer = 1.05;
          }
          break;
        case 'recover':
          if (cr.stateTimer <= 0) {
            cr.state = canAggro && distHome < 32 ? 'chase' : 'retreat';
          }
          break;
        case 'retreat':
          if (Math.hypot(cr.position.x - cr.homePos.x, cr.position.z - cr.homePos.z) < 3.0) {
            cr.state = 'idle';
            cr.stateTimer = 1.8;
          }
          break;
      }

      // Compute authoritative movement target & speed for current FSM state
      let targetX = cr.position.x;
      let targetZ = cr.position.z;
      let moveSpeed = 0;

      if (cr.state === 'patrol') {
        targetX = cr.homePos.x + Math.cos(cr.patrolAngle) * 7.5;
        targetZ = cr.homePos.z + Math.sin(cr.patrolAngle) * 7.5;
        moveSpeed = cr.speed * 0.42;
      } else if (cr.state === 'investigate') {
        targetX = cr.lastSeenPos.x;
        targetZ = cr.lastSeenPos.z;
        moveSpeed = cr.speed * 0.62;
      } else if (cr.state === 'chase') {
        targetX = playerPos.x;
        targetZ = playerPos.z;
        moveSpeed = cr.speed;
      } else if (cr.state === 'retreat') {
        targetX = cr.homePos.x;
        targetZ = cr.homePos.z;
        moveSpeed = cr.speed * 0.68;
      } else if (cr.state === 'detect' || cr.state === 'attack') {
        targetX = playerPos.x;
        targetZ = playerPos.z;
        moveSpeed = 0;
      }

      // Eye indicator reflects FSM state honestly
      if (cr.state === 'chase' || cr.state === 'attack') {
        cr.eyeMat.color.setHex(0xff3b3b);
      } else if (cr.state === 'detect' || cr.state === 'investigate') {
        cr.eyeMat.color.setHex(0xffb84d);
      } else {
        cr.eyeMat.color.setHex(cr.kind === 'night' && !isNight ? 0x4b3570 : 0xa78adb);
      }

      // Move smoothly along authoritative position
      const dx = targetX - cr.position.x;
      const dz = targetZ - cr.position.z;
      const dist = Math.hypot(dx, dz);
      if (moveSpeed > 0 && dist > 0.35) {
        const step = Math.min(dist, moveSpeed * dt);
        cr.position.x += (dx / dist) * step;
        cr.position.z += (dz / dist) * step;
        collisions.resolveCircle(cr.position, 0.9, cr.position.y);
      }
      // Always face target cleanly with wrapped shortest-angle interpolation
      if (dist > 0.25 && (moveSpeed > 0 || cr.state === 'detect' || cr.state === 'attack')) {
        const desiredYaw = Math.atan2(dx, dz);
        cr.yaw = dampAngle(cr.yaw, desiredYaw, cr.state === 'chase' ? 9 : 6, dt);
      }

      const gy = Math.max(WATER_BASE_LEVEL + 0.1, getGroundHeight(cr.position.x, cr.position.z));
      cr.position.y = cr.kind === 'experimental' ? gy + Math.sin(time * 3 + cr.phase) * 0.22 : gy;

      const actualMove = moveSpeed > 0 && dist > 0.35 ? moveSpeed : 0;
      this.applyPose(cr, time, dt, actualMove);
    }
  }

  private applyPose(cr: ActiveCreature, time: number, dt: number, moveSpeed: number) {
    cr.group.position.copy(cr.position);
    cr.group.rotation.y = cr.yaw;

    // Gentle body lunge pitch during attack wind-up / strike
    const targetPitch =
      cr.state === 'attack'
        ? cr.stateTimer > 0.35
          ? -0.18
          : 0.26
        : 0;
    cr.group.rotation.x = THREE.MathUtils.damp(cr.group.rotation.x, targetPitch, 10, dt);

    const movingTarget = moveSpeed > 0.2 ? 1 : 0;
    cr.gaitWeight = THREE.MathUtils.damp(cr.gaitWeight, movingTarget, 9, dt);
    if (movingTarget > 0) {
      cr.gaitCycle += dt * (2.6 + moveSpeed * 1.9);
    }

    cr.legs.forEach((leg, li) => {
      if (cr.kind === 'experimental') {
        leg.rotation.x = Math.PI / 2.2 + Math.sin(time * 4.5 + li) * 0.14;
      } else {
        const swing = Math.sin(cr.gaitCycle + li * Math.PI * 0.5) * 0.48;
        leg.rotation.x = swing * cr.gaitWeight;
      }
    });
    if (cr.tail) {
      cr.tail.rotation.y = Math.sin(time * (cr.state === 'chase' ? 7 : 3.2) + cr.phase) * 0.3;
    }
  }
}
