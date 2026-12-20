export interface AabbCollider {
  kind: 'box';
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
  enabled: boolean;
}

export interface CylinderCollider {
  kind: 'circle';
  id: string;
  x: number;
  z: number;
  radius: number;
  maxY: number;
  enabled: boolean;
}

export type WorldCollider = AabbCollider | CylinderCollider;

export class CollisionWorld {
  private colliders: WorldCollider[] = [];
  private byId = new Map<string, WorldCollider>();

  addBox(
    id: string,
    centerX: number,
    centerZ: number,
    width: number,
    depth: number,
    maxY = 12,
    enabled = true,
  ) {
    const col: AabbCollider = {
      kind: 'box',
      id,
      minX: centerX - width / 2,
      maxX: centerX + width / 2,
      minZ: centerZ - depth / 2,
      maxZ: centerZ + depth / 2,
      maxY,
      enabled,
    };
    this.colliders.push(col);
    this.byId.set(id, col);
  }

  addCircle(
    id: string,
    x: number,
    z: number,
    radius: number,
    maxY = 10,
    enabled = true,
  ) {
    const col: CylinderCollider = {
      kind: 'circle',
      id,
      x,
      z,
      radius,
      maxY,
      enabled,
    };
    this.colliders.push(col);
    this.byId.set(id, col);
  }

  setEnabled(id: string, enabled: boolean) {
    const col = this.byId.get(id);
    if (col) col.enabled = enabled;
  }

  clear() {
    this.colliders = [];
    this.byId.clear();
  }

  /**
   * Resolves horizontal circle vs static world obstacles with smooth wall-sliding.
   */
  resolveCircle(
    pos: { x: number; z: number },
    radius: number,
    actorY: number,
  ): boolean {
    let collided = false;
    for (let iter = 0; iter < 2; iter += 1) {
      for (let i = 0; i < this.colliders.length; i += 1) {
        const c = this.colliders[i];
        if (!c.enabled || actorY > c.maxY) continue;

        if (c.kind === 'box') {
          const closestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
          const closestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
          const dx = pos.x - closestX;
          const dz = pos.z - closestZ;
          const distSq = dx * dx + dz * dz;
          if (distSq < radius * radius) {
            collided = true;
            if (distSq > 0.00001) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              pos.x += (dx / dist) * push;
              pos.z += (dz / dist) * push;
            } else {
              // Inside box center — push out nearest edge
              const dLeft = Math.abs(pos.x - c.minX);
              const dRight = Math.abs(c.maxX - pos.x);
              const dTop = Math.abs(pos.z - c.minZ);
              const dBottom = Math.abs(c.maxZ - pos.z);
              const m = Math.min(dLeft, dRight, dTop, dBottom);
              if (m === dLeft) pos.x = c.minX - radius;
              else if (m === dRight) pos.x = c.maxX + radius;
              else if (m === dTop) pos.z = c.minZ - radius;
              else pos.z = c.maxZ + radius;
            }
          }
        } else {
          const dx = pos.x - c.x;
          const dz = pos.z - c.z;
          const minDist = radius + c.radius;
          const distSq = dx * dx + dz * dz;
          if (distSq < minDist * minDist && distSq > 0.00001) {
            collided = true;
            const dist = Math.sqrt(distSq);
            const push = minDist - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          }
        }
      }
    }
    return collided;
  }

  /**
   * Checks whether a segment from target(tx,tz) to desiredCam(cx,cz) hits ANY solid obstacle
   * (box buildings AND circular trees/towers/silos/rocks), smoothly pulling the camera clear.
   */
  clampCameraLine(
    tx: number,
    tz: number,
    cx: number,
    cz: number,
    camY: number,
  ): { x: number; z: number } {
    const steps = 14;
    let safeX = cx;
    let safeZ = cz;
    for (let s = 1; s <= steps; s += 1) {
      const f = s / steps;
      const sx = tx + (cx - tx) * f;
      const sz = tz + (cz - tz) * f;
      let blocked = false;
      for (let i = 0; i < this.colliders.length; i += 1) {
        const c = this.colliders[i];
        if (!c.enabled || camY > c.maxY + 0.8) continue;
        if (c.kind === 'box') {
          if (sx >= c.minX - 0.5 && sx <= c.maxX + 0.5 && sz >= c.minZ - 0.5 && sz <= c.maxZ + 0.5) {
            blocked = true;
            break;
          }
        } else {
          // Ignore tiny narrow rocks right at ankle height, block trees/pillars/towers
          if (c.maxY < 2.2) continue;
          const dx = sx - c.x;
          const dz = sz - c.z;
          const pad = c.radius + 0.55;
          if (dx * dx + dz * dz < pad * pad) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) {
        return { x: safeX, z: safeZ };
      }
      safeX = sx;
      safeZ = sz;
    }
    return { x: cx, z: cz };
  }
}
