import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';
import { RegionId } from '../../game/core/types';
import {
  getLearningPath,
  isChapterUnlocked,
  LEARNING_PATHS,
  LearningChapter,
} from '../../data/platformCurriculum';
import { getSubjectMeta, SubjectId } from '../../data/platformMeta';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import { markChapterLessonRead } from '../../firebase/platformService';

interface LearningPathsViewProps {
  onStartChapterQuiz: (chapter: LearningChapter) => void;
  onEnterRegion: (regionId: RegionId) => void;
}

export const LearningPathsView: React.FC<LearningPathsViewProps> = ({
  onStartChapterQuiz,
  onEnterRegion,
}) => {
  const { user, profile, chapterProgress, refreshAll } = useFirebaseAuth();
  const [selectedPathId, setSelectedPathId] = useState<SubjectId>(profile?.preferredLanguage ?? 'python');
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);

  const path = getLearningPath(selectedPathId);
  const completedIds = new Set(
    Object.values(chapterProgress)
      .filter((c) => c.completed)
      .map((c) => c.chapterId),
  );

  const activeChapter =
    path.chapters.find((c) => c.id === activeChapterId) ??
    path.chapters.find((c) => !completedIds.has(c.id)) ??
    path.chapters[0];

  const handleSelectChapter = async (ch: LearningChapter, unlocked: boolean) => {
    if (!unlocked) return;
    setActiveChapterId(ch.id);
    if (user) {
      await markChapterLessonRead(user.uid, ch.pathId, ch.id, chapterProgress[ch.id]);
      await refreshAll();
    }
  };

  const completedInPath = path.chapters.filter((ch) => completedIds.has(ch.id)).length;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#A78ADB] font-semibold mb-1">
          Fantasy Learning Atlas
        </p>
        <h1
          className="text-2xl sm:text-3xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          8 Topic-Based Learning Paths
        </h1>
      </div>

      {/* 8 Subject Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {LEARNING_PATHS.map((p) => {
          const done = p.chapters.filter((ch) => completedIds.has(ch.id)).length;
          const active = p.id === selectedPathId;
          return (
            <button
              key={p.id}
              onClick={() => {
                setSelectedPathId(p.id);
                setActiveChapterId(null);
              }}
              className={`rounded-lg p-3 border text-left transition-colors cursor-pointer ${
                active
                  ? 'bg-[#261647] border-white/60'
                  : 'bg-[#120C22] border-white/10 hover:bg-[#1B1233]'
              }`}
              style={{ borderColor: active ? p.accent : undefined }}
            >
              <div className="text-xs font-bold truncate" style={{ color: p.accent }}>
                {getSubjectMeta(p.id).shortLabel}
              </div>
              <div className="text-[10px] text-[#B8AAD6] mt-0.5 tnum">
                {done}/{p.chapters.length} done
              </div>
            </button>
          );
        })}
      </div>

      {/* Path Hero + Winding Journey Map */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left: Visual Journey Nodes */}
        <div className="lg:col-span-2 rounded-2xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs uppercase tracking-widest font-semibold" style={{ color: path.accent }}>
              {path.realmName}
            </span>
            <span className="text-xs text-[#C7BBE3] tnum">
              {completedInPath}/{path.chapters.length}
            </span>
          </div>
          <h2
            className="text-xl font-bold text-white mb-1"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {path.title}
          </h2>
          <p className="text-xs text-[#C2B6DC] mb-6">{path.description}</p>

          <div className="relative space-y-4">
            {/* Connecting vertical trail */}
            <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-[#2A1D47]" aria-hidden="true" />

            {path.chapters.map((ch) => {
              const completed = completedIds.has(ch.id);
              const unlocked = isChapterUnlocked(path, ch.order, completedIds);
              const selected = activeChapter.id === ch.id;
              return (
                <button
                  key={ch.id}
                  onClick={() => void handleSelectChapter(ch, unlocked)}
                  disabled={!unlocked}
                  className={`relative w-full flex items-start gap-3.5 p-3.5 rounded-xl border text-left transition-all ${
                    selected
                      ? 'bg-[#241542] border-[#C2A6FF]'
                      : completed
                      ? 'bg-[#0F261D]/70 border-[#4FF2A1]/40 hover:border-[#4FF2A1]/80 cursor-pointer'
                      : unlocked
                      ? 'bg-[#19112E] border-white/10 hover:border-[#A78ADB]/60 cursor-pointer'
                      : 'bg-[#0F0A1C] border-white/5 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <div
                    className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center shrink-0 border text-sm font-bold ${
                      completed
                        ? 'bg-[#102E21] border-[#4FF2A1] text-[#4FF2A1]'
                        : unlocked
                        ? 'bg-[#2E1A54] border-[#A78ADB] text-white'
                        : 'bg-[#181229] border-white/15 text-[#7F72A1]'
                    }`}
                  >
                    {completed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : unlocked ? (
                      ch.order
                    ) : (
                      <Lock className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider mb-0.5">
                      <span className="text-[#A78ADB]">Chapter {ch.order} · {ch.difficulty}</span>
                      <span className="text-[#9E90BE] tnum">{ch.estimatedMinutes}m</span>
                    </div>
                    <div className="text-sm font-bold text-white leading-snug">{ch.title}</div>
                    <div className="flex items-center gap-3 text-[11px] text-[#F3D299] mt-1 tnum">
                      <span>+{ch.xpReward} XP</span>
                      <span>+{ch.coinsReward}c</span>
                      {chapterProgress[ch.id]?.quizBestPct ? (
                        <span className="text-[#4FF2A1]">Best {chapterProgress[ch.id].quizBestPct}%</span>
                      ) : null}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Chapter Material & Actions */}
        <div className="lg:col-span-3 rounded-2xl border border-[#A78ADB]/25 bg-[#120C22] p-6 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold" style={{ color: path.accent }}>
              <BookOpen className="w-4 h-4" />
              Chapter {activeChapter.order} · {activeChapter.difficulty}
            </span>
            {activeChapter.linkedRegionId && (
              <button
                onClick={() => onEnterRegion(activeChapter.linkedRegionId!)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1B1028] hover:bg-[#2a1940] border border-[#A78ADB]/40 text-xs font-semibold text-[#E5DFF5] cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-[#A78ADB]" />
                Visit Linked 3D Region
              </button>
            )}
          </div>

          <h3
            className="text-2xl font-bold text-white mb-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {activeChapter.title}
          </h3>
          <p className="text-sm text-[#CFC4E8] mb-5">{activeChapter.summary}</p>

          <div className="space-y-4 flex-1">
            <div className="p-4 rounded-xl bg-[#1A1230] border border-white/10">
              <div className="text-xs font-bold uppercase tracking-wider text-[#A78ADB] mb-2">
                Core Concept Notes
              </div>
              <ul className="space-y-2 text-sm text-[#EAE4F8]">
                {activeChapter.lessonNotes.map((note, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4FF2A1] mt-2 shrink-0" />
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#38BDF8] mb-1.5">
                Code Example
              </div>
              <pre className="p-4 rounded-xl bg-[#080D1C] border border-[#A78ADB]/25 font-mono text-xs sm:text-[13px] text-[#E9E2FF] overflow-x-auto leading-relaxed">
                <code>{activeChapter.codeExample}</code>
              </pre>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-[#19112E] border border-white/10">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#F3D299] mb-1.5">
                  Key Takeaways
                </div>
                <ul className="space-y-1 text-xs text-[#D5C9F0]">
                  {activeChapter.keyTakeaways.map((k, i) => (
                    <li key={i}>• {k}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-xl bg-[#19112E] border border-white/10">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#4FF2A1] mb-1.5">
                  Practical Mini-Task
                </div>
                <p className="text-xs text-[#D5C9F0] leading-relaxed">{activeChapter.practicalTask}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs tnum">
              <span className="inline-flex items-center gap-1 text-[#A78ADB]">
                <Sparkles className="w-3.5 h-3.5" /> +{activeChapter.xpReward} XP
              </span>
              <span className="inline-flex items-center gap-1 text-[#F3D299]">
                <Coins className="w-3.5 h-3.5" /> +{activeChapter.coinsReward} Coins
              </span>
            </div>

            <button
              onClick={() => onStartChapterQuiz(activeChapter)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-white text-sm font-bold cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Take Chapter Quiz
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
