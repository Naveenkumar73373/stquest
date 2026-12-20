import { RoadSegment } from '../../data/regions';
import { getTerrainHeight, pointToSegmentDist, WATER_BASE_LEVEL } from './terrain';

export interface BuildingFootprint {
  id: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  rot?: number;
  kind?: 'box' | 'circle';
  radius?: number;
  /** Minimum clearance from the road edge (meters). Default 2.2m for sidewalk/setback. */
  roadSetback?: number;
}

export interface PlacementIssue {
  code: 'BUILDING_ON_ROAD' | 'BUILDING_OVERLAP' | 'BUILDING_IN_WATER' | 'ROUTE_HIT_BUILDING' | 'ENTITY_ON_ROAD' | 'ENTITY_IN_BUILDING';
  severity: 'error' | 'warn';
  subjectId: string;
  otherId?: string;
  message: string;
  distance: number;
  required: number;
}

/**
 * Returns the effective horizontal bounding radius of a building footprint
 * accounting for its Y rotation (conservative envelope).
 */
export function getFootprintHalfExtent(b: BuildingFootprint): { rx: number; rz: number; halfDiag: number } {
  if (b.kind === 'circle') {
    const r = b.radius ?? Math.max(b.width, b.depth) * 0.5;
    return { rx: r, rz: r, halfDiag: r };
  }
  const hw = b.width * 0.5;
  const hd = b.depth * 0.5;
  const rot = b.rot ?? 0;
  const c = Math.abs(Math.cos(rot));
  const s = Math.abs(Math.sin(rot));
  // Axis-aligned bounding half-extents of the rotated box
  const rx = hw * c + hd * s;
  const rz = hw * s + hd * c;
  return { rx, rz, halfDiag: Math.hypot(hw, hd) };
}

/**
 * Checks distance from a rotated box/circle building center to a road segment centerline
 * against road half-width + building bounding radius + setback.
 */
export function distanceBuildingToRoad(b: BuildingFootprint, road: RoadSegment): number {
  const centerDist = pointToSegmentDist(b.x, b.z, road.from.x, road.from.z, road.to.x, road.to.z);
  const { rx, rz } = getFootprintHalfExtent(b);
  // Project AABB half-extents onto the road's perpendicular normal for accurate clearance
  const dx = road.to.x - road.from.x;
  const dz = road.to.z - road.from.z;
  const len = Math.max(0.0001, Math.hypot(dx, dz));
  const nx = Math.abs(-dz / len);
  const nz = Math.abs(dx / len);
  const projectedHalf = b.kind === 'circle' ? rx : rx * nx + rz * nz;
  return centerDist - road.width * 0.5 - projectedHalf;
}

