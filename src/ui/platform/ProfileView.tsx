import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Save,
  Shield,
  Sparkles,
  Target,
  User as UserIcon,
} from 'lucide-react';
import {
  getLevelProgress,
  SkillLevel,
  SUBJECT_LIST,
  SubjectId,
  THEME_ACCENT_STYLES,
  VIRTUAL_REWARD_CATALOG,
} from '../../data/platformMeta';
import { formatFriendlyFirestoreError } from '../../firebase/client';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import { updateUserPreferences } from '../../firebase/platformService';

interface ProfileViewProps {
  onRequestSignIn: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({ onRequestSignIn }) => {
  const { user, profile, signOutUser, setProfileDirect } = useFirebaseAuth();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? '');
  const [lang, setLang] = useState<SubjectId>(profile?.preferredLanguage ?? 'python');
  const [level, setLevel] = useState<SkillLevel>(profile?.skillLevel ?? 'beginner');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setLang(profile.preferredLanguage);
      setLevel(profile.skillLevel);
    }
  }, [profile]);

  if (!user || !profile) {
    return (
      <div className="rounded-2xl border border-[#A78ADB]/30 bg-[#120C22] p-8 text-center">
        <UserIcon className="w-10 h-10 text-[#A78ADB] mx-auto mb-3" />
        <h2
          className="text-xl font-bold text-white mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Guest Student Profile
        </h2>
        <p className="text-sm text-[#CFC4E8] max-w-md mx-auto mb-5">
          Sign in with Google to save your ST. QUEST progress, customize your display name and learning path, and sync your achievements across devices.
        </p>
        <button
          onClick={onRequestSignIn}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-white text-sm font-bold cursor-pointer"
        >
          <LogIn className="w-4 h-4" />
          Sign in with Google
        </button>
      </div>
    );
  }

  const levelInfo = getLevelProgress(profile.xp);
  const accuracy =
    profile.totalAnswered > 0 ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100) : 0;
  const ownedSet = new Set(profile.ownedRewardIds ?? []);
  const unlockedThemes = VIRTUAL_REWARD_CATALOG.filter(
    (r) => r.category === 'theme' && ownedSet.has(r.id),
  );
  const unlockedTitles = VIRTUAL_REWARD_CATALOG.filter(
    (r) => r.category === 'title' && ownedSet.has(r.id),
  );

  const handleSave = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const updated = await updateUserPreferences(user.uid, {
        displayName: displayName.trim() || profile.displayName,
        preferredLanguage: lang,
        skillLevel: level,
      });
      setProfileDirect(updated);
      setMsg('Profile preferences saved to cloud.');
    } catch (err) {
      setMsg(formatFriendlyFirestoreError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleEquip = async (patch: { equippedTheme?: string; equippedTitle?: string }) => {
    const updated = await updateUserPreferences(user.uid, patch);
    setProfileDirect(updated);
    setMsg('Appearance updated.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#A78ADB] font-semibold mb-1">
            Student Account
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Your Profile
          </h1>
        </div>
        <button
          onClick={() => void signOutUser()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#E05263]/45 bg-[#2A1019] hover:bg-[#3A1622] text-xs font-semibold text-[#FF99A6] cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </div>

      {/* Identity Card */}
      <div className="rounded-2xl border border-[#A78ADB]/30 bg-[#120C22] p-6 flex flex-col sm:flex-row sm:items-center gap-5">
        {profile.photoURL ? (
          <img
            src={profile.photoURL}
            alt={profile.displayName}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-full border-2 border-[#A78ADB] object-cover shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-full bg-[#2A194A] border-2 border-[#A78ADB] flex items-center justify-center text-xl font-bold text-white shrink-0">
            {profile.displayName.slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-white">{profile.displayName}</h2>
            {profile.equippedTitle && (
              <span className="text-xs font-semibold text-[#F3D299]">
                · {profile.equippedTitle}
              </span>
            )}
          </div>
          <p className="text-xs text-[#9E90BE] truncate">{profile.email}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#CFC4E8] mt-2 tnum">
            <span>Level {levelInfo.level}</span>
            <span>{profile.xp.toLocaleString()} XP</span>
            <span>{profile.completedQuests} Quests</span>
            <span>{profile.completedQuizzes} Quizzes</span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatBox icon={<Target className="w-4 h-4 text-[#4FF2A1]" />} label="Accuracy" value={`${accuracy}%`} />
        <StatBox icon={<CheckCircle2 className="w-4 h-4 text-[#38BDF8]" />} label="Correct Answers" value={String(profile.totalCorrect)} />
        <StatBox icon={<Clock className="w-4 h-4 text-[#F3D299]" />} label="Learning Time" value={`${profile.learningMinutes} min`} />
        <StatBox icon={<Sparkles className="w-4 h-4 text-[#C084FC]" />} label="Best Streak" value={`${profile.longestStreak} days`} />
      </div>

      {/* Preferences Editor */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 space-y-4">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Shield className="w-4 h-4 text-[#A78ADB]" />
          Learning Preferences
        </h3>
        {msg && (
          <div className="px-3.5 py-2 rounded-md bg-[#1B1433] border border-[#4FF2A1]/40 text-xs text-[#D6FCE9]">
            {msg}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="block">
            <span className="text-xs text-[#C7BBE3] block mb-1">Public Display Name</span>
            <input
              value={displayName}
              maxLength={64}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-sm text-white outline-none focus:border-[#C2A6FF]"
            />
          </label>
          <label className="block">
            <span className="text-xs text-[#C7BBE3] block mb-1">Preferred Subject</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as SubjectId)}
              className="w-full px-3.5 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-sm text-white"
            >
              {SUBJECT_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-xs text-[#C7BBE3] block mb-1">Daily Challenge Level</span>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as SkillLevel)}
              className="w-full px-3.5 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-sm text-white capitalize"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
        </div>

        <button
          onClick={() => void handleSave()}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-xs font-bold text-white cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Preferences'}
        </button>
      </div>

      {/* Equipped Virtual Cosmetics */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <h3 className="text-sm font-bold text-white mb-2">Virtual Hub Theme</h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void handleEquip({ equippedTheme: 'default' })}
              className={`px-3 py-1.5 rounded-md text-xs border cursor-pointer ${
                (profile.equippedTheme ?? 'default') === 'default'
                  ? 'bg-[#54218A] border-[#C2A6FF] text-white'
                  : 'bg-[#1A1230] border-white/10 text-[#C7BBE3]'
              }`}
            >
              {THEME_ACCENT_STYLES.default.label}
            </button>
            {unlockedThemes.map((t) => (
              <button
                key={t.id}
                onClick={() => void handleEquip({ equippedTheme: t.value })}
                className={`px-3 py-1.5 rounded-md text-xs border cursor-pointer ${
                  profile.equippedTheme === t.value
                    ? 'bg-[#54218A] border-white text-white'
                    : 'bg-[#1A1230] border-white/10 text-[#C7BBE3]'
                }`}
              >
                {t.name.replace(' Theme', '')}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-bold text-white mb-2">Equipped Title</h3>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => void handleEquip({ equippedTitle: '' })}
              className={`px-3 py-1.5 rounded-md text-xs border cursor-pointer ${
                !profile.equippedTitle
                  ? 'bg-[#54218A] border-[#C2A6FF] text-white'
                  : 'bg-[#1A1230] border-white/10 text-[#C7BBE3]'
              }`}
            >
              None
            </button>
            {unlockedTitles.map((t) => (
              <button
                key={t.id}
                onClick={() => void handleEquip({ equippedTitle: t.value })}
                className={`px-3 py-1.5 rounded-md text-xs border cursor-pointer ${
                  profile.equippedTitle === t.value
                    ? 'bg-[#2E220E] border-[#F3D299] text-[#F3D299]'
                    : 'bg-[#1A1230] border-white/10 text-[#C7BBE3]'
                }`}
              >
                {t.value}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatBox: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <div className="rounded-xl border border-white/10 bg-[#120C22] p-4">
    <div className="flex items-center gap-1.5 text-xs text-[#B8AAD6] mb-1">
      {icon}
      {label}
    </div>
    <div className="text-xl font-bold text-white tnum">{value}</div>
  </div>
);
