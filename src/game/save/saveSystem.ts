import { LanguageId, LanguageProgress, SaveState } from '../core/types';
import { REGIONS } from '../../data/regions';

const SAVE_KEY = 'the_broken_world_save_v1';

function emptyLangProgress(): LanguageProgress {
  return {
    completedMissionIds: [],
    currentDifficulty: 'beginner',
    totalAttempts: 0,
    totalMistakes: 0,
    consecutiveMistakes: 0,
    consecutiveSuccesses: 0,
    xp: 0,
  };
}

export function createInitialSaveState(): SaveState {
  const wildernessSpawn = REGIONS.wilderness.spawn;
  return {
    version: 1,
    lastSavedAt: Date.now(),
    hasEnteredWorld: false,
    player: {
      position: { ...wildernessSpawn },
      yaw: REGIONS.wilderness.spawnYaw,
      health: 100,
      maxHealth: 100,
      stamina: 100,
      maxStamina: 100,
      level: 1,
      xp: 0,
      currentRegion: 'wilderness',
      flashlightOn: false,
      crouching: false,
    },
    unlockedEquipmentIds: [
      'eq-basic-scanner',
      'eq-field-toolkit',
      'eq-pulse-flare',
    ],
    equippedByCategory: {
      scanner: 'eq-basic-scanner',
      tools: 'eq-field-toolkit',
      defense: 'eq-pulse-flare',
    },
    inventory: {
      'res-scrap': 4,
      'res-copper': 2,
      'res-cell': 2,
      'res-medkit': 2,
    },
    completedMissionIds: [],
    activeMissionId: 'py-1',
    missionStates: {},
    discoveredLandmarkIds: ['lm-wild-camp', 'lm-wild-radio', 'lm-origin-citadel'],
    unlockedRouteIds: [],
    repairedStructures: [],
    openedCrateIds: [],
    achievements: [],
    languageProgress: {
      python: emptyLangProgress(),
      java: emptyLangProgress(),
      c: emptyLangProgress(),
      javascript: emptyLangProgress(),
      origin: emptyLangProgress(),
    },
    customWaypoint: null,
    settings: {
      soundEnabled: true,
      mouseSensitivity: 1.0,
      invertY: false,
      shadowsEnabled: true,
      timeOfDay: 17.35, // Golden hour matching supplied reference valley
      autoTimeCycle: false,
      weatherOverride: 'golden',
    },
  };
}

export function loadSaveState(): SaveState {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSaveState();
    const parsed = JSON.parse(raw) as Partial<SaveState>;
    const base = createInitialSaveState();
    return {
      ...base,
      ...parsed,
      missionStates: parsed.missionStates ?? {},
      player: { ...base.player, ...(parsed.player ?? {}) },
      equippedByCategory: {
        ...base.equippedByCategory,
        ...(parsed.equippedByCategory ?? {}),
      },
      inventory: { ...base.inventory, ...(parsed.inventory ?? {}) },
      languageProgress: {
        python: { ...base.languageProgress.python, ...(parsed.languageProgress?.python ?? {}) },
        java: { ...base.languageProgress.java, ...(parsed.languageProgress?.java ?? {}) },
        c: { ...base.languageProgress.c, ...(parsed.languageProgress?.c ?? {}) },
        javascript: { ...base.languageProgress.javascript, ...(parsed.languageProgress?.javascript ?? {}) },
        origin: { ...base.languageProgress.origin, ...(parsed.languageProgress?.origin ?? {}) },
      },
      settings: { ...base.settings, ...(parsed.settings ?? {}) },
    };
  } catch {
    return createInitialSaveState();
  }
}

export function persistSaveState(state: SaveState): SaveState {
  const stamped: SaveState = {
    ...state,
    lastSavedAt: Date.now(),
  };
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(stamped));
  } catch {
    // Ignore storage quota errors gracefully
  }
  return stamped;
}

export function clearSaveState(): SaveState {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
  return createInitialSaveState();
}

export function calculateLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 200) + 1);
}

export function getRegionCompletion(
  save: SaveState,
  language: LanguageId,
  totalMissions: number,
): { done: number; total: number; pct: number } {
  const lp = save.languageProgress[language];
  const done = lp ? lp.completedMissionIds.length : 0;
  return {
    done,
    total: totalMissions,
    pct: totalMissions > 0 ? Math.round((done / totalMissions) * 100) : 0,
  };
}
