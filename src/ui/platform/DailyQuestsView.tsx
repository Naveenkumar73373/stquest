import React, { useEffect, useState } from 'react';
import { CalendarCheck2, CheckCircle2, Clock, Coins, Sparkles, XCircle } from 'lucide-react';
import {
  getLocalDateKey,
  getLocalDateKeyOffset,
  getNextMidnightCountdown,
  SkillLevel,
  SUBJECT_LIST,
  SubjectId,
} from '../../data/platformMeta';
import { generateDailyChallenge } from '../../data/platformQuestions';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import { updateUserPreferences } from '../../firebase/platformService';

interface DailyQuestsViewProps {
  onStartDaily: (lang: SubjectId, diff: SkillLevel) => void;
}

export const DailyQuestsView: React.FC<DailyQuestsViewProps> = ({ onStartDaily }) => {
  const { user, profile, dailyClaims, quizAttempts, setProfileDirect } = useFirebaseAuth();
  const [selectedLang, setSelectedLang] = useState<SubjectId>(profile?.preferredLanguage ?? 'python');
  const [selectedDiff, setSelectedDiff] = useState<SkillLevel>(profile?.skillLevel ?? 'beginner');
  const [countdown, setCountdown] = useState(() => getNextMidnightCountdown().label);
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    if (profile) {
      setSelectedLang(profile.preferredLanguage);
      setSelectedDiff(profile.skillLevel);
    }
  }, [profile?.preferredLanguage, profile?.skillLevel]);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getNextMidnightCountdown().label), 1000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = getLocalDateKey();
  const claimedSet = new Set(dailyClaims.map((c) => c.dateKey));
  const dailyDoneToday = claimedSet.has(todayKey);
  const plan = generateDailyChallenge(todayKey, selectedLang, selectedDiff);

  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const key = getLocalDateKeyOffset(idx - 13);
    const label = key.slice(5);
    return {
      key,
      label,
      completed: claimedSet.has(key),
      isToday: key === todayKey,
    };
  });

  const handleSavePrefs = async (lang: SubjectId, diff: SkillLevel) => {
    setSelectedLang(lang);
    setSelectedDiff(diff);
    if (!user || !profile) return;
    setSavingPrefs(true);
    try {
      const updated = await updateUserPreferences(user.uid, {
        preferredLanguage: lang,
        skillLevel: diff,
      });
      setProfileDirect(updated);
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#4FF2A1] font-semibold mb-1">
            Daily Challenge Engine
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Daily Quests
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#140D26] border border-[#A78ADB]/30 text-xs font-mono text-[#E5DFF5] tnum self-start">
          <Clock className="w-4 h-4 text-[#A78ADB]" />
          Next reset in {countdown}
        </div>
      </div>

      {/* Personalization Controls */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#C7BBE3]">Focus Subject</div>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_LIST.map((s) => (
                <button
                  key={s.id}
                  onClick={() => void handleSavePrefs(s.id, selectedDiff)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold border cursor-pointer transition-colors ${
                    selectedLang === s.id
                      ? 'bg-[#54218A] border-[#C2A6FF] text-white'
                      : 'bg-[#1A1230] border-white/10 text-[#C7BBE3] hover:text-white'
                  }`}
                >
                  {s.shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 shrink-0">
            <div className="text-xs font-semibold text-[#C7BBE3]">
              Skill Level {savingPrefs && <span className="text-[#A78ADB]">(saving...)</span>}
            </div>
            <div className="flex gap-2">
              {(['beginner', 'intermediate', 'advanced'] as SkillLevel[]).map((lv) => (
                <button
                  key={lv}
                  onClick={() => void handleSavePrefs(selectedLang, lv)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize border cursor-pointer ${
                    selectedDiff === lv
                      ? 'bg-[#143025] border-[#4FF2A1]/70 text-[#4FF2A1]'
                      : 'bg-[#1A1230] border-white/10 text-[#C7BBE3] hover:text-white'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Featured Daily Quest Card */}
      <div className="rounded-2xl border border-[#4FF2A1]/40 bg-[#120C22] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#4FF2A1] mb-2">
              <CalendarCheck2 className="w-4 h-4" />
              {todayKey} · {dailyDoneToday ? 'Reward Already Claimed Today' : 'Ready to Claim'}
            </div>
            <h2
              className="text-xl sm:text-2xl font-bold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {plan.title}
            </h2>
            <p className="text-sm text-[#CFC4E8] mb-4">{plan.description}</p>
            <div className="flex flex-wrap items-center gap-4 text-xs tnum">
              <span className="inline-flex items-center gap-1.5 text-[#A78ADB]">
                <Sparkles className="w-3.5 h-3.5" /> +{plan.xpReward} XP (first clear today)
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#F3D299]">
                <Coins className="w-3.5 h-3.5" /> +{plan.coinsReward} Virtual Coins
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#C7BBE3]">
                <Clock className="w-3.5 h-3.5" /> {Math.round(plan.timeLimitSec / 60)} min limit
              </span>
            </div>
          </div>

          <button
            onClick={() => onStartDaily(selectedLang, selectedDiff)}
            className={`px-6 py-3 rounded-lg text-sm font-bold cursor-pointer shrink-0 ${
              dailyDoneToday
                ? 'bg-[#1B1028] border border-[#4FF2A1]/50 text-[#4FF2A1] hover:bg-[#241638]'
                : 'bg-[#4FF2A1] hover:bg-[#6df7b3] text-[#081511]'
            }`}
          >
            {dailyDoneToday ? 'Replay for Practice' : 'Launch Daily Challenge'}
          </button>
        </div>
      </div>

      {/* 14-Day Completed vs Missed Tracker */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <h3 className="text-base font-bold text-white mb-3">14-Day Local Calendar Tracker</h3>
        <div className="grid grid-cols-7 sm:grid-cols-14 gap-2">
          {last14Days.map((d) => (
            <div
              key={d.key}
              className={`rounded-lg p-2 text-center border text-[10px] tnum ${
                d.completed
                  ? 'bg-[#0F261D] border-[#4FF2A1]/60 text-[#4FF2A1]'
                  : d.isToday
                  ? 'bg-[#281845] border-[#C2A6FF]/70 text-white'
                  : 'bg-[#171127] border-white/10 text-[#8F82AD]'
              }`}
              title={`${d.key}: ${d.completed ? 'Completed' : d.isToday ? 'Pending today' : 'Missed'}`}
            >
              <div className="flex justify-center mb-1">
                {d.completed ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : d.isToday ? (
                  <Clock className="w-3.5 h-3.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 opacity-45" />
                )}
              </div>
              <div className="font-mono">{d.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Quiz History */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <h3 className="text-base font-bold text-white mb-3">Recent Quiz History</h3>
        {quizAttempts.length === 0 ? (
          <p className="text-xs text-[#9E90BE]">
            No quizzes recorded yet. Complete your daily challenge or a chapter quiz to view detailed history.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[#9E90BE]">
                  <th className="py-2 pr-4">Quiz</th>
                  <th className="py-2 pr-4">Subject</th>
                  <th className="py-2 pr-4">Level</th>
                  <th className="py-2 pr-4 tnum">Score</th>
                  <th className="py-2 pr-4 tnum">XP / Coins</th>
                  <th className="py-2 tnum">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {quizAttempts.slice(0, 12).map((q, idx) => (
                  <tr key={q.id ?? idx} className="text-[#E5DFF5]">
                    <td className="py-2.5 pr-4 font-medium">{q.topic}</td>
                    <td className="py-2.5 pr-4 uppercase text-[#A78ADB]">{q.language}</td>
                    <td className="py-2.5 pr-4 capitalize text-[#C2B6DC]">{q.difficulty}</td>
                    <td className="py-2.5 pr-4 tnum">
                      <span className={q.scorePct >= 70 ? 'text-[#4FF2A1]' : 'text-[#F3B469]'}>
                        {q.correctCount}/{q.totalQuestions} ({q.scorePct}%)
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 tnum text-[#F3D299]">
                      +{q.xpEarned} XP / +{q.coinsEarned}c
                    </td>
                    <td className="py-2.5 tnum text-[#9E90BE]">{q.durationSec}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
