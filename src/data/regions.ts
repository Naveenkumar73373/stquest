import { RegionDefinition, RegionId, WorldLandmark } from '../game/core/types';

export const WORLD_HALF_SIZE = 140;
export const PLAYABLE_RADIUS = 128;

export const REGIONS: Record<RegionId, RegionDefinition> = {
  wilderness: {
    id: 'wilderness',
    name: 'The Wilderness',
    shortName: 'Wilderness',
    language: 'python',
    languageLabel: 'Python',
    tagline: 'Restore survival networks across the valley.',
    description:
      'Abandoned towns, pine valleys, weathered radio towers, mountain rivers, and survivor outposts cut off since the collapse.',
    storyHook:
      'Emergency comms went dark across the valley. Survivors rely on you to rebuild radio relays, weather alerts, drones, and generators with Python.',
    accentHex: '#A78ADB',
    center: { x: -58, z: 50 },
    radius: 44,
    spawn: { x: -46, y: 0, z: 36 },
    spawnYaw: -1.05,
    recommendedColor: '#7842B5',
    bridgeToOrigin: {
      start: { x: -34, z: 29 },
      end: { x: -16, z: 14 },
      width: 6.5,
      name: 'Stone Arch Bridge',
      connectionType: 'bridge',
    },
    missionIds: [
      'py-1',
      'py-2',
      'py-3',
      'py-4',
      'py-5',
      'py-6',
      'py-7',
      'py-8',
      'py-9',
    ],
  },
  neon: {
    id: 'neon',
    name: 'Neon District',
    shortName: 'Neon District',
    language: 'java',
    languageLabel: 'Java',
    tagline: 'Stabilize autonomous robotics and smart transit.',
    description:
      'High-rise towers, robotic assembly factories, transit arches, security hubs, and darkened research labs.',
    storyHook:
      'The city’s autonomous units stopped responding safely. Repair robotic controllers, security gates, and factory loops with Java.',
    accentHex: '#7842B5',
    center: { x: -58, z: -54 },
    radius: 44,
    spawn: { x: -44, y: 0, z: -38 },
    spawnYaw: -2.36,
    recommendedColor: '#54218A',
    bridgeToOrigin: {
      start: { x: -34, z: -31 },
      end: { x: -16, z: -14 },
      width: 6.5,
      name: 'Skyline Overpass',
      connectionType: 'bridge',
    },
    missionIds: [
      'java-1',
      'java-2',
      'java-3',
      'java-4',
      'java-5',
      'java-6',
      'java-7',
      'java-8',
    ],
  },
  iron: {
    id: 'iron',
    name: 'The Iron Depths',
    shortName: 'Iron Depths',
    language: 'c',
    languageLabel: 'C',
    tagline: 'Rebuild heavy generators and industrial conduits.',
    description:
      'Cooling towers, subterranean mine tunnels, steel conveyor gantries, turbine halls, and pressurized storage vaults.',
    storyHook:
      'Regional power turbines seized during the quake. Reconfigure low-level controllers, gate sensors, and memory systems with C.',
    accentHex: '#A78ADB',
    center: { x: 62, z: 48 },
    radius: 44,
    spawn: { x: 46, y: 0, z: 34 },
    spawnYaw: 0.74,
    recommendedColor: '#54218A',
    bridgeToOrigin: {
      start: { x: 36, z: 27 },
      end: { x: 16, z: 14 },
      width: 6.5,
      name: 'Foundry Rail Causeway',
      connectionType: 'tunnel',
    },
    missionIds: [
      'c-1',
      'c-2',
      'c-3',
      'c-4',
      'c-5',
      'c-6',
      'c-7',
      'c-8',
    ],
  },
  digital: {
    id: 'digital',
    name: 'The Digital Frontier',
    shortName: 'Digital Frontier',
    language: 'javascript',
    languageLabel: 'JavaScript',
    tagline: 'Bring the interactive data network back online.',
    description:
      'Glass research campuses, hexagonal relay towers, satellite arrays, data centers, and interactive command plazas.',
    storyHook:
      'Live feeds and remote relays across the continent froze silently. Rebuild reactive panels, async links, and APIs with JavaScript.',
    accentHex: '#A78ADB',
    center: { x: 58, z: -54 },
    radius: 44,
    spawn: { x: 44, y: 0, z: -38 },
    spawnYaw: 2.31,
    recommendedColor: '#7842B5',
    bridgeToOrigin: {
      start: { x: 34, z: -31 },
      end: { x: 16, z: -14 },
      width: 6.5,
      name: 'Fiber Optic Causeway',
      connectionType: 'corridor',
    },
    missionIds: [
      'js-1',
      'js-2',
      'js-3',
      'js-4',
      'js-5',
      'js-6',
      'js-7',
      'js-8',
    ],
  },
  origin: {
    id: 'origin',
    name: 'The Origin Zone',
    shortName: 'Origin Zone',
    language: 'origin',
    languageLabel: 'Endgame',
    tagline: 'Uncover the truth behind the catastrophe.',
    description:
      'The elevated central citadel connected by four grand bridges. Houses the disaster-control core and central headquarters.',
    storyHook:
      'All four regional networks converge beneath the central spire. Restore the core to discover what fractured the world.',
    accentHex: '#F3D299',
    center: { x: 0, z: 0 },
    radius: 26,
    spawn: { x: 0, y: 4.5, z: 13.5 },
    spawnYaw: Math.PI,
    recommendedColor: '#310D19',
    bridgeToOrigin: {
      start: { x: 0, z: 22 },
      end: { x: 0, z: 12 },
      width: 6.5,
      name: 'Origin Gate Approach',
      connectionType: 'road',
    },
    missionIds: ['origin-1'],
  },
};

