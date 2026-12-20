import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  Coins,
  Flame,
  Gamepad2,
  Gift,
  LogIn,
  Play,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { SaveState } from '../../game/core/types';
import { MISSIONS } from '../../data/missions';
import {
  ACHIEVEMENT_BADGES,
  getLevelProgress,
  getLocalDateKey,
  getNextMidnightCountdown,
  getSubjectMeta,
  THEME_ACCENT_STYLES,
} from '../../data/platformMeta';
import { generateDailyChallenge } from '../../data/platformQuestions';
import { LEARNING_PATHS } from '../../data/platformCurriculum';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import { PlatformTab } from './PlatformShell';

interface DashboardViewProps {
  save: SaveState;
  onNavigate: (tab: PlatformTab) => void;
  onEnterWorld: () => void;
  onOpenDailyQuiz: () => void;
  onRequestSignIn: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  save,
  onNavigate,
  onEnterWorld,
  onOpenDailyQuiz,
  onRequestSignIn,
}) => {
  const { user, profile, dailyClaims, xpLedger, chapterProgress } = useFirebaseAuth();
  const [countdown, setCountdown] = useState(() => getNextMidnightCountdown().label);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCountdown(getNextMidnightCountdown().label);
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getLocalDateKey();
  const displayName = profile?.displayName ?? 'Guest Explorer';
  const totalXp = profile?.xp ?? save.player.xp;
  const levelInfo = getLevelProgress(totalXp);
  const coins = profile?.coins ?? 0;
  const streak = profile?.currentStreak ?? 0;
  const preferredLang = profile?.preferredLanguage ?? 'python';
  const skillLevel = profile?.skillLevel ?? 'beginner';
  const dailyPlan = generateDailyChallenge(todayKey, preferredLang, skillLevel);
  const dailyDone = dailyClaims.some((c) => c.dateKey === todayKey);
  const earnedBadges = new Set(profile?.earnedBadges ?? []);
  const themeStyle = THEME_ACCENT_STYLES[profile?.equippedTheme ?? 'default'] ?? THEME_ACCENT_STYLES.default;
  const completedChapters = Object.values(chapterProgress).filter((c) => c.completed).length;
  const totalChapters = LEARNING_PATHS.reduce((sum, p) => sum + p.chapters.length, 0);

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section
        className="relative overflow-hidden rounded-2xl border bg-[#120C22] p-6 sm:p-7"
        style={{
          borderColor: `${themeStyle.border}55`,
          boxShadow: `0 12px 48px ${themeStyle.glow}`,
        }}
      >
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#A78ADB] font-semibold mb-2">
              <span>Student Tribe Learning Hub</span>
              {profile?.equippedTitle && (
                <>
                  <span className="opacity-40">·</span>
                  <span className="text-[#F3D299]">{profile.equippedTitle}</span>
                </>
              )}
            </div>
            <h1
              className="text-2xl sm:text-4xl font-bold text-white leading-tight mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Welcome back, {displayName}
            </h1>
            <p className="text-sm text-[#CFC4E8] mb-5">
              Continue your 3D survival adventure, clear today&apos;s personalized {getSubjectMeta(preferredLang).shortLabel} quest, and rise up the leaderboard.
            </p>

            {/* Animated Level & XP Bar */}
            <div className="max-w-md mb-5">
              <div className="flex items-center justify-between text-xs mb-1.5 tnum">
                <span className="font-semibold text-white">Level {levelInfo.level}</span>
                <span className="text-[#C7BBE3]">
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Level {levelInfo.level + 1}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-[#1E1436] overflow-hidden border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-[#7842B5] via-[#A78ADB] to-[#4FF2A1] transition-all duration-500"
                  style={{ width: `${levelInfo.progressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={onEnterWorld}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-white text-sm font-bold tracking-wide cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Enter 3D World
              </button>
              <button
                onClick={onOpenDailyQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#1B1028] hover:bg-[#2a1940] border border-[#4FF2A1]/45 text-[#4FF2A1] text-sm font-semibold cursor-pointer"
              >
                <CalendarCheck2 className="w-4 h-4" />
                {dailyDone ? 'Daily Quest Cleared' : 'Start Daily Quest'}
              </button>
              {!user && (
                <button
                  onClick={onRequestSignIn}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#F3D299]/50 bg-[#251A0D] hover:bg-[#332412] text-[#F3D299] text-sm font-semibold cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Sign in to Sync Cloud
                </button>
              )}
            </div>
          </div>

          {/* Right Quick Stats Grid */}
          <div className="grid grid-cols-2 gap-3 shrink-0 lg:w-72">
            <StatTile icon={<Sparkles className="w-4 h-4 text-[#A78ADB]" />} label="Total XP" value={totalXp.toLocaleString()} />
            <StatTile icon={<Flame className="w-4 h-4 text-[#FB923C]" />} label="Daily Streak" value={`${streak} day${streak === 1 ? '' : 's'}`} />
            <StatTile icon={<Coins className="w-4 h-4 text-[#F3D299]" />} label="Virtual Coins" value={coins.toLocaleString()} />
            <StatTile icon={<Award className="w-4 h-4 text-[#4FF2A1]" />} label="Badges" value={`${earnedBadges.size}/${ACHIEVEMENT_BADGES.length}`} />
          </div>
        </div>
      </section>

      {/* Main 3-Column Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Daily Challenge Card */}
        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] uppercase tracking-widest text-[#4FF2A1] font-semibold">
              Today&apos;s Daily Quest
            </span>
            <span className="text-xs font-mono text-[#CFC4E8] tnum">Resets {countdown}</span>
          </div>
          <h2 className="text-lg font-bold text-white mb-1">{dailyPlan.title}</h2>
          <p className="text-xs text-[#C2B6DC] mb-4 flex-1">{dailyPlan.description}</p>
          <div className="flex items-center gap-3 text-xs text-[#F3D299] mb-4 tnum">
            <span>+{dailyPlan.xpReward} XP</span>
            <span className="opacity-40">·</span>
            <span>+{dailyPlan.coinsReward} Coins</span>
            <span className="opacity-40">·</span>
            <span className="capitalize">{skillLevel}</span>
          </div>
          <button
            onClick={onOpenDailyQuiz}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md text-sm font-semibold cursor-pointer ${
              dailyDone
                ? 'bg-[#0F261D] border border-[#4FF2A1]/40 text-[#4FF2A1]'
                : 'bg-[#4FF2A1] hover:bg-[#6df7b3] text-[#081511]'
            }`}
          >
            {dailyDone ? 'Practice Again' : 'Take Daily Challenge'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Continue 3D Adventure & Curriculum */}
        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] uppercase tracking-widest text-[#A78ADB] font-semibold">
              World &amp; Curriculum
            </span>
            <Gamepad2 className="w-4 h-4 text-[#A78ADB]" />
          </div>
          <h2 className="text-lg font-bold text-white mb-3">Continue Learning</h2>

          <div className="space-y-3 flex-1 mb-4">
            <div className="p-3 rounded-lg bg-[#1A1230] border border-white/10">
              <div className="flex justify-between text-xs text-[#CFC4E8] mb-1 tnum">
                <span>3D Story Missions</span>
                <span>{save.completedMissionIds.length}/{MISSIONS.length}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#0C0818] overflow-hidden">
                <div
                  className="h-full bg-[#7842B5]"
                  style={{ width: `${Math.round((save.completedMissionIds.length / Math.max(1, MISSIONS.length)) * 100)}%` }}
                />
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#1A1230] border border-white/10">
              <div className="flex justify-between text-xs text-[#CFC4E8] mb-1 tnum">
                <span>8 Learning Paths</span>
                <span>{completedChapters}/{totalChapters} chapters</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#0C0818] overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8]"
                  style={{ width: `${Math.round((completedChapters / Math.max(1, totalChapters)) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigate('paths')}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-[#A78ADB]/35 bg-[#1B1028] hover:bg-[#2a1940] text-white text-sm font-semibold cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#A78ADB]" />
            Open Journey Map
          </button>
        </div>

        {/* Social & Rewards Quick Launch */}
        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-[11px] uppercase tracking-widest text-[#F3D299] font-semibold">
              Arena &amp; Store
            </span>
            <Zap className="w-4 h-4 text-[#F3D299]" />
          </div>
          <h2 className="text-lg font-bold text-white mb-3">Compete &amp; Unlock</h2>
          <div className="space-y-2.5 flex-1">
            <QuickActionRow
              icon={<Swords className="w-4 h-4 text-[#38BDF8]" />}
              title="1v1 Quiz Battles"
              sub="Challenge friends on the same question set"
              onClick={() => onNavigate('challenges')}
            />
            <QuickActionRow
              icon={<Trophy className="w-4 h-4 text-[#F3D299]" />}
              title="Live Leaderboards"
              sub="Global, weekly, and friends rankings"
              onClick={() => onNavigate('leaderboard')}
            />
            <QuickActionRow
              icon={<Gift className="w-4 h-4 text-[#4FF2A1]" />}
              title="Virtual Rewards & Events"
              sub="Daily login bonus, titles, themes & draws"
              onClick={() => onNavigate('rewards')}
            />
          </div>
        </div>
      </div>

      {/* Bottom Row: Learning Path Previews & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-3 rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white">8 Fantasy Learning Paths</h2>
            <button
              onClick={() => onNavigate('paths')}
              className="text-xs text-[#A78ADB] hover:text-white cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {LEARNING_PATHS.map((p) => {
              const done = p.chapters.filter((ch) => chapterProgress[ch.id]?.completed).length;
              return (
                <button
                  key={p.id}
                  onClick={() => onNavigate('paths')}
                  className="p-3 rounded-lg bg-[#1A1230] hover:bg-[#241942] border border-white/10 text-left transition-colors cursor-pointer"
                >
                  <div className="text-xs font-bold mb-0.5 truncate" style={{ color: p.accent }}>
                    {getSubjectMeta(p.id).shortLabel}
                  </div>
                  <div className="text-[11px] text-[#CFC4E8] truncate">{p.realmName}</div>
                  <div className="text-[10px] text-[#9E90BE] mt-1.5 tnum">
                    {done}/{p.chapters.length} chapters
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-2 rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <h2 className="text-base font-bold text-white mb-3">Recent XP Activity</h2>
          {xpLedger.length === 0 ? (
            <p className="text-xs text-[#9E90BE] py-4">
              {user
                ? 'Complete a daily quest, chapter quiz, or 3D mission to start filling your XP ledger.'
                : 'Sign in with Google to record your permanent XP & coin history.'}
            </p>
          ) : (
            <div className="space-y-2 max-h-48 overflow-y-auto game-scroll pr-1">
              {xpLedger.slice(0, 6).map((tx) => (
                <div
                  key={tx.sourceKey}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-md bg-[#1A1230] border border-white/5 text-xs"
                >
                  <span className="text-[#E5DFF5] truncate">{tx.label}</span>
                  <div className="flex items-center gap-2 shrink-0 tnum font-mono">
                    {tx.xpDelta > 0 && <span className="text-[#4FF2A1]">+{tx.xpDelta}XP</span>}
                    {tx.coinsDelta !== 0 && (
                      <span className={tx.coinsDelta > 0 ? 'text-[#F3D299]' : 'text-[#FB7185]'}>
                        {tx.coinsDelta > 0 ? '+' : ''}
                        {tx.coinsDelta}c
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="rounded-xl bg-[#1A1230] border border-white/10 p-3.5">
    <div className="flex items-center gap-1.5 text-[11px] text-[#B8AAD6] mb-1">
      {icon}
      <span>{label}</span>
    </div>
    <div className="text-lg sm:text-xl font-bold text-white tnum leading-tight">{value}</div>
  </div>
);

const QuickActionRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  sub: string;
  onClick: () => void;
}> = ({ icon, title, sub, onClick }) => (
  <button
    onClick={onClick}
    className="w-full flex items-center gap-3 p-3 rounded-lg bg-[#1A1230] hover:bg-[#251A42] border border-white/10 text-left transition-colors cursor-pointer"
  >
    <div className="w-8 h-8 rounded-md bg-[#0E091C] flex items-center justify-center shrink-0">
      {icon}
    </div>
    <div className="min-w-0 flex-1">
      <div className="text-xs font-bold text-white truncate">{title}</div>
      <div className="text-[11px] text-[#B8AAD6] truncate">{sub}</div>
    </div>
    <ArrowRight className="w-3.5 h-3.5 text-[#8E7FB5] shrink-0" />
  </button>
);
