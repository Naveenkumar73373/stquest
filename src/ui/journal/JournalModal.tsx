import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Circle,
  History,
  Play,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { MissionDefinition, RegionId, SaveState } from '../../game/core/types';
import { REGION_ORDER, REGIONS } from '../../data/regions';
import { getMissionsByRegion } from '../../data/missions';
import { getRegionCompletion } from '../../game/save/saveSystem';
import {
  getCurrentMissionForRegion,
  getMissionStage,
  getStepProgress,
} from '../../game/missions/missionState';

interface JournalModalProps {
  save: SaveState;
  onClose: () => void;
  onTrackMission: (mission: MissionDefinition) => void;
  onOpenMissionTerminal: (missionId: string) => void;
}

type JournalView = 'current' | 'history';

export const JournalModal: React.FC<JournalModalProps> = ({
  save,
  onClose,
  onTrackMission,
  onOpenMissionTerminal,
}) => {
  const [selectedRegion, setSelectedRegion] = useState<RegionId>(
    save.player.currentRegion,
  );
  const [view, setView] = useState<JournalView>('current');

  const reg = REGIONS[selectedRegion];
  const allRegionMissions = getMissionsByRegion(selectedRegion);
  const comp = getRegionCompletion(save, reg.language, allRegionMissions.length);
  const lp = save.languageProgress[reg.language];

  // STRICTLY ONLY show the current unlocked mission OR completed history!
  // Never expose any future locked main mission titles, descriptions, or cards.
  const currentMission = getCurrentMissionForRegion(
    selectedRegion,
    save.completedMissionIds,
  );
  const currentIsDone =
    currentMission !== null && save.completedMissionIds.includes(currentMission.id);
  const activeToShow = currentMission && !currentIsDone ? currentMission : null;
  const completedHistory = allRegionMissions.filter((m) =>
    save.completedMissionIds.includes(m.id),
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#080F20]/86 p-2 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#110C20] border border-[#7842B5]/50 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 bg-[#1B1028] border-b border-[#A78ADB]/20">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#A78ADB]" />
            <h2
              className="text-xl font-bold text-white"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Mission Journal
            </h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close journal"
            className="p-2 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-[#140E26] border-b border-[#A78ADB]/15">
          <div className="flex flex-wrap items-center gap-1.5">
            {REGION_ORDER.map((rid) => {
              const r = REGIONS[rid];
              const active = selectedRegion === rid;
              return (
                <button
                  key={rid}
                  onClick={() => setSelectedRegion(rid)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#7842B5] text-white'
                      : 'text-[#C5B9E0] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {r.shortName} ({r.languageLabel})
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0E091A] rounded-md border border-white/10">
            <button
              onClick={() => setView('current')}
              className={`px-3 py-1 text-xs rounded transition-colors cursor-pointer ${
                view === 'current'
                  ? 'bg-[#54218A] text-white font-semibold'
                  : 'text-[#B8AAD6] hover:text-white'
              }`}
            >
              Current Mission
            </button>
            <button
              onClick={() => setView('history')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded transition-colors cursor-pointer ${
                view === 'history'
                  ? 'bg-[#54218A] text-white font-semibold'
                  : 'text-[#B8AAD6] hover:text-white'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              Completed ({completedHistory.length})
            </button>
          </div>
        </div>

        {/* Progress Summary */}
        <div className="px-6 py-4 border-b border-white/5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-base font-semibold text-white">{reg.name}</div>
            <div className="text-xs text-[#BFB2DC] mt-0.5">
              Learning Tier:{' '}
              <span className="capitalize text-[#A78ADB]">{lp.currentDifficulty}</span> ·
              Completed: <span className="tnum">{comp.done}</span>
            </div>
          </div>
          <div className="w-56">
            <div className="flex justify-between text-xs text-[#D3C7EF] mb-1 tnum">
              <span>{comp.pct}% Region Restored</span>
              <span>{comp.done}/{comp.total}</span>
            </div>
            <div className="h-2 bg-[#080F20] rounded-full overflow-hidden">
              <div className="h-full bg-[#7842B5]" style={{ width: `${comp.pct}%` }} />
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto game-scroll">
          {view === 'current' && activeToShow && (() => {
            const stage = getMissionStage(activeToShow, save);
            const steps = getStepProgress(activeToShow, save);
            const firstOpen = steps.findIndex((s) => !s.done);
            const doneSteps = steps.filter((s) => s.done).length;
            const stepPct = steps.length > 0 ? Math.round((doneSteps / steps.length) * 100) : 0;

            return (
              <div className="rounded-lg border border-[#A78ADB]/45 bg-[#1B1028] p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#A78ADB] mb-1">
                      <span className="font-semibold uppercase tracking-wide">
                        Mission {String(activeToShow.order).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeToShow.concepts.join(', ')}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          stage === 'code_passed'
                            ? 'text-[#4FF2A1] font-medium'
                            : 'text-[#F3D299]'
                        }
                      >
                        {stage === 'code_passed' ? 'Switch Ready' : 'Active'}
                      </span>
                    </div>
                    <h3
                      className="text-2xl font-bold text-white"
                      style={{ fontFamily: 'var(--font-display)' }}
                    >
                      {activeToShow.title}
                    </h3>
                  </div>

                  <div className="text-right text-xs text-[#D3C7EF]">
                    <div className="text-[#F3D299] font-semibold">
                      Reward: {activeToShow.rewardLabel}
                    </div>
                    <div className="tnum text-[#BFB2DC]">+{activeToShow.xpReward} XP</div>
                  </div>
                </div>

                <p className="text-sm text-[#E4DCF7] leading-relaxed">
                  {activeToShow.storyIntro}
                </p>

                {activeToShow.dangerSummary && (
                  <div className="p-3.5 rounded-md bg-[#2B1D0E] border border-[#F2BE6B]/40 flex items-start gap-2.5 text-xs text-[#FFF0CE]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F2BE6B]" />
                    <div>
                      <div className="font-semibold text-[#F5BE73] mb-0.5">Current Danger</div>
                      <p>{activeToShow.dangerSummary}</p>
                    </div>
                  </div>
                )}

                <div className="p-4 rounded-md bg-[#110C20] border border-[#A78ADB]/20 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#A78ADB]">Objectives</span>
                    <span className="text-[#C7BBE3] tnum">{stepPct}% complete</span>
                  </div>
                  <div className="h-1.5 bg-[#080F20] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#4FF2A1] transition-all"
                      style={{ width: `${stepPct}%` }}
                    />
                  </div>
                  <ul className="space-y-2 pt-1">
                    {steps.map((step, idx) => {
                      const isCurrent = !step.done && idx === firstOpen;
                      return (
                        <li
                          key={step.id}
                          className={`flex items-start gap-2 text-sm px-2.5 py-1.5 rounded ${
                            step.done
                              ? 'text-[#63E2A5] line-through opacity-80'
                              : isCurrent
                              ? 'text-white font-medium bg-[#54218A]/45 border border-[#A78ADB]/35'
                              : 'text-[#CFC4E8]'
                          }`}
                        >
                          {step.done ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-[#63E2A5]" />
                          ) : (
                            <Circle
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                isCurrent ? 'text-[#F3D299]' : 'text-[#7F71A3]'
                              }`}
                            />
                          )}
                          <span>{step.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-xs text-[#9E92B8]">
                    Complete this mission to discover the next threat in {reg.shortName}.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onTrackMission(activeToShow)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs text-[#E4DDF5] bg-[#120D22] hover:bg-[#2a1940] border border-[#A78ADB]/30 rounded-md cursor-pointer"
                    >
                      <Target className="w-3.5 h-3.5 text-[#F3D299]" />
                      Track on HUD
                    </button>
                    <button
                      onClick={() => onOpenMissionTerminal(activeToShow.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      {stage === 'code_passed' ? 'Review Code' : 'Open Terminal'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}

          {view === 'current' && !activeToShow && (
            <div className="rounded-lg border border-[#63E2A5]/40 bg-[#10241D] p-8 text-center space-y-2">
              <Trophy className="w-10 h-10 text-[#F3D299] mx-auto" />
              <h3 className="text-xl font-bold text-white">Region Fully Restored</h3>
              <p className="text-sm text-[#D8FBE9]">
                You completed every available mission in {reg.name}. Revisit past lessons under Completed History or travel to another region.
              </p>
            </div>
          )}

          {view === 'history' && (
            <div className="space-y-3">
              {completedHistory.length === 0 ? (
                <div className="p-8 text-center rounded-md border border-white/10 bg-[#1B1028] text-sm text-[#BFB2DC]">
                  No completed missions in {reg.shortName} yet. Finish your current mission to add it here.
                </div>
              ) : (
                completedHistory.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-md border bg-[#10241D] border-[#63E2A5]/30"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#63E2A5] mb-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mission {String(m.order).padStart(2, '0')} · Completed</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#A78ADB]">{m.concepts.join(', ')}</span>
                      </div>
                      <div className="text-base font-semibold text-white">{m.title}</div>
                      <div className="text-xs text-[#D8FBE9]/80 mt-0.5">
                        Reward earned: {m.rewardLabel} (+{m.xpReward} XP)
                      </div>
                    </div>
                    <button
                      onClick={() => onOpenMissionTerminal(m.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1F4A3B] hover:bg-[#2a634f] border border-[#63E2A5]/35 rounded-md shrink-0 cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Review Lesson
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