export const REGION_ORDER: RegionId[] = [
  'wilderness',
  'neon',
  'iron',
  'digital',
  'origin',
];

export const SELECTABLE_LANGUAGE_REGIONS: RegionId[] = [
  'wilderness',
  'neon',
  'iron',
  'digital',
];

export interface RoadSegment {
  id: string;
  name: string;
  from: { x: number; z: number };
  to: { x: number; z: number };
  width: number;
  kind: 'highway' | 'bridge' | 'corridor' | 'dirt';
}

export const WORLD_ROADS: RoadSegment[] = [
  // Four grand radial bridges into The Origin Zone
  {
    id: 'road-wild-origin',
    name: 'Stone Arch Bridge',
    from: { x: -46, z: 36 },
    to: { x: -12, z: 10 },
    width: 6.2,
    kind: 'bridge',
  },
  {
    id: 'road-neon-origin',
    name: 'Skyline Overpass',
    from: { x: -44, z: -38 },
    to: { x: -12, z: -10 },
    width: 6.2,
    kind: 'bridge',
  },
  {
    id: 'road-iron-origin',
    name: 'Foundry Causeway',
    from: { x: 46, z: 34 },
    to: { x: 12, z: 10 },
    width: 6.2,
    kind: 'bridge',
  },
  {
    id: 'road-digital-origin',
    name: 'Fiber Causeway',
    from: { x: 44, z: -38 },
    to: { x: 12, z: -10 },
    width: 6.2,
    kind: 'bridge',
  },
  // Outer ring highway connecting all 4 language regions with exact shared corner intersections
  // Corners: SW(-64,54), NW(-64,-58), NE(64,-58), SE(64,54)
  {
    id: 'road-wild-neon',
    name: 'Northbound Ridge Highway',
    from: { x: -64, z: 54 },
    to: { x: -64, z: -58 },
    width: 6.8,
    kind: 'highway',
  },
  {
    id: 'road-neon-digital',
    name: 'Skyline Ring Expressway',
    from: { x: -64, z: -58 },
    to: { x: 64, z: -58 },
    width: 6.8,
    kind: 'highway',
  },
  {
    id: 'road-digital-iron',
    name: 'Research Transport Corridor',
    from: { x: 64, z: -58 },
    to: { x: 64, z: 54 },
    width: 6.8,
    kind: 'highway',
  },
  {
    id: 'road-iron-wild',
    name: 'Valley Perimeter Road',
    from: { x: 64, z: 54 },
    to: { x: -64, z: 54 },
    width: 6.8,
    kind: 'highway',
  },
];

export interface RouteGateDefinition {
  id: string;
  name: string;
  position: { x: number; z: number };
  rotationY: number;
  width: number;
  requiredScrap: number;
  unlockedByMissionId?: string;
  description: string;
}

