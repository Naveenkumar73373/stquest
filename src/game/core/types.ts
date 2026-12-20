export type RegionId =
  | 'wilderness'
  | 'neon'
  | 'iron'
  | 'digital'
  | 'origin';

export type LanguageId = 'python' | 'java' | 'c' | 'javascript' | 'origin';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type EquipmentCategory =
  | 'scanner'
  | 'drone'
  | 'vehicle'
  | 'tools'
  | 'protection'
  | 'defense';

export type WeatherType =
  | 'golden'
  | 'clear'
  | 'storm'
  | 'wildfire'
  | 'flood'
  | 'cold'
  | 'earthquake'
  | 'tornado'
  | 'tsunami';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface WorldLandmark {
  id: string;
  regionId: RegionId;
  name: string;
  kind:
    | 'settlement'
    | 'tower'
    | 'facility'
    | 'shop'
    | 'bridge'
    | 'tunnel'
    | 'terminal'
    | 'garage'
    | 'gate';
  position: Vec3;
  description: string;
  missionId?: string;
}

export interface RegionDefinition {
  id: RegionId;
  name: string;
  shortName: string;
  language: LanguageId;
  languageLabel: string;
  tagline: string;
  description: string;
  storyHook: string;
  accentHex: string;
  center: { x: number; z: number };
  radius: number;
  spawn: Vec3;
  spawnYaw: number;
  recommendedColor: string;
  bridgeToOrigin: {
    start: { x: number; z: number };
    end: { x: number; z: number };
    width: number;
    name: string;
    connectionType: 'bridge' | 'tunnel' | 'corridor' | 'road';
  };
  missionIds: string[];
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: EquipmentCategory;
  description: string;
  abilityHint: string;
  keybind?: string;
  iconName: string;
  sourceMissionId?: string;
  regionId?: RegionId;
  protectionValue?: number;
  starter?: boolean;
}

export interface ResourceItem {
  id: string;
  name: string;
  description: string;
  unitValue: number;
}

export interface McqQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CodeTestCase {
  id: string;
  label: string;
  inputValues?: Record<string, string>;
  expectedOutputIncludes?: string[];
  expectedPatterns?: string[];
  expectedVariables?: Record<string, string | number | boolean>;
  hint: string;
}

export type DisasterEventId =
  | 'tsunami'
  | 'wildfire'
  | 'predator'
  | 'tornado'
  | 'storm'
  | 'mine_collapse'
  | 'gas_leak'
  | 'robot_outbreak'
  | 'breach';

export type MissionStage =
  | 'locked'
  | 'available'
  | 'accepted'
  | 'code_passed'
  | 'completed';

export interface MissionStepDef {
  id: string;
  label: string;
  kind: 'reach' | 'scan' | 'code' | 'action' | 'safe';
}

export interface MissionProgressState {
  stage: MissionStage;
  completedStepIds: string[];
}

export interface MissionDefinition {
  id: string;
  regionId: RegionId;
  language: LanguageId;
  order: number;
  title: string;
  subtitle: string;
  concepts: string[];
  terminalId: string;
  npcId: string;
  location: Vec3;
  actionLocation?: Vec3;
  actionLabel?: string;
  safeZone?: Vec3;
  disasterEvent?: DisasterEventId;
  dangerSummary?: string;
  steps?: MissionStepDef[];
  storyIntro: string;
  npcDialogue: string[];
  objective: string;
  explanation: {
    beginner: string;
    intermediate: string;
    advanced: string;
  };
  alternateAnalogy: string;
  realLifeExample: string;
  syntaxSummary: string;
  exampleCode: string;
  lineByLine: Array<{ line: string; explanation: string }>;
  guidedPrompt: string;
  starterCode: string;
  solutionCode: string;
  hints: string[];
  testCases: CodeTestCase[];
  mcqs: McqQuestion[];
  rewardEquipmentId: string;
  rewardLabel: string;
  rewardDescription: string;
  xpReward: number;
  unlocksRouteId?: string;
  inWorldEffect: string;
}

