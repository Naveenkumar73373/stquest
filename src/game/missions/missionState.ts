import {
  MissionDefinition,
  MissionProgressState,
  MissionStage,
  MissionStepDef,
  RegionId,
  SaveState,
} from '../core/types';
import { getMissionsByRegion, getMissionById } from '../../data/missions';

/**
 * Returns default clear simple-English checklist steps for any mission
 * that doesn't specify custom steps.
 */
export function getMissionSteps(mission: MissionDefinition): MissionStepDef[] {
  if (mission.steps && mission.steps.length > 0) return mission.steps;
  return [
    { id: 'reach', label: 'Go to the mission terminal.', kind: 'reach' },
    { id: 'code', label: 'Finish the coding challenge and quiz.', kind: 'code' },
    {
      id: 'action',
      label: mission.actionLabel
        ? `${mission.actionLabel}.`
        : 'Activate the system switch.',
      kind: 'action',
    },
  ];
}

/**
 * Computes the authoritative stage of a mission enforcing strict sequential order.
 * Mission order > 1 stays 'locked' until order - 1 in the SAME region is completed.
 */
export function getMissionStage(
  mission: MissionDefinition,
  save: SaveState,
): MissionStage {
  if (save.completedMissionIds.includes(mission.id)) {
    return 'completed';
  }
  if (mission.order > 1) {
    const regionMissions = getMissionsByRegion(mission.regionId);
    const prev = regionMissions.find((m) => m.order === mission.order - 1);
    if (prev && !save.completedMissionIds.includes(prev.id)) {
      return 'locked';
    }
  }
  const stored = save.missionStates?.[mission.id];
  if (stored?.stage === 'code_passed') return 'code_passed';
  if (stored?.stage === 'accepted' || save.activeMissionId === mission.id) {
    return 'accepted';
  }
  return 'available';
}

export function isMissionUnlocked(
  mission: MissionDefinition,
  save: SaveState,
): boolean {
  return getMissionStage(mission, save) !== 'locked';
}

/**
 * Returns the first incomplete sequential mission in the given region
 * (or the last mission if all are done). Always keeps region & HUD synchronized!
 */
export function getCurrentMissionForRegion(
  regionId: RegionId,
  completedMissionIds: string[],
): MissionDefinition | null {
  const list = getMissionsByRegion(regionId);
  if (list.length === 0) return null;
  const next = list.find((m) => !completedMissionIds.includes(m.id));
  return next ?? list[list.length - 1];
}

/**
 * Ensures activeMissionId always matches the player's current region.
 */
export function resolveActiveMissionForState(
  save: SaveState,
): MissionDefinition | null {
  const current = getMissionById(save.activeMissionId);
  if (
    current &&
    current.regionId === save.player.currentRegion &&
    !save.completedMissionIds.includes(current.id) &&
    getMissionStage(current, save) !== 'locked'
  ) {
    return current;
  }
  const fallback = getCurrentMissionForRegion(
    save.player.currentRegion,
    save.completedMissionIds,
  );
  if (fallback && !save.completedMissionIds.includes(fallback.id)) {
    return fallback;
  }
  return null;
}

export function getStepProgress(
  mission: MissionDefinition,
  save: SaveState,
): Array<{ id: string; label: string; done: boolean }> {
  const steps = getMissionSteps(mission);
  const doneAll = save.completedMissionIds.includes(mission.id);
  const stored: MissionProgressState | undefined = save.missionStates?.[mission.id];
  const stage = getMissionStage(mission, save);

  return steps.map((step) => {
    if (doneAll) return { id: step.id, label: step.label, done: true };
    if (step.kind === 'code' && stage === 'code_passed') {
      return { id: step.id, label: step.label, done: true };
    }
    const explicitlyDone = stored?.completedStepIds.includes(step.id) ?? false;
    return { id: step.id, label: step.label, done: explicitlyDone };
  });
}

/**
 * Computes the next world coordinate the player should walk/drive toward.
 */
export function getMissionTargetPoint(
  mission: MissionDefinition,
  save: SaveState,
): { x: number; y: number; z: number; label: string } {
  const stage = getMissionStage(mission, save);
  if (stage === 'code_passed') {
    if (mission.actionLocation) {
      return {
        ...mission.actionLocation,
        label: mission.actionLabel ?? 'Activate Control',
      };
    }
    if (mission.safeZone) {
      return { ...mission.safeZone, label: 'Safe Zone' };
    }
  }
  return { ...mission.location, label: mission.title };
}
