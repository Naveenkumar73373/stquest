/**
 * Core metadata, local-calendar streak helpers, achievement badges, and virtual store catalog
 * for the ST. QUEST gamified programming learning platform.
 */

export type SubjectId = 'c' | 'python' | 'java' | 'javascript' | 'dsa' | 'dbms' | 'cn' | 'os';
export type SkillLevel = 'beginner' | 'intermediate' | 'advanced';

export const SUBJECT_LIST: {
  id: SubjectId;
  label: string;
  shortLabel: string;
  accent: string;
  realmName: string;
  tagline: string;
}[] = [
  { id: 'c', label: 'C Programming', shortLabel: 'C', accent: '#62A8EA', realmName: 'Forge of Memory', tagline: 'Low-level mastery, pointers & speed.' },
  { id: 'python', label: 'Python', shortLabel: 'Python', accent: '#4FF2A1', realmName: 'Emerald Valley', tagline: 'Clean logic, data & automation.' },
  { id: 'java', label: 'Java', shortLabel: 'Java', accent: '#F3B469', realmName: 'Citadel of Objects', tagline: 'OOP architecture & strong types.' },
  { id: 'javascript', label: 'JavaScript', shortLabel: 'JS', accent: '#F5E06B', realmName: 'Neon Harbor', tagline: 'Interactive web & async flows.' },
  { id: 'dsa', label: 'Data Structures & Algorithms', shortLabel: 'DSA', accent: '#C084FC', realmName: 'Labyrinth of Logic', tagline: 'Arrays, trees, graphs & Big-O.' },
  { id: 'dbms', label: 'DBMS & SQL', shortLabel: 'DBMS', accent: '#38BDF8', realmName: 'Vault of Records', tagline: 'Queries, joins, ACID & indexing.' },
  { id: 'cn', label: 'Computer Networks', shortLabel: 'Networks', accent: '#FB7185', realmName: 'Skybridge Relays', tagline: 'TCP/IP, HTTP, DNS & security.' },
  { id: 'os', label: 'Operating Systems', shortLabel: 'OS', accent: '#A78ADB', realmName: 'Core Kernel Keep', tagline: 'Threads, scheduling & virtual memory.' },
];

export function getSubjectMeta(id: SubjectId) {
  return SUBJECT_LIST.find((s) => s.id === id) ?? SUBJECT_LIST[1];
}

/** Local-calendar YYYY-MM-DD key so timezones never break daily streaks or resets. */
export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLocalDateKeyOffset(daysOffset: number, baseDate: Date = new Date()): string {
  const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + daysOffset);
  return getLocalDateKey(copy);
}