export function validateBuildingPlacement(
  building: BuildingFootprint,
  roads: RoadSegment[],
  existing: BuildingFootprint[],
  minBuildingGap = 1.2,
): PlacementIssue[] {
  const issues: PlacementIssue[] = [];
  const setback = building.roadSetback ?? 1.8;

  for (const road of roads) {
    const edgeGap = distanceBuildingToRoad(building, road);
    if (edgeGap < setback) {
      issues.push({
        code: 'BUILDING_ON_ROAD',
        severity: edgeGap < 0 ? 'error' : 'warn',
        subjectId: building.id,
        otherId: road.id,
        message: `${building.id} is ${edgeGap.toFixed(2)}m from road edge of ${road.id} (min ${setback}m)`,
        distance: edgeGap,
        required: setback,
      });
    }
  }

  const extA = getFootprintHalfExtent(building);
  for (const other of existing) {
    if (other.id === building.id) continue;
    const extB = getFootprintHalfExtent(other);
    if (building.kind === 'circle' || other.kind === 'circle') {
      const rA = building.kind === 'circle' ? extA.rx : extA.halfDiag * 0.85;
      const rB = other.kind === 'circle' ? extB.rx : extB.halfDiag * 0.85;
      const dist = Math.hypot(building.x - other.x, building.z - other.z) - rA - rB;
      if (dist < minBuildingGap) {
        issues.push({
          code: 'BUILDING_OVERLAP',
          severity: dist < 0 ? 'error' : 'warn',
          subjectId: building.id,
          otherId: other.id,
          message: `${building.id} is ${dist.toFixed(2)}m from ${other.id} (min ${minBuildingGap}m)`,
          distance: dist,
          required: minBuildingGap,
        });
      }
    } else {
      const dx = Math.abs(building.x - other.x) - (extA.rx + extB.rx);
      const dz = Math.abs(building.z - other.z) - (extA.rz + extB.rz);
      const gap = Math.max(dx, dz);
      if (gap < minBuildingGap) {
        issues.push({
          code: 'BUILDING_OVERLAP',
          severity: gap < 0 ? 'error' : 'warn',
          subjectId: building.id,
          otherId: other.id,
          message: `${building.id} is ${gap.toFixed(2)}m from ${other.id} (min ${minBuildingGap}m)`,
          distance: gap,
          required: minBuildingGap,
        });
      }
    }
  }

  const gy = getTerrainHeight(building.x, building.z);
  if (gy < WATER_BASE_LEVEL + 0.15) {
    issues.push({
      code: 'BUILDING_IN_WATER',
      severity: 'error',
      subjectId: building.id,
      message: `${building.id} elevation ${gy.toFixed(2)}m is near/below water (${WATER_BASE_LEVEL}m)`,
      distance: gy - WATER_BASE_LEVEL,
      required: 0.15,
    });
  }

  return issues;
}

export function validatePointClearOfBuildings(
  id: string,
  x: number,
  z: number,
  radius: number,
  buildings: BuildingFootprint[],
  roads?: RoadSegment[],
  roadPad = 0.6,
): PlacementIssue[] {
  const issues: PlacementIssue[] = [];
  for (const b of buildings) {
    const ext = getFootprintHalfExtent(b);
    if (b.kind === 'circle') {
      const d = Math.hypot(x - b.x, z - b.z) - ext.rx - radius;
      if (d < 0) {
        issues.push({
          code: 'ENTITY_IN_BUILDING',
          severity: 'error',
          subjectId: id,
          otherId: b.id,
          message: `${id} overlaps building ${b.id} (${d.toFixed(2)}m)`,
          distance: d,
          required: 0,
        });
      }
    } else {
      const dx = Math.abs(x - b.x) - (ext.rx + radius);
      const dz = Math.abs(z - b.z) - (ext.rz + radius);
      if (dx < 0 && dz < 0) {
        issues.push({
          code: 'ENTITY_IN_BUILDING',
          severity: 'error',
          subjectId: id,
          otherId: b.id,
          message: `${id} overlaps building ${b.id}`,
          distance: Math.max(dx, dz),
          required: 0,
        });
      }
    }
  }
  if (roads) {
    for (const r of roads) {
      const d = pointToSegmentDist(x, z, r.from.x, r.from.z, r.to.x, r.to.z) - r.width * 0.5 - radius;
      if (d < roadPad) {
        issues.push({
          code: 'ENTITY_ON_ROAD',
          severity: d < 0 ? 'error' : 'warn',
          subjectId: id,
          otherId: r.id,
          message: `${id} is ${d.toFixed(2)}m from road edge of ${r.id}`,
          distance: d,
          required: roadPad,
        });
      }
    }
  }
  return issues;
}

