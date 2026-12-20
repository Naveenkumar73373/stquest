import React from 'react';
import {
  Award,
  Bug,
  CheckCircle2,
  Code2,
  Compass,
  Crown,
  Flame,
  Lock,
  Shield,
  Sparkles,
  Star,
  Sword,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_BADGES,
  AchievementBadgeDef,
  getLevelProgress,
  getLocalDateKeyOffset,
  getSubjectMeta,
} from '../../data/platformMeta';
import { LEARNING_PATHS } from '../../data/platformCurriculum';
import { useFirebaseAuth } from '../../firebase/AuthContext';

const BADGE_ICON = (icon: AchievementBadgeDef['icon'], color: string) => {
  const props = { className: 'w-5 h-5', style: { color } };
  switch (icon) {
    case 'sword': return <Sword {...props} />;
    case 'trophy': return <Trophy {...props} />;
    case 'flame': return <Flame {...props} />;
    case 'zap': return <Zap {...props} />;
    case 'code': return <Code2 {...props} />;
    case 'shield': return <Shield {...props} />;
    case 'bug': return <Bug {...props} />;
    case 'crown': return <Crown {...props} />;
    case 'compass': return <Compass {...props} />;
    case 'star': return <Star {...props} />;
  }
};

export const AchievementsView: React.FC = () => {
  const { profile, streaks, chapterProgress, quizAttempts } = useFirebaseAuth();

  const earnedSet = new Set(profile?.earnedBadges ?? []);
  const xp = profile?.xp ?? 0;
  const levelInfo = getLevelProgress(xp);
  const accuracy =
    profile && profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

  // Build 28-day local calendar heatmap
  const streakMap = new Map(streaks.map((s) => [s.dateKey, s.xpGained]));
  const last28Days = Array.from({ length: 28 }, (_, i) => {
    const key = getLocalDateKeyOffset(i - 27);
    return { key, xp: streakMap.get(key) ?? 0, active: streakMap.has(key) };
  });

  // Weekly / Monthly report summary from real quizAttempts
  const now = Date.now();
  const weekAttempts = quizAttempts.filter(
    (q) => q.createdAt && now - q.createdAt.toMillis() <= 7 * 86400 * 1000,
  );
  const monthAttempts = quizAttempts.filter(
    (q) => q.createdAt && now - q.createdAt.toMillis() <= 30 * 86400 * 1000,
  );
  const weeklyXpSum = weekAttempts.reduce((s, a) => s + a.xpEarned, 0);
  const monthlyXpSum = monthAttempts.reduce((s, a) => s + a.xpEarned, 0);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-[#F3D299] font-semibold mb-1">
          Progression &amp; Honors
        </p>
        <h1
          className="text-2xl sm:text-3xl font-bold text-white"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Achievements, Streaks &amp; Reports
        </h1>
      </div>

      {/* Top Hero Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-[#A78ADB]/30 bg-[#120C22] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <div>
              <div className="text-xs uppercase tracking-wider text-[#A78ADB] font-semibold">
                Student Rank
              </div>
              <div
                className="text-3xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Level {levelInfo.level}
              </div>
            </div>
            <div className="text-right tnum">
              <div className="text-xs text-[#B8AAD6]">Total XP</div>
              <div className="text-2xl font-bold text-[#4FF2A1]">{xp.toLocaleString()}</div>
            </div>
          </div>

          <div className="h-3 rounded-full bg-[#1F1436] overflow-hidden mb-2 border border-white/10">
            <div
              className="h-full bg-gradient-to-r from-[#7842B5] via-[#A78ADB] to-[#4FF2A1] transition-all duration-500"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-[#C7BBE3] tnum mb-5">
            <span>{levelInfo.currentLevelXp} XP in current level</span>
            <span>{levelInfo.nextLevelXp - levelInfo.currentLevelXp} XP to Level {levelInfo.level + 1}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MiniMetric label="Current Streak" value={`${profile?.currentStreak ?? 0}d`} accent="#FB923C" />
            <MiniMetric label="Longest Streak" value={`${profile?.longestStreak ?? 0}d`} accent="#F3D299" />
            <MiniMetric label="Quiz Accuracy" value={`${accuracy}%`} accent="#4FF2A1" />
            <MiniMetric label="Badges Won" value={`${earnedSet.size}/${ACHIEVEMENT_BADGES.length}`} accent="#C084FC" />
          </div>
        </div>

        {/* Weekly / Monthly Report Card */}
        <div className="rounded-2xl border border-[#A78ADB]/30 bg-[#120C22] p-6 flex flex-col justify-between">
          <div>
            <div className="text-xs uppercase tracking-wider text-[#38BDF8] font-semibold mb-3">
              Learning Report
            </div>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-[#1A1230] border border-white/10">
                <div className="text-xs text-[#B8AAD6]">Last 7 Days</div>
                <div className="flex items-baseline justify-between mt-1 tnum">
                  <span className="text-lg font-bold text-white">{weekAttempts.length} quizzes</span>
                  <span className="text-xs text-[#4FF2A1]">+{weeklyXpSum} XP</span>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#1A1230] border border-white/10">
                <div className="text-xs text-[#B8AAD6]">Last 30 Days</div>
                <div className="flex items-baseline justify-between mt-1 tnum">
                  <span className="text-lg font-bold text-white">{monthAttempts.length} quizzes</span>
                  <span className="text-xs text-[#F3D299]">+{monthlyXpSum} XP</span>
                </div>
              </div>
            </div>
          </div>
          <div className="text-xs text-[#9E90BE] mt-4 tnum">
            Total tracked study time: <strong className="text-white">{profile?.learningMinutes ?? 0} min</strong>
          </div>
        </div>
      </div>

      {/* 28-Day Streak Heatmap & Subject Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FB923C]" />
              28-Day Activity Heatmap
            </h2>
            <span className="text-[11px] text-[#9E90BE]">Local calendar</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {last28Days.map((d) => (
              <div
                key={d.key}
                title={`${d.key}: ${d.active ? `Active (${d.xp} XP)` : 'No activity'}`}
                className={`aspect-square rounded-md border flex items-center justify-center text-[10px] font-mono ${
                  d.active
                    ? 'bg-[#173A2C] border-[#4FF2A1]/70 text-[#4FF2A1]'
                    : 'bg-[#181129] border-white/5 text-[#6D608C]'
                }`}
              >
                {d.key.slice(8)}
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <h2 className="text-base font-bold text-white mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#A78ADB]" />
            Subject-Wise Mastery
          </h2>
          <div className="space-y-3">
            {LEARNING_PATHS.map((p) => {
              const done = p.chapters.filter((ch) => chapterProgress[ch.id]?.completed).length;
              const pct = Math.round((done / Math.max(1, p.chapters.length)) * 100);
              return (
                <div key={p.id}>
                  <div className="flex justify-between text-xs mb-1 tnum">
                    <span className="font-semibold text-[#E5DFF5]">{getSubjectMeta(p.id).label}</span>
                    <span style={{ color: p.accent }}>{done}/{p.chapters.length} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#1F1436] overflow-hidden">
                    <div
                      className="h-full transition-all duration-500"
                      style={{ width: `${pct}%`, backgroundColor: p.accent }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Badges Showcase */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Award className="w-5 h-5 text-[#F3D299]" />
          Achievement Badges ({earnedSet.size}/{ACHIEVEMENT_BADGES.length})
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
          {ACHIEVEMENT_BADGES.map((b) => {
            const unlocked = earnedSet.has(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-xl p-4 border flex flex-col ${
                  unlocked
                    ? 'bg-[#1B1235] border-white/25'
                    : 'bg-[#0F0A1D] border-white/5 opacity-70'
                }`}
                style={{ borderColor: unlocked ? `${b.accent}77` : undefined }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center border"
                    style={{
                      backgroundColor: unlocked ? `${b.accent}22` : '#171127',
                      borderColor: unlocked ? `${b.accent}88` : 'rgba(255,255,255,0.1)',
                    }}
                  >
                    {unlocked ? BADGE_ICON(b.icon, b.accent) : <Lock className="w-4 h-4 text-[#7F72A1]" />}
                  </div>
                  {unlocked && <CheckCircle2 className="w-4 h-4 text-[#4FF2A1]" />}
                </div>
                <div className="text-sm font-bold text-white mb-1">{b.title}</div>
                <p className="text-[11px] text-[#B8AAD6] leading-snug flex-1 mb-3">{b.description}</p>
                <div className="text-[10px] text-[#F3D299] tnum font-medium">
                  +{b.xpReward} XP · +{b.coinsReward}c
                </div>
                <div className="text-[10px] text-[#9E90BE] mt-0.5">{b.requirementText}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const MiniMetric: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="p-3 rounded-lg bg-[#1A1230] border border-white/10">
    <div className="text-[11px] text-[#B8AAD6]">{label}</div>
    <div className="text-lg font-bold tnum mt-0.5" style={{ color: accent }}>
      {value}
    </div>
  </div>
);
