import { RegionId } from '../core/types';
import { REGIONS, WORLD_ROADS } from '../../data/regions';

export const WATER_BASE_LEVEL = -1.65;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function hashNoise(x: number, z: number): number {
  const n = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.041 - 0.7);
  const m = Math.sin(x * 0.11 - z * 0.08 + 2.1) * 0.35;
  const k = Math.cos((x + z) * 0.023) * 0.65;
  return n + m + k;
}

/** Distance from point (px,pz) to segment (ax,az)-(bx,bz). */
export function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const apx = px - ax;
  const apz = pz - az;
  const denom = abx * abx + abz * abz;
  const t = denom > 0.0001 ? Math.max(0, Math.min(1, (apx * abx + apz * abz) / denom)) : 0;
  const cx = ax + abx * t;
  const cz = az + abz * t;
  return Math.hypot(px - cx, pz - cz);
}

/**
 * Raw natural terrain elevation before bridge deck snapping.
 * Features:
 * - Elevated central island for The Origin Zone (hilltop citadel matching reference)
 * - Scenic moat / river ring separating the island from the 4 language regions
 * - Flat graded plateaus inside every region for buildings, plazas, and clean navigation
 * - Majestic outer mountain range with snow-capped peaks
 */
export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Rolling baseline hills
  let h = hashNoise(x, z) * 1.4 + 0.4;

  // Central Origin Citadel island rising above the valley lake
  if (r < 28) {
    const island = (1 - smoothstep(14, 24, r)) * 4.5;
    h = h * smoothstep(14, 28, r) + island;
  }

  // Surrounding river/lake moat between r = 21 and r = 39
  const moatFactor =
    smoothstep(18, 25, r) * (1 - smoothstep(35, 42, r));
  if (moatFactor > 0.001) {
    h -= moatFactor * 4.2;
  }

  // Flatten each of the 4 language region hubs so towns/factories sit perfectly flush
  const hubs: Array<{ cx: number; cz: number; flatR: number; blendR: number; elev: number }> = [
    { cx: -58, cz: 50, flatR: 26, blendR: 42, elev: 0.0 }, // Wilderness
    { cx: -58, cz: -54, flatR: 28, blendR: 42, elev: 0.0 }, // Neon District
    { cx: 62, cz: 48, flatR: 28, blendR: 42, elev: 0.0 }, // Iron Depths
    { cx: 58, cz: -54, flatR: 28, blendR: 42, elev: 0.0 }, // Digital Frontier
  ];
  for (const hub of hubs) {
    const d = Math.hypot(x - hub.cx, z - hub.cz);
    if (d < hub.blendR) {
      const f = 1 - smoothstep(hub.flatR, hub.blendR, d);
      h = h * (1 - f) + hub.elev * f;
    }
  }

  // Flatten outer ring highway corridor so driving feels smooth
  for (const road of WORLD_ROADS) {
    if (road.kind !== 'highway') continue;
    const d = pointToSegmentDist(x, z, road.from.x, road.from.z, road.to.x, road.to.z);
    if (d < road.width + 6) {
      const f = 1 - smoothstep(road.width * 0.65, road.width + 6, d);
      h = h * (1 - f) + 0.0 * f;
    }
  }

  // Rising perimeter mountains (especially dramatic on SW/NW horizon like reference image)
  if (r > 96) {
    const mt = smoothstep(96, 160, r);
    const ridge = Math.abs(Math.sin(Math.atan2(z, x) * 5.0 + 0.9)) * 18 + 16;
    const westPeakBoost = x < -40 ? 1.45 : 1.0;
    const crag = (Math.sin(x * 0.09) * Math.cos(z * 0.09) + 1) * 6;
    h += mt * (ridge * westPeakBoost + crag);
  }

  return h;
}

/**
 * Walkable ground height including the 4 arched bridges crossing the lake into Origin Citadel.
 */
export function getGroundHeight(x: number, z: number): number {
  let base = getTerrainHeight(x, z);

  for (const road of WORLD_ROADS) {
    if (road.kind !== 'bridge') continue;
    const abx = road.to.x - road.from.x;
    const abz = road.to.z - road.from.z;
    const lenSq = abx * abx + abz * abz;
    const t = Math.max(0, Math.min(1, ((x - road.from.x) * abx + (z - road.from.z) * abz) / lenSq));
    const cx = road.from.x + abx * t;
    const cz = road.from.z + abz * t;
    const dist = Math.hypot(x - cx, z - cz);
    if (dist <= road.width * 0.62) {
      // Smooth arched bridge rising from region shore (0m) up to Origin plateau (4.5m)
      const hStart = 0.08;
      const hEnd = 4.52;
      const arch = Math.sin(t * Math.PI) * 1.15;
      const deckY = hStart + (hEnd - hStart) * smoothstep(0.1, 0.95, t) + arch;
      if (deckY > base) base = deckY;
    }
  }

  return base;
}

export function getRegionAt(x: number, z: number): RegionId {
  const r = Math.hypot(x, z);
  if (r < 28) return 'origin';
  if (x < 0 && z >= 0) return 'wilderness';
  if (x < 0 && z < 0) return 'neon';
  if (x >= 0 && z >= 0) return 'iron';
  return 'digital';
}

export function isWaterAt(x: number, z: number, waterLevel = WATER_BASE_LEVEL): boolean {
  const ground = getGroundHeight(x, z);
  return ground < waterLevel - 0.15;
}

export function getRegionColorRGB(x: number, z: number, y: number): [number, number, number] {
  // High snow-capped peaks (matching golden-hour mountain reference!)
  if (y > 21) return [0.89, 0.92, 0.96];
  if (y > 14) return [0.56, 0.57, 0.60];
  if (y > 7.5) return [0.36, 0.37, 0.35];

  // Underwater / sandy shore
  if (y < -1.1) return [0.22, 0.27, 0.26];
  if (y < -0.3) return [0.46, 0.43, 0.33];

  const r = Math.hypot(x, z);
  if (r < 24) {
    // Origin Citadel grassy stone terrace
    return y > 3.5 ? [0.29, 0.34, 0.24] : [0.39, 0.37, 0.34];
  }

  const region = getRegionAt(x, z);
  const jitter = Math.sin(x * 0.17) * Math.cos(z * 0.19) * 0.03;

  if (region === 'wilderness') {
    // Lush golden-olive alpine valley meadow
    return [0.24 + jitter, 0.34 + jitter, 0.16];
  }
  if (region === 'neon') {
    // Sleek dark slate urban ground
    return [0.16 + jitter * 0.5, 0.18 + jitter * 0.5, 0.26];
  }
  if (region === 'iron') {
    // Industrial ochre gravel & basalt yard
    return [0.28 + jitter, 0.24 + jitter, 0.21];
  }
  // Digital Frontier cool sage-slate campus ground
  return [0.18 + jitter * 0.5, 0.26 + jitter * 0.5, 0.28];
}

export function getRegionCenter(id: RegionId) {
  return REGIONS[id].center;
}