export const ROUTE_GATES: RouteGateDefinition[] = [
  {
    id: 'gate-wild-neon',
    name: 'West Highway Barrier',
    position: { x: -64, z: -2 },
    rotationY: 0,
    width: 8,
    requiredScrap: 3,
    unlockedByMissionId: 'py-2',
    description: 'Damaged landslide barricade connecting The Wilderness and Neon District.',
  },
  {
    id: 'gate-iron-digital',
    name: 'East Rail Checkpoint',
    position: { x: 64, z: -2 },
    rotationY: 0,
    width: 8,
    requiredScrap: 3,
    unlockedByMissionId: 'c-2',
    description: 'Locked industrial gate on the Research Transport Corridor.',
  },
];

export const WORLD_LANDMARKS: WorldLandmark[] = [
  {
    id: 'lm-origin-citadel',
    regionId: 'origin',
    name: 'Origin Citadel',
    kind: 'facility',
    position: { x: 0, z: 0, y: 4.5 },
    description: 'Central disaster-control tower and world archive.',
    missionId: 'origin-1',
  },
  {
    id: 'lm-wild-camp',
    regionId: 'wilderness',
    name: 'Timberline Settlement',
    kind: 'settlement',
    position: { x: -52, z: 48, y: 0 },
    description: 'Primary survivor camp overlooking the valley lake.',
  },
  {
    id: 'lm-wild-radio',
    regionId: 'wilderness',
    name: 'Valley Radio Tower',
    kind: 'tower',
    position: { x: -54, z: 40, y: 0 },
    description: 'Emergency communications mast waiting for recalibration.',
    missionId: 'py-1',
  },
  {
    id: 'lm-wild-shop',
    regionId: 'wilderness',
    name: 'Field Supply Outpost',
    kind: 'shop',
    position: { x: -76, z: 58, y: 0 },
    description: 'Trade salvaged scrap for medkits, batteries, and gear upgrades.',
  },
  {
    id: 'lm-wild-garage',
    regionId: 'wilderness',
    name: 'Ranger Vehicle Bay',
    kind: 'garage',
    position: { x: -37, z: 41, y: 0 },
    description: 'Field rover garage set safely beside the perimeter road.',
  },
  {
    id: 'lm-neon-plaza',
    regionId: 'neon',
    name: 'Automation Plaza',
    kind: 'settlement',
    position: { x: -54, z: -50, y: 0 },
    description: 'Central robotic transit square ringed by towers.',
    missionId: 'java-1',
  },
  {
    id: 'lm-neon-factory',
    regionId: 'neon',
    name: 'Assembly Sector B',
    kind: 'facility',
    position: { x: -72, z: -58, y: 0 },
    description: 'Robotic fabrication plant and sensor calibration bay.',
    missionId: 'java-3',
  },
  {
    id: 'lm-iron-plant',
    regionId: 'iron',
    name: 'Turbine Generator Hall',
    kind: 'facility',
    position: { x: 58, z: 46, y: 0 },
    description: 'Main industrial plant feeding the eastern corridor.',
    missionId: 'c-1',
  },
  {
    id: 'lm-iron-mine',
    regionId: 'iron',
    name: 'Deep Shaft Entrance',
    kind: 'tunnel',
    position: { x: 78, z: 48, y: 0 },
    description: 'Cliffside mine tunnel leading to the cooling stacks.',
  },
  {
    id: 'lm-digital-hub',
    regionId: 'digital',
    name: 'Signal Research Atrium',
    kind: 'facility',
    position: { x: 56, z: -50, y: 0 },
    description: 'Glass communications complex and primary relay node.',
    missionId: 'js-1',
  },
  {
    id: 'lm-digital-array',
    regionId: 'digital',
    name: 'Relay Dish Array',
    kind: 'tower',
    position: { x: 72, z: -60, y: 0 },
    description: 'High-gain satellite dishes linked to the Origin Spire.',
  },
  {
    id: 'lm-bridge-wild',
    regionId: 'wilderness',
    name: 'Stone Arch Bridge',
    kind: 'bridge',
    position: { x: -26, z: 22, y: 0.4 },
    description: 'Historic multi-arch span into the central island.',
  },
  {
    id: 'lm-gate-west',
    regionId: 'wilderness',
    name: 'West Highway Barrier',
    kind: 'gate',
    position: { x: -64, z: -2, y: 0 },
    description: 'Repairable pass linking Wilderness and Neon District.',
  },
];
