import { useCallback, useEffect, useRef, useState } from 'react';
import {
  GameSettings,
  HudSnapshot,
  MissionDefinition,
  RegionId,
  SaveState,
  ToastMessage,
} from './game/core/types';
import {
  calculateLevelFromXp,
  clearSaveState,
  loadSaveState,
  persistSaveState,
} from './game/save/saveSystem';
import { BrokenWorldEngine } from './game/core/gameEngine';
import { recordAttemptResult } from './learning/adaptive';
import { getMissionById, getMissionsByRegion } from './data/missions';
import { NPCS } from './data/npcs';
import { getEquipmentById } from './data/equipment';
import { REGIONS, ROUTE_GATES } from './data/regions';
import { CheckCircle2, Trophy } from 'lucide-react';
import {
  getCurrentMissionForRegion,
  getMissionStage,
  resolveActiveMissionForState,
} from './game/missions/missionState';
import { LandingScreen } from './ui/landing/LandingScreen';
import { RegionSelectModal } from './ui/landing/RegionSelectModal';
import { GameHUD } from './ui/hud/GameHUD';
import { LearningTerminal } from './ui/terminal/LearningTerminal';
import { WorldMapModal } from './ui/map/WorldMapModal';
import { InventoryModal } from './ui/inventory/InventoryModal';
import { JournalModal } from './ui/journal/JournalModal';
import { NpcDialogueModal } from './ui/npc/NpcDialogueModal';
import { PauseAndSettings } from './ui/settings/PauseAndSettings';
import { ErrorBoundary } from './ui/common/ErrorBoundary';
import { FirebaseProvider, useFirebaseAuth } from './firebase/AuthContext';
import { syncMissionCompletionToCloud } from './firebase/platformService';
import { PlatformShell } from './ui/platform/PlatformShell';
import { LevelUpAndBadgeToast } from './ui/platform/LevelUpAndBadgeToast';

type ActiveOverlay =
  | null
  | 'regions'
  | 'inventory'
  | 'map'
  | 'journal'
  | 'pause'
  | 'terminal'
  | 'npc'
  | 'platform';

export default function App() {
  return (
    <ErrorBoundary>
      <FirebaseProvider>
        <AppContent />
      </FirebaseProvider>
    </ErrorBoundary>
  );
}