/** Computes hours/minutes/seconds remaining until next local midnight reset. */
export function getNextMidnightCountdown(now: Date = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  label: string;
} {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((next.getTime() - now.getTime()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;
  const label = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  return { hours, minutes, seconds, label };
}

/** Computes updated daily streak using timezone-safe local YYYY-MM-DD strings. */
export function computeNextStreak(
  lastActiveDate: string,
  currentStreak: number,
  longestStreak: number,
  todayKey: string = getLocalDateKey(),
): { currentStreak: number; longestStreak: number; lastActiveDate: string; incremented: boolean } {
  if (!lastActiveDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(longestStreak, 1),
      lastActiveDate: todayKey,
      incremented: true,
    };
  }
  if (lastActiveDate === todayKey) {
    return {
      currentStreak: Math.max(1, currentStreak),
      longestStreak: Math.max(longestStreak, Math.max(1, currentStreak)),
      lastActiveDate: todayKey,
      incremented: false,
    };
  }
  const yesterdayKey = getLocalDateKeyOffset(-1, parseLocalDateKey(todayKey));
  if (lastActiveDate === yesterdayKey) {
    const next = Math.max(1, currentStreak + 1);
    return {
      currentStreak: next,
      longestStreak: Math.max(longestStreak, next),
      lastActiveDate: todayKey,
      incremented: true,
    };
  }
  // Missed at least one local calendar day — reset cleanly to 1
  return {
    currentStreak: 1,
    longestStreak: Math.max(longestStreak, 1),
    lastActiveDate: todayKey,
    incremented: true,
  };
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

/** Level curve: gentle early progression, rewarding higher levels. */
export function calculatePlatformLevel(xp: number): number {
  if (xp < 0) return 1;
  return Math.max(1, Math.min(500, Math.floor(Math.sqrt(xp / 100)) + 1));
}

export function xpForLevel(level: number): number {
  const lv = Math.max(1, level);
  return (lv - 1) * (lv - 1) * 100;
}

export function getLevelProgress(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const level = calculatePlatformLevel(xp);
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const span = Math.max(1, next - floor);
  return {
    level,
    currentLevelXp: xp - floor,
    nextLevelXp: span,
    progressPct: Math.min(100, Math.max(0, Math.round(((xp - floor) / span) * 100))),
  };
}

export interface AchievementStats {
  completedQuests: number;
  completedQuizzes: number;
  totalCorrect: number;
  totalAnswered: number;
  longestStreak: number;
  currentStreak: number;
  xp: number;
  level: number;
  completedMissionIds: string[];
  subjectChaptersCompleted: Partial<Record<SubjectId, number>>;
  perfectQuizzes: number;
  debuggingCleared: number;
  challengesWon: number;
}

export interface AchievementBadgeDef {
  id: string;
  title: string;
  description: string;
  icon: 'sword' | 'trophy' | 'flame' | 'zap' | 'code' | 'shield' | 'bug' | 'crown' | 'compass' | 'star';
  accent: string;
  xpReward: number;
  coinsReward: number;
  requirementText: string;
  isUnlocked: (s: AchievementStats) => boolean;
}

export const ACHIEVEMENT_BADGES: AchievementBadgeDef[] = [
  {
    id: 'first_quest',
    title: 'First Quest',
    description: 'Complete your very first 3D mission or learning chapter.',
    icon: 'compass',
    accent: '#4FF2A1',
    xpReward: 50,
    coinsReward: 25,
    requirementText: 'Complete 1 quest or chapter',
    isUnlocked: (s) => s.completedQuests >= 1 || s.completedMissionIds.length >= 1,
  },
  {
    id: 'quiz_master',
    title: 'Quiz Master',
    description: 'Finish 5 quizzes across the ST. QUEST learning platform.',
    icon: 'trophy',
    accent: '#F3D299',
    xpReward: 100,
    coinsReward: 50,
    requirementText: 'Complete 5 quizzes',
    isUnlocked: (s) => s.completedQuizzes >= 5,
  },
  {
    id: 'coding_warrior',
    title: 'Coding Warrior',
    description: 'Answer 25 programming questions accurately.',
    icon: 'sword',
    accent: '#C084FC',
    xpReward: 120,
    coinsReward: 60,
    requirementText: '25 correct answers',
    isUnlocked: (s) => s.totalCorrect >= 25,
  },
  {
    id: 'seven_day_streak',
    title: 'Seven-Day Streak',
    description: 'Keep your learning streak glowing for 7 consecutive days.',
    icon: 'flame',
    accent: '#FB923C',
    xpReward: 150,
    coinsReward: 75,
    requirementText: 'Reach a 7-day streak',
    isUnlocked: (s) => s.longestStreak >= 7 || s.currentStreak >= 7,
  },
  {
    id: 'python_explorer',
    title: 'Python Explorer',
    description: 'Clear a Python chapter or Emerald Valley mission.',
    icon: 'code',
    accent: '#34D399',
    xpReward: 90,
    coinsReward: 40,
    requirementText: 'Complete 1 Python quest/chapter',
    isUnlocked: (s) =>
      (s.subjectChaptersCompleted.python ?? 0) >= 1 ||
      s.completedMissionIds.some((id) => id.startsWith('py-') || id.startsWith('origin-')),
  },
  {
    id: 'java_champion',
    title: 'Java Champion',
    description: 'Conquer a Java chapter or Citadel mission.',
    icon: 'shield',
    accent: '#F3B469',
    xpReward: 90,
    coinsReward: 40,
    requirementText: 'Complete 1 Java quest/chapter',
    isUnlocked: (s) =>
      (s.subjectChaptersCompleted.java ?? 0) >= 1 ||
      s.completedMissionIds.some((id) => id.startsWith('java-')),
  },
  {
    id: 'debugging_expert',
    title: 'Debugging Expert',
    description: 'Spot and solve bugs accurately across debugging quizzes.',
    icon: 'bug',
    accent: '#FB7185',
    xpReward: 120,
    coinsReward: 60,
    requirementText: 'Score 80%+ accuracy on 10+ questions',
    isUnlocked: (s) =>
      s.debuggingCleared >= 3 ||
      (s.totalAnswered >= 10 && s.totalCorrect / Math.max(1, s.totalAnswered) >= 0.8),
  },
  {
    id: 'master_programmer',
    title: 'Master Programmer',
    description: 'Rise to Level 5 and prove consistent mastery across realms.',
    icon: 'crown',
    accent: '#FDE047',
    xpReward: 250,
    coinsReward: 120,
    requirementText: 'Reach Level 5 (1,600+ XP)',
    isUnlocked: (s) => s.level >= 5 || s.xp >= 1600,
  },
  {
    id: 'social_duelist',
    title: 'Arena Challenger',
    description: 'Win a 1v1 programming quiz duel against a friend.',
    icon: 'zap',
    accent: '#38BDF8',
    xpReward: 100,
    coinsReward: 50,
    requirementText: 'Win 1 social 1v1 duel',
    isUnlocked: (s) => s.challengesWon >= 1,
  },
  {
    id: 'perfectionist',
    title: 'Flawless Run',
    description: 'Score 100% on any challenge or chapter quiz.',
    icon: 'star',
    accent: '#E879F9',
    xpReward: 80,
    coinsReward: 40,
    requirementText: 'Score 100% on a quiz',
    isUnlocked: (s) => s.perfectQuizzes >= 1,
  },
];

export interface VirtualRewardItem {
  id: string;
  name: string;
  description: string;
  category: 'title' | 'theme' | 'frame' | 'boost';
  costCoins: number;
  accent: string;
  value: string;
}

export const VIRTUAL_REWARD_CATALOG: VirtualRewardItem[] = [
  {
    id: 'title_portal_walker',
    name: 'Portal Walker Title',
    description: 'Display the "Portal Walker" badge next to your name on leaderboards.',
    category: 'title',
    costCoins: 80,
    accent: '#A78ADB',
    value: 'Portal Walker',
  },
  {
    id: 'title_bug_slayer',
    name: 'Bug Slayer Title',
    description: 'A fearless title for students who crush syntax and logic bugs.',
    category: 'title',
    costCoins: 140,
    accent: '#FB7185',
    value: 'Bug Slayer',
  },
  {
    id: 'title_tribe_legend',
    name: 'Tribe Legend Title',
    description: 'Prestige virtual title reserved for dedicated Student Tribe heroes.',
    category: 'title',
    costCoins: 300,
    accent: '#F3D299',
    value: 'Tribe Legend',
  },
  {
    id: 'theme_astral_violet',
    name: 'Astral Violet Theme',
    description: 'Virtual hub theme highlighting deep cosmic violet borders and glow.',
    category: 'theme',
    costCoins: 120,
    accent: '#8B5CF6',
    value: 'astral_violet',
  },
  {
    id: 'theme_emerald_valley',
    name: 'Emerald Valley Theme',
    description: 'Virtual hub theme inspired by the golden-hour Python valley.',
    category: 'theme',
    costCoins: 160,
    accent: '#4FF2A1',
    value: 'emerald_valley',
  },
  {
    id: 'theme_solar_citadel',
    name: 'Solar Citadel Theme',
    description: 'Virtual hub theme with warm gilded amber highlights.',
    category: 'theme',
    costCoins: 220,
    accent: '#F3B469',
    value: 'solar_citadel',
  },
  {
    id: 'frame_arcane_ring',
    name: 'Arcane Crest Frame',
    description: 'Unlock the virtual Arcane Crest ring on your student profile card.',
    category: 'frame',
    costCoins: 180,
    accent: '#38BDF8',
    value: 'arcane_ring',
  },
  {
    id: 'boost_study_codex',
    name: 'Virtual Study Codex Pack',
    description: 'Unlock bonus printable-style summary cards inside the profile showcase.',
    category: 'boost',
    costCoins: 100,
    accent: '#FDE047',
    value: 'codex_pack',
  },
];

export const DAILY_LOGIN_BONUS = {
  xp: 25,
  coins: 20,
};

export const THEME_ACCENT_STYLES: Record<string, { border: string; glow: string; label: string }> = {
  default: { border: '#A78ADB', glow: 'rgba(120, 66, 181, 0.25)', label: 'Midnight Violet' },
  astral_violet: { border: '#A855F7', glow: 'rgba(168, 85, 247, 0.32)', label: 'Astral Violet' },
  emerald_valley: { border: '#4FF2A1', glow: 'rgba(79, 242, 161, 0.24)', label: 'Emerald Valley' },
  solar_citadel: { border: '#F3B469', glow: 'rgba(243, 180, 105, 0.28)', label: 'Solar Citadel' },
};
