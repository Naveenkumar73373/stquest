import * as THREE from 'three';
import { NPCS } from '../../data/npcs';
import { NpcDefinition } from '../core/types';
import { getGroundHeight } from '../world/terrain';

export interface ActiveNpc {
  def: NpcDefinition;
  group: THREE.Group;
  position: THREE.Vector3;
  basePos: THREE.Vector3;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  phase: number;
  markerMat: THREE.MeshBasicMaterial;
}

export class NpcSystem {
  public npcs: ActiveNpc[] = [];

  constructor(scene: THREE.Scene) {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc99672, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x201c1a, roughness: 0.85 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x242834, roughness: 0.82 });

    NPCS.forEach((def, idx) => {
      const grp = new THREE.Group();
      const gy = Math.max(def.position.y, getGroundHeight(def.position.x, def.position.z));

      const bodyMat = new THREE.MeshStandardMaterial({ color: def.suitColor, roughness: 0.72 });
      const accentMat = new THREE.MeshStandardMaterial({ color: def.accentColor, roughness: 0.45 });

      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.24), bodyMat);
      torso.position.y = 1.13;
      torso.castShadow = true;
      grp.add(torso);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.26), accentMat);
      stripe.position.y = 1.24;
      grp.add(stripe);

      const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat);
      head.position.y = 1.56;
      head.castShadow = true;
      grp.add(head);

      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.26), hairMat);
      hair.position.set(0, 1.69, -0.01);
      grp.add(hair);

      const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.16), legMat);
      leftLeg.position.set(0.11, 0.39, 0);
      leftLeg.castShadow = true;
      const rightLeg = leftLeg.clone();
      rightLeg.position.set(-0.11, 0.39, 0);
      grp.add(leftLeg, rightLeg);

      // Subtle diamond indicator floating overhead
      const markerMat = new THREE.MeshBasicMaterial({
        color: def.isShop ? 0xf2c97d : def.missionId ? 0xa78adb : 0x7fb4d9,
      });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), markerMat);
      marker.position.y = 2.25;
      grp.add(marker);

      const pos = new THREE.Vector3(def.position.x, gy, def.position.z);
      grp.position.copy(pos);
      scene.add(grp);

      this.npcs.push({
        def,
        group: grp,
        position: pos,
        basePos: pos.clone(),
        leftLeg,
        rightLeg,
        phase: idx * 1.3,
        markerMat,
      });
    });
  }

  update(time: number, dt: number, playerPos: THREE.Vector3, isDangerWeather: boolean) {
    for (const npc of this.npcs) {
      const distToPlayer = Math.hypot(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
      if (distToPlayer < 5.5) {
        // Turn politely to face player while conversing / nearby
        const yaw = Math.atan2(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
        npc.group.rotation.y = THREE.MathUtils.damp(npc.group.rotation.y, yaw, 6, dt);
        npc.leftLeg.rotation.x = THREE.MathUtils.damp(npc.leftLeg.rotation.x, 0, 8, dt);
        npc.rightLeg.rotation.x = THREE.MathUtils.damp(npc.rightLeg.rotation.x, 0, 8, dt);
      } else {
        // Gentle patrol path around post (faster cautious pace during storms/disasters)
        const speedMul = isDangerWeather ? 1.45 : 0.65;
        const a = time * 0.45 * speedMul + npc.phase;
        const tx = npc.basePos.x + Math.cos(a) * npc.def.patrolRadius;
        const tz = npc.basePos.z + Math.sin(a * 0.7) * npc.def.patrolRadius;
        const dx = tx - npc.position.x;
        const dz = tz - npc.position.z;
        const step = Math.hypot(dx, dz);
        if (step > 0.05) {
          const move = Math.min(step, dt * (isDangerWeather ? 2.4 : 1.3));
          npc.position.x += (dx / step) * move;
          npc.position.z += (dz / step) * move;
          npc.position.y = Math.max(npc.basePos.y, getGroundHeight(npc.position.x, npc.position.z));
          npc.group.position.copy(npc.position);
          npc.group.rotation.y = Math.atan2(dx, dz);
          const swing = Math.sin(time * 5.2 + npc.phase) * 0.35;
          npc.leftLeg.rotation.x = swing;
          npc.rightLeg.rotation.x = -swing;
        }
      }
      // Subtle bob on overhead marker
      const marker = npc.group.children[npc.group.children.length - 1];
      if (marker) {
        marker.position.y = 2.22 + Math.sin(time * 2.5 + npc.phase) * 0.1;
        marker.rotation.y = time * 1.6 + npc.phase;
      }
    }
  }

  findNearest(playerPos: THREE.Vector3, maxDist = 4.2): ActiveNpc | null {
    let best: ActiveNpc | null = null;
    let bestDist = maxDist;
    for (const npc of this.npcs) {
      const d = Math.hypot(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
      if (d < bestDist) {
        best = npc;
        bestDist = d;
      }
    }
    return best;
  }
}