export function validateRouteAgainstBuildings(
  routePoints: Array<{ x: number; z: number }>,
  vehicleRadius: number,
  buildings: BuildingFootprint[],
): PlacementIssue[] {
  const issues: PlacementIssue[] = [];
  for (let i = 0; i < routePoints.length; i += 1) {
    const p = routePoints[i];
    for (const b of buildings) {
      const ext = getFootprintHalfExtent(b);
      if (b.kind === 'circle') {
        const d = Math.hypot(p.x - b.x, p.z - b.z) - ext.rx - vehicleRadius;
        if (d < 0) {
          issues.push({
            code: 'ROUTE_HIT_BUILDING',
            severity: 'error',
            subjectId: `route[${i}]`,
            otherId: b.id,
            message: `Vehicle route point (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) penetrates ${b.id} (${d.toFixed(2)}m)`,
            distance: d,
            required: 0,
          });
        }
      } else {
        const dx = Math.abs(p.x - b.x) - (ext.rx + vehicleRadius);
        const dz = Math.abs(p.z - b.z) - (ext.rz + vehicleRadius);
        if (dx < 0 && dz < 0) {
          issues.push({
            code: 'ROUTE_HIT_BUILDING',
            severity: 'error',
            subjectId: `route[${i}]`,
            otherId: b.id,
            message: `Vehicle route point (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) penetrates ${b.id}`,
            distance: Math.max(dx, dz),
            required: 0,
          });
        }
      }
    }
  }
  return issues;
}

export function validateWorldLayout(
  buildings: BuildingFootprint[],
  roads: RoadSegment[],
): PlacementIssue[] {
  const issues: PlacementIssue[] = [];
  for (let i = 0; i < buildings.length; i += 1) {
    issues.push(...validateBuildingPlacement(buildings[i], roads, buildings.slice(i + 1)));
  }
  return issues;
}

/**
 * Generates an exact closed outer highway driving lane polyline (counter-clockwise or clockwise)
 * with smooth rounded quadratic corner fillets that stay strictly inside the asphalt width.
 */
export function buildRoundedHighwayLane(
  laneOffset = 1.65,
  cornerRadius = 1.75,
  cornerSteps = 6,
): Array<{ x: number; z: number }> {
  // Exact shared corner vertices of the 4 outer highway segments in WORLD_ROADS:
  // SW(-64, 54) -> NW(-64, -58) -> NE(64, -58) -> SE(64, 54) -> SW(-64, 54)
  // Clockwise loop in XZ plane (with +X east, +Z south): right-hand lane is shifted INSIDE or OUTSIDE depending on direction.
  // Going North along x=-64 (dir=(0,-1)): right hand is +X (inside).
  // Going East along z=-58 (dir=(1,0)): right hand is +Z (inside).
  // Going South along x=64 (dir=(0,1)): right hand is -X (inside).
  // Going West along z=54 (dir=(-1,0)): right hand is -Z (inside).
  const minX = -64 + laneOffset;
  const maxX = 64 - laneOffset;
  const minZ = -58 + laneOffset;
  const maxZ = 54 - laneOffset;

  const corners = [
    { x: minX, z: maxZ }, // SW
    { x: minX, z: minZ }, // NW
    { x: maxX, z: minZ }, // NE
    { x: maxX, z: maxZ }, // SE
  ];

  const r = Math.min(cornerRadius, 2.2);
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < corners.length; i += 1) {
    const prev = corners[(i + corners.length - 1) % corners.length];
    const curr = corners[i];
    const next = corners[(i + 1) % corners.length];

    const vInX = curr.x - prev.x;
    const vInZ = curr.z - prev.z;
    const lenIn = Math.hypot(vInX, vInZ);
    const vOutX = next.x - curr.x;
    const vOutZ = next.z - curr.z;
    const lenOut = Math.hypot(vOutX, vOutZ);

    const p0x = curr.x - (vInX / lenIn) * r;
    const p0z = curr.z - (vInZ / lenIn) * r;
    const p2x = curr.x + (vOutX / lenOut) * r;
    const p2z = curr.z + (vOutZ / lenOut) * r;

    for (let s = 0; s <= cornerSteps; s += 1) {
      const t = s / cornerSteps;
      const omt = 1 - t;
      const x = omt * omt * p0x + 2 * omt * t * curr.x + t * t * p2x;
      const z = omt * omt * p0z + 2 * omt * t * curr.z + t * t * p2z;
      pts.push({ x, z });
    }
  }
  return pts;
}