export interface NpcDefinition {
  id: string;
  name: string;
  role:
    | 'Survivor'
    | 'Engineer'
    | 'Scientist'
    | 'Shopkeeper'
    | 'Security Guard'
    | 'Farmer'
    | 'Driver'
    | 'Worker';
  regionId: RegionId;
  position: Vec3;
  patrolRadius: number;
  suitColor: string;
  accentColor: string;
  greeting: string;
  lines: string[];
  missionId?: string;
  isShop?: boolean;
  shopOffers?: Array<{
    resourceId: string;
    costScrap: number;
    amount: number;
    label: string;
  }>;
}

export interface LanguageProgress {
  completedMissionIds: string[];
  currentDifficulty: DifficultyLevel;
  totalAttempts: number;
  totalMistakes: number;
  consecutiveMistakes: number;
  consecutiveSuccesses: number;
  xp: number;
}

export interface WorldWaypoint {
  x: number;
  z: number;
  label: string;
}

export interface SaveState {
  version: number;
  lastSavedAt: number;
  hasEnteredWorld: boolean;
  player: {
    position: Vec3;
    yaw: number;
    health: number;
    maxHealth: number;
    stamina: number;
    maxStamina: number;
    level: number;
    xp: number;
    currentRegion: RegionId;
    flashlightOn: boolean;
    crouching: boolean;
  };
  unlockedEquipmentIds: string[];
  equippedByCategory: Partial<Record<EquipmentCategory, string>>;
  inventory: Record<string, number>;
  completedMissionIds: string[];
  activeMissionId: string | null;
  missionStates: Record<string, MissionProgressState>;
  discoveredLandmarkIds: string[];
  unlockedRouteIds: string[];
  repairedStructures: string[];
  openedCrateIds: string[];
  achievements: string[];
  languageProgress: Record<LanguageId, LanguageProgress>;
  customWaypoint: WorldWaypoint | null;
  settings: {
    soundEnabled: boolean;
    mouseSensitivity: number;
    invertY: boolean;
    shadowsEnabled: boolean;
    timeOfDay: number; // 0..24 hours
    autoTimeCycle: boolean;
    weatherOverride: WeatherType | 'auto';
  };
}

export interface InteractionPrompt {
  id: string;
  kind: 'npc' | 'terminal' | 'crate' | 'gate' | 'vehicle' | 'exit_vehicle' | 'mission_action';
  label: string;
  sublabel: string;
  keyLabel: string;
  missionId?: string;
  npcId?: string;
  crateId?: string;
  gateId?: string;
}

export interface HudMinimapEntity {
  x: number;
  z: number;
  kind: 'npc' | 'creature' | 'vehicle' | 'terminal' | 'crate' | 'landmark' | 'gate' | 'action';
  color?: string;
  label?: string;
  completed?: boolean;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  stamina: number;
  maxStamina: number;
  protection: number;
  currentRegion: RegionId;
  regionName: string;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  speed: number;
  isGrounded: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isDriving: boolean;
  isDroneActive: boolean;
  isFlashlightOn: boolean;
  isScannerPulsing: boolean;
  scannerResults: Array<{ label: string; kind: string; distance: number }>;
  weather: WeatherType;
  weatherLabel: string;
  disasterWarning: string | null;
  activeDisaster: DisasterEventId | null;
  timeOfDay: number;
  timeLabel: string;
  interaction: InteractionPrompt | null;
  activeMissionId: string | null;
  activeMissionDistance: number | null;
  activeMissionBearing: number | null;
  activeMissionStage: MissionStage;
  activeMissionSteps: Array<{ id: string; label: string; done: boolean }>;
  minimapEntities: HudMinimapEntity[];
  invulnerable: boolean;
  isDead: boolean;
  damageFlashId: number;
  damageSource: string | null;
  coldExposure: number; // 0..100
  pointerLocked: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
}

export interface GameSettings {
  soundEnabled: boolean;
  mouseSensitivity: number;
  invertY: boolean;
  shadowsEnabled: boolean;
  timeOfDay: number;
  autoTimeCycle: boolean;
  weatherOverride: WeatherType | 'auto';
}