function AppContent() {
  const { user, applyRewardOutcome } = useFirebaseAuth();
  const [save, setSave] = useState<SaveState>(() => {
    const loaded = loadSaveState();
    const synced = resolveActiveMissionForState(loaded);
    if (synced && synced.id !== loaded.activeMissionId) {
      return { ...loaded, activeMissionId: synced.id };
    }
    return loaded;
  });
  const [inWorld, setInWorld] = useState(false);
  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [activeTerminalMissionId, setActiveTerminalMissionId] = useState<string | null>(null);
  const [activeNpcId, setActiveNpcId] = useState<string | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [webglLost, setWebglLost] = useState(false);
  const [completionBanner, setCompletionBanner] = useState<{
    title: string;
    reward: string;
    xp: number;
    nextTitle: string | null;
    nextOrder: number | null;
  } | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BrokenWorldEngine | null>(null);
  const saveRef = useRef(save);
  saveRef.current = save;
  const completeMissionFinalRef = useRef<(m: MissionDefinition) => void>(() => {});

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    [],
  );

  const commitSave = useCallback((updater: (prev: SaveState) => SaveState) => {
    setSave((prev) => {
      const next = persistSaveState(updater(prev));
      saveRef.current = next;
      engineRef.current?.syncSaveState(next);
      return next;
    });
  }, []);

  // Mount Three.js engine once when entering world
  useEffect(() => {
    if (!inWorld || !canvasMountRef.current) return;
    setWebglLost(false);
    const engine = new BrokenWorldEngine(canvasMountRef.current, saveRef.current, {
      onHudUpdate: (snap) => setHud(snap),
      onInteractNpc: (npcId) => {
        setActiveNpcId(npcId);
        setOverlay('npc');
      },
      onOpenTerminal: (missionId) => {
        const m = getMissionById(missionId);
        if (!m) return;
        const stage = getMissionStage(m, saveRef.current);
        if (stage === 'locked') {
          pushToast(
            'Mission Locked',
            `Complete Mission ${m.order - 1} in ${REGIONS[m.regionId].shortName} first.`,
            'warning',
          );
          return;
        }
        setActiveTerminalMissionId(missionId);
        commitSave((prev) => ({ ...prev, activeMissionId: missionId }));
        setOverlay('terminal');
      },
      onCompleteMissionAction: (missionId) => {
        const m = getMissionById(missionId);
        if (m) completeMissionFinalRef.current(m);
      },
      onMarkMissionStep: (missionId, stepId) => {
        commitSave((prev) => {
          const cur = prev.missionStates?.[missionId] ?? { stage: 'accepted', completedStepIds: [] };
          if (cur.completedStepIds.includes(stepId)) return prev;
          return {
            ...prev,
            missionStates: {
              ...prev.missionStates,
              [missionId]: {
                ...cur,
                completedStepIds: [...cur.completedStepIds, stepId],
              },
            },
          };
        });
      },
      onOpenCrate: (crateId, scrap, medkit, chip) => {
        commitSave((prev) => ({
          ...prev,
          openedCrateIds: prev.openedCrateIds.includes(crateId)
            ? prev.openedCrateIds
            : [...prev.openedCrateIds, crateId],
          inventory: {
            ...prev.inventory,
            'res-scrap': (prev.inventory['res-scrap'] ?? 0) + scrap,
            'res-medkit': (prev.inventory['res-medkit'] ?? 0) + (medkit ? 1 : 0),
            'res-chip': (prev.inventory['res-chip'] ?? 0) + (chip ? 1 : 0),
          },
        }));
        pushToast(
          'Salvage Collected',
          `+${scrap} Scrap${medkit ? ', +1 Medkit' : ''}${chip ? ', +1 Microchip' : ''}`,
          'success',
        );
      },
      onTryOpenGate: (gateId) => {
        const gateDef = ROUTE_GATES.find((g) => g.id === gateId);
        if (!gateDef) return;
        const scrap = saveRef.current.inventory['res-scrap'] ?? 0;
        if (scrap >= gateDef.requiredScrap) {
          commitSave((prev) => ({
            ...prev,
            unlockedRouteIds: prev.unlockedRouteIds.includes(gateId)
              ? prev.unlockedRouteIds
              : [...prev.unlockedRouteIds, gateId],
            inventory: {
              ...prev.inventory,
              'res-scrap': Math.max(0, (prev.inventory['res-scrap'] ?? 0) - gateDef.requiredScrap),
            },
          }));
          pushToast('Route Restored', `${gateDef.name} is now open!`, 'success');
        } else {
          pushToast(
            'Insufficient Scrap',
            `Need ${gateDef.requiredScrap} Scrap (or complete the linked mission).`,
            'warning',
          );
        }
      },
      onRegionChanged: (regionId) => {
        commitSave((prev) => {
          const nextM = getCurrentMissionForRegion(regionId, prev.completedMissionIds);
          return {
            ...prev,
            activeMissionId: nextM?.id ?? prev.activeMissionId,
            player: { ...prev.player, currentRegion: regionId },
          };
        });
      },
      onToast: (title, detail, tone) => pushToast(title, detail, tone),
      onRequestSavePosition: (pos, yaw, region, health) => {
        commitSave((prev) => ({
          ...prev,
          player: {
            ...prev.player,
            position: pos,
            yaw,
            currentRegion: region,
            health,
          },
        }));
      },
      onDiscoverLandmark: (landmarkId, name) => {
        if (saveRef.current.discoveredLandmarkIds.includes(landmarkId)) return;
        commitSave((prev) => {
          if (prev.discoveredLandmarkIds.includes(landmarkId)) return prev;
          const nextXp = prev.player.xp + 25;
          return {
            ...prev,
            discoveredLandmarkIds: [...prev.discoveredLandmarkIds, landmarkId],
            player: {
              ...prev.player,
              xp: nextXp,
              level: calculateLevelFromXp(nextXp),
            },
          };
        });
        pushToast('Landmark Discovered', `${name} (+25 XP)`, 'info');
      },
      onContextLost: () => setWebglLost(true),
    });

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [inWorld, commitSave, pushToast]);

  // Pause simulation when modal overlay is active (keep terminal open with paused movement)
  useEffect(() => {
    engineRef.current?.setPaused(overlay !== null);
  }, [overlay]);

  // Global keyboard shortcuts (Tab, M, J, Escape)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (e.code === 'Escape') {
        if (overlay) {
          e.preventDefault();
          setOverlay(null);
        } else if (inWorld) {
          e.preventDefault();
          setOverlay('pause');
        }
        return;
      }
      if (!inWorld || typing) return;
      if (e.code === 'Tab') {
        e.preventDefault();
        setOverlay((curr) => (curr === 'inventory' ? null : 'inventory'));
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        setOverlay((curr) => (curr === 'map' ? null : 'map'));
      } else if (e.code === 'KeyJ') {
        e.preventDefault();
        setOverlay((curr) => (curr === 'journal' ? null : 'journal'));
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setOverlay((curr) => (curr === 'platform' ? null : 'platform'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inWorld, overlay]);

  const handleEnterWorld = (targetRegion?: RegionId) => {
    if (targetRegion) {
      const reg = REGIONS[targetRegion];
      commitSave((prev) => {
        const nextM = getCurrentMissionForRegion(targetRegion, prev.completedMissionIds);
        return {
          ...prev,
          hasEnteredWorld: true,
          activeMissionId: nextM?.id ?? prev.activeMissionId,
          player: {
            ...prev.player,
            position: { ...reg.spawn },
            yaw: reg.spawnYaw,
            currentRegion: targetRegion,
          },
        };
      });
      if (inWorld && engineRef.current) {
        engineRef.current.teleportToRegion(targetRegion);
      } else {
        setInWorld(true);
      }
    } else {
      commitSave((prev) => {
        const nextM = getCurrentMissionForRegion(
          prev.player.currentRegion,
          prev.completedMissionIds,
        );
        return {
          ...prev,
          hasEnteredWorld: true,
          activeMissionId: nextM?.id ?? prev.activeMissionId,
        };
      });
      setInWorld(true);
    }
    setOverlay(null);
  };

  const handleRecordAttempt = (mission: MissionDefinition, succeeded: boolean) => {
    commitSave((prev) => ({
      ...prev,
      languageProgress: {
        ...prev.languageProgress,
        [mission.language]: recordAttemptResult(
          prev.languageProgress[mission.language],
          succeeded,
        ),
      },
    }));
  };

  // Phase 1: Passing Code Lab + Quiz unlocks the physical in-world switch/lever!
  const handleCompleteMission = (mission: MissionDefinition) => {
    if (mission.actionLocation) {
      commitSave((prev) => {
        if (prev.completedMissionIds.includes(mission.id)) return prev;
        const cur = prev.missionStates?.[mission.id] ?? { stage: 'accepted', completedStepIds: [] };
        const stepsDone = cur.completedStepIds.includes('code')
          ? cur.completedStepIds
          : [...cur.completedStepIds, 'code'];
        return {
          ...prev,
          activeMissionId: mission.id,
          missionStates: {
            ...prev.missionStates,
            [mission.id]: { stage: 'code_passed', completedStepIds: stepsDone },
          },
        };
      });
      pushToast(
        'Code Ready!',
        `Now follow the green beacon to ${mission.actionLabel ?? 'activate the control'} (Press E).`,
        'success',
      );
      setOverlay(null);
      return;
    }
    handleCompleteMissionFinal(mission);
  };

  // Phase 2: Performing the real in-world action stops the disaster, grants reward & unlocks NEXT mission!
  const handleCompleteMissionFinal = useCallback(
    (mission: MissionDefinition) => {
      const regionList = getMissionsByRegion(mission.regionId);
      const nextMission = regionList.find((m) => m.order === mission.order + 1) ?? null;

      commitSave((prev) => {
        if (prev.completedMissionIds.includes(mission.id)) return prev;
        const newXp = prev.player.xp + mission.xpReward;
        const rewardItem = getEquipmentById(mission.rewardEquipmentId);
        const nextUnlockedEq = prev.unlockedEquipmentIds.includes(mission.rewardEquipmentId)
          ? prev.unlockedEquipmentIds
          : [...prev.unlockedEquipmentIds, mission.rewardEquipmentId];
        const nextEquipped = rewardItem
          ? { ...prev.equippedByCategory, [rewardItem.category]: rewardItem.id }
          : prev.equippedByCategory;
        const nextRoutes =
          mission.unlocksRouteId && !prev.unlockedRouteIds.includes(mission.unlocksRouteId)
            ? [...prev.unlockedRouteIds, mission.unlocksRouteId]
            : prev.unlockedRouteIds;
        const lp = prev.languageProgress[mission.language];
        const nextLangCompleted = lp.completedMissionIds.includes(mission.id)
          ? lp.completedMissionIds
          : [...lp.completedMissionIds, mission.id];
        const achievementName =
          mission.id === 'origin-1'
            ? 'Origin Architect'
            : mission.order === 1
            ? `First Victory (${mission.language.toUpperCase()})`
            : null;

        return {
          ...prev,
          activeMissionId: nextMission?.id ?? mission.id,
          player: {
            ...prev.player,
            xp: newXp,
            level: calculateLevelFromXp(newXp),
          },
          completedMissionIds: [...prev.completedMissionIds, mission.id],
          missionStates: {
            ...prev.missionStates,
            [mission.id]: { stage: 'completed', completedStepIds: ['reach', 'scan', 'code', 'action'] },
          },
          unlockedEquipmentIds: nextUnlockedEq,
          equippedByCategory: nextEquipped,
          unlockedRouteIds: nextRoutes,
          achievements:
            achievementName && !prev.achievements.includes(achievementName)
              ? [...prev.achievements, achievementName]
              : prev.achievements,
          languageProgress: {
            ...prev.languageProgress,
            [mission.language]: {
              ...lp,
              completedMissionIds: nextLangCompleted,
              xp: lp.xp + mission.xpReward,
            },
          },
        };
      });
      setCompletionBanner({
        title: mission.title,
        reward: mission.rewardLabel,
        xp: mission.xpReward,
        nextTitle: nextMission?.title ?? null,
        nextOrder: nextMission?.order ?? null,
      });
      pushToast(
        `Mission Complete: ${mission.title}`,
        nextMission
          ? `Reward: ${mission.rewardLabel} (+${mission.xpReward} XP) · Unlocked: ${nextMission.title}`
          : `Reward: ${mission.rewardLabel} (+${mission.xpReward} XP)`,
        'success',
      );
      if (user) {
        void syncMissionCompletionToCloud(user.uid, mission.id, mission.title, mission.xpReward)
          .then((outcome) => applyRewardOutcome(outcome))
          .catch((err) => console.warn('Cloud mission sync skipped:', err));
      }
    },
    [commitSave, pushToast, user, applyRewardOutcome],
  );
  completeMissionFinalRef.current = handleCompleteMissionFinal;

  const handleEquipItem = (itemId: string) => {
    const item = getEquipmentById(itemId);
    if (!item) return;
    commitSave((prev) => ({
      ...prev,
      equippedByCategory: {
        ...prev.equippedByCategory,
        [item.category]: item.id,
      },
    }));
    pushToast('Equipment Active', item.name, 'info');
  };

  const handleUseMedkit = () => {
    if ((save.inventory['res-medkit'] ?? 0) <= 0) return;
    commitSave((prev) => ({
      ...prev,
      inventory: {
        ...prev.inventory,
        'res-medkit': Math.max(0, (prev.inventory['res-medkit'] ?? 0) - 1),
      },
      player: {
        ...prev.player,
        health: Math.min(prev.player.maxHealth, prev.player.health + 40),
      },
    }));
    engineRef.current?.healPlayer(40);
    pushToast('Field Medkit Used', '+40 Health restored.', 'success');
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    commitSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const activeMission = getMissionById(activeTerminalMissionId);
  const activeNpc = NPCS.find((n) => n.id === activeNpcId) ?? null;

  return (
    <div className="relative w-full h-full bg-[#080F20] overflow-hidden">
      {/* Isolated WebGL mount container outside React HUD overlays */}
      {inWorld && <div ref={canvasMountRef} className="absolute inset-0 w-full h-full touch-none" />}

      {webglLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20] text-center p-8">
          <div>
            <h2 className="text-2xl font-bold text-white mb-2">Graphics Context Interrupted</h2>
            <p className="text-sm text-[#BFB2DC] mb-5">
              Reload the world to restore the 3D viewport. Your saved progress is safe.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#7842B5] text-white rounded-md text-sm font-semibold cursor-pointer"
            >
              Reload World
            </button>
          </div>
        </div>
      )}

      {/* Landing Screen */}
      {!inWorld && (
        <LandingScreen
          save={save}
          onEnterWorld={() => handleEnterWorld()}
          onOpenRegions={() => setOverlay('regions')}
          onOpenPlatform={() => setOverlay('platform')}
          onOpenSettings={() => setOverlay('pause')}
        />
      )}

      {/* In-Game HUD */}
      {inWorld && (
        <GameHUD
          hud={hud}
          save={save}
          toasts={toasts}
          onScanner={() => engineRef.current?.triggerScanner()}
          onDrone={() => engineRef.current?.toggleDrone()}
          onVehicle={() => engineRef.current?.toggleVehicleOrSummon()}
          onRepair={() => engineRef.current?.triggerRepairTool()}
          onFlare={() => engineRef.current?.triggerDefensiveFlare()}
          onFlashlight={() => engineRef.current?.toggleFlashlight()}
          onOpenInventory={() => setOverlay('inventory')}
          onOpenMap={() => setOverlay('map')}
          onOpenJournal={() => setOverlay('journal')}
          onOpenPlatform={() => setOverlay('platform')}
          onOpenPause={() => setOverlay('pause')}
          onInteract={() => engineRef.current?.triggerInteract()}
          onRespawn={() => engineRef.current?.respawnPlayer()}
          onTouchMove={(rx, fy) => engineRef.current?.setTouchMove(rx, fy)}
          onTouchSprint={(active) => engineRef.current?.setTouchSprint(active)}
          onTouchJump={() => engineRef.current?.triggerTouchJump()}
        />
      )}

      {/* Modals & Contextual Overlays */}
      {overlay === 'regions' && (
        <RegionSelectModal
          save={save}
          onSelectRegion={(rid) => handleEnterWorld(rid)}
          onClose={() => setOverlay(null)}
        />
      )}

      {overlay === 'terminal' && activeMission && (
        <LearningTerminal
          mission={activeMission}
          save={save}
          onClose={() => setOverlay(null)}
          onRecordAttempt={handleRecordAttempt}
          onCompleteMission={handleCompleteMission}
        />
      )}

      {overlay === 'npc' && activeNpc && (
        <NpcDialogueModal
          npc={activeNpc}
          save={save}
          onClose={() => setOverlay(null)}
          onAcceptMission={(missionId) => {
            commitSave((prev) => ({ ...prev, activeMissionId: missionId }));
            setActiveTerminalMissionId(missionId);
            setOverlay('terminal');
          }}
          onBuyOffer={(resourceId, costScrap, amount, label) => {
            commitSave((prev) => ({
              ...prev,
              inventory: {
                ...prev.inventory,
                'res-scrap': Math.max(0, (prev.inventory['res-scrap'] ?? 0) - costScrap),
                [resourceId]: (prev.inventory[resourceId] ?? 0) + amount,
              },
            }));
            pushToast('Purchased', label, 'success');
          }}
        />
      )}

      {overlay === 'map' && (
        <WorldMapModal
          save={save}
          hud={hud}
          onClose={() => setOverlay(null)}
          onFastTravel={(rid) => handleEnterWorld(rid)}
          onSetWaypoint={(x, z) => {
            commitSave((prev) => ({
              ...prev,
              customWaypoint: { x, z, label: 'Waypoint' },
            }));
            pushToast('Waypoint Set', `Beacon placed at (${Math.round(x)}, ${Math.round(z)})`, 'info');
          }}
        />
      )}

      {overlay === 'inventory' && (
        <InventoryModal
          save={save}
          onClose={() => setOverlay(null)}
          onEquipItem={handleEquipItem}
          onUseMedkit={handleUseMedkit}
        />
      )}

      {overlay === 'journal' && (
        <JournalModal
          save={save}
          onClose={() => setOverlay(null)}
          onTrackMission={(m) => {
            if (getMissionStage(m, saveRef.current) === 'locked') {
              pushToast('Mission Locked', `Finish Mission ${m.order - 1} first.`, 'warning');
              return;
            }
            commitSave((prev) => ({ ...prev, activeMissionId: m.id }));
            pushToast('Tracking Mission', m.title, 'info');
            setOverlay(null);
          }}
          onOpenMissionTerminal={(missionId) => {
            const m = getMissionById(missionId);
            if (m && getMissionStage(m, saveRef.current) === 'locked') {
              pushToast('Mission Locked', `Finish Mission ${m.order - 1} first.`, 'warning');
              return;
            }
            setActiveTerminalMissionId(missionId);
            setOverlay('terminal');
          }}
        />
      )}

      {overlay === 'pause' && (
        <PauseAndSettings
          save={save}
          inWorld={inWorld}
          onResume={() => setOverlay(null)}
          onSaveNow={() => {
            commitSave((prev) => prev);
            pushToast('Progress Saved', 'Saved to local browser storage.', 'success');
          }}
          onResetSave={() => {
            const fresh = clearSaveState();
            setSave(fresh);
            saveRef.current = fresh;
            setInWorld(false);
            setOverlay(null);
            pushToast('Save Reset', 'Starting fresh adventure.', 'info');
          }}
          onReturnTitle={() => {
            setInWorld(false);
            setOverlay(null);
          }}
          onUpdateSettings={handleUpdateSettings}
        />
      )}

      {overlay === 'platform' && (
        <PlatformShell
          save={save}
          onEnterWorld={(rid) => handleEnterWorld(rid)}
          onClose={() => setOverlay(null)}
          onToast={pushToast}
        />
      )}

      {/* Animated Level-Up & Badge Celebrations */}
      <LevelUpAndBadgeToast />

      {/* Mission Completed Celebration & Next Mission Reveal */}
      {completionBanner && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/82 p-6 pointer-events-auto">
          <div className="w-full max-w-md bg-[#110C20] border border-[#4FF2A1]/60 rounded-xl p-7 text-center shadow-[0_0_60px_rgba(79,242,161,0.22)]">
            <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-[#10261E] border border-[#4FF2A1]/50 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-[#F3D299]" />
            </div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-[#4FF2A1] mb-1">
              Mission Complete
            </div>
            <h2
              className="text-2xl font-bold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {completionBanner.title}
            </h2>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#63E2A5] mb-4">
              <CheckCircle2 className="w-4 h-4" />
              <span>Progress saved · +{completionBanner.xp} XP</span>
            </div>

            <div className="p-3.5 rounded-md bg-[#1B1028] border border-[#F3D299]/30 text-sm text-[#F3D299] mb-4">
              Reward Unlocked: <strong>{completionBanner.reward}</strong>
            </div>

            {completionBanner.nextTitle && (
              <div className="p-3.5 rounded-md bg-[#1B1028] border border-[#A78ADB]/45 text-left mb-5">
                <div className="text-[11px] uppercase tracking-wider text-[#A78ADB]">
                  New Mission Revealed · Mission {String(completionBanner.nextOrder).padStart(2, '0')}
                </div>
                <div className="text-base font-bold text-white mt-0.5">
                  {completionBanner.nextTitle}
                </div>
                <div className="text-xs text-[#CFC4E8] mt-0.5">
                  Follow the new golden beacon on your map and compass.
                </div>
              </div>
            )}

            <button
              onClick={() => setCompletionBanner(null)}
              className="w-full px-6 py-3 text-sm font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
            >
              {completionBanner.nextTitle ? 'Begin Next Mission' : 'Continue Exploring'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
