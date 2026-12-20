import { EquipmentItem, ResourceItem } from '../game/core/types';

export const EQUIPMENT_ITEMS: EquipmentItem[] = [
  // Starter functional gear so player can immediately explore & interact
  {
    id: 'eq-basic-scanner',
    name: 'Field Pulse Scanner',
    category: 'scanner',
    description:
      'Handheld transceiver that sends an electromagnetic sweep to highlight salvage, creatures, and active terminals.',
    abilityHint: 'Press 1 to sweep a 55m radius for threats, caches, and objectives.',
    keybind: '1',
    iconName: 'Radar',
    starter: true,
  },
  {
    id: 'eq-survival-scanner',
    name: 'Survival Scanner Mk II',
    category: 'scanner',
    description:
      'Upgraded directional scanner calibrated during The Last Signal. Extends sweep range and identifies creature behavior.',
    abilityHint: 'Press 1 to run a wide 85m scan revealing resources and creatures.',
    keybind: '1',
    iconName: 'Radar',
    sourceMissionId: 'py-1',
    regionId: 'wilderness',
  },
  {
    id: 'eq-data-scanner',
    name: 'Digital Signal Scanner',
    category: 'scanner',
    description:
      'High-frequency analyzer that maps remote relay packets and network node status across regions.',
    abilityHint: 'Press 1 to reveal network relays, creatures, and salvage.',
    keybind: '1',
    iconName: 'Radio',
    sourceMissionId: 'js-3',
    regionId: 'digital',
  },
  {
    id: 'eq-recon-drone',
    name: 'Reconnaissance Drone',
    category: 'drone',
    description:
      'Autonomous quadcopter with overhead camera feed and spotlight for scouting creatures, routes, and distant towers.',
    abilityHint: 'Press 2 to deploy/recall the airborne scouting drone.',
    keybind: '2',
    iconName: 'Navigation',
    sourceMissionId: 'py-4',
    regionId: 'wilderness',
    starter: false,
  },
  {
    id: 'eq-companion-robot',
    name: 'Companion Bot Unit',
    category: 'drone',
    description:
      'Programmable hover-companion built in Neon District. Scouts ahead and projects a cool spotlight.',
    abilityHint: 'Press 2 to toggle your hovering companion unit.',
    keybind: '2',
    iconName: 'Bot',
    sourceMissionId: 'java-5',
    regionId: 'neon',
  },
  {
    id: 'eq-survival-rover',
    name: 'Survival Rover',
    category: 'vehicle',
    description:
      'All-terrain armored expedition vehicle with headlights, suspension damping, and fast highway traversal.',
    abilityHint: 'Press 3 to summon near you, or press E beside any rover to drive.',
    keybind: '3',
    iconName: 'Car',
    sourceMissionId: 'py-5',
    regionId: 'wilderness',
    starter: false,
  },
  {
    id: 'eq-field-toolkit',
    name: 'Field Repair Toolkit',
    category: 'tools',
    description:
      'Standard engineering wrench, multimeter, and patch kit for repairing damaged barriers and salvage crates.',
    abilityHint: 'Press 4 to apply a quick field repair pulse (+15 HP if holding a Medkit).',
    keybind: '4',
    iconName: 'Wrench',
    starter: true,
  },
  {
    id: 'eq-generator-kit',
    name: 'Generator Repair Kit',
    category: 'tools',
    description:
      'Heavy-duty C-region calibration rig capable of restarting turbine controls and clearing barricades faster.',
    abilityHint: 'Press 4 to trigger emergency repair and restore stamina.',
    keybind: '4',
    iconName: 'Wrench',
    sourceMissionId: 'c-1',
    regionId: 'iron',
  },
  {
    id: 'eq-weather-suit',
    name: 'Thermal Weather Suit',
    category: 'protection',
    description:
      'Insulated layered shell protecting against extreme cold, storm winds, and drifting wildfire embers.',
    abilityHint: 'Passively reduces weather and disaster damage by 65%.',
    iconName: 'Shield',
    sourceMissionId: 'py-2',
    regionId: 'wilderness',
    protectionValue: 65,
  },
  {
    id: 'eq-security-card',
    name: 'Security Access Card',
    category: 'protection',
    description:
      'Authorized smart badge granting clearance across Neon District checkpoints and hardened enclosures.',
    abilityHint: 'Passively grants +30% environmental defense and gate clearance.',
    iconName: 'KeyRound',
    sourceMissionId: 'java-2',
    regionId: 'neon',
    protectionValue: 30,
  },
  {
    id: 'eq-pulse-flare',
    name: 'Acoustic Defense Flare',
    category: 'defense',
    description:
      'Non-lethal high-frequency strobe that startles Stalkers, Hunters, and Night Prowlers and breaks pursuit.',
    abilityHint: 'Press 5 to emit a bright repelling shockwave against nearby creatures.',
    keybind: '5',
    iconName: 'Zap',
    starter: true,
  },
  {
    id: 'eq-wrist-interface',
    name: 'Interactive Wrist Interface',
    category: 'defense',
    description:
      'Enhanced wrist terminal linking scanner telemetry, stealth pulse timing, and remote network controls.',
    abilityHint: 'Press 5 to trigger an expanded defense & stealth pulse.',
    keybind: '5',
    iconName: 'Cpu',
    sourceMissionId: 'js-1',
    regionId: 'digital',
  },
];

export const RESOURCE_ITEMS: ResourceItem[] = [
  {
    id: 'res-scrap',
    name: 'Salvaged Scrap',
    description: 'Structural alloy used to repair highway barriers, towers, and machinery.',
    unitValue: 1,
  },
  {
    id: 'res-copper',
    name: 'Copper Relay Wire',
    description: 'Conductive cabling recovered from abandoned outposts and utility boxes.',
    unitValue: 2,
  },
  {
    id: 'res-chip',
    name: 'Control Microchip',
    description: 'Compact logic processor needed to stabilize smart infrastructure.',
    unitValue: 3,
  },
  {
    id: 'res-cell',
    name: 'Power Cell',
    description: 'High-density battery fueling drones, headlights, and portable terminals.',
    unitValue: 2,
  },
  {
    id: 'res-medkit',
    name: 'Field Medkit',
    description: 'Emergency trauma pack restoring +40 Health immediately when used.',
    unitValue: 4,
  },
  {
    id: 'res-shard',
    name: 'Origin Data Shard',
    description: 'Encrypted storage fragment left by the central research organization.',
    unitValue: 10,
  },
];

export function getEquipmentById(id: string): EquipmentItem | undefined {
  return EQUIPMENT_ITEMS.find((e) => e.id === id);
}

export function getResourceById(id: string): ResourceItem | undefined {
  return RESOURCE_ITEMS.find((r) => r.id === id);
}
