import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ACHIEVEMENT_BADGES,
  AchievementStats,
  calculatePlatformLevel,
  computeNextStreak,
  DAILY_LOGIN_BONUS,
  getLocalDateKey,
  SkillLevel,
  SubjectId,
  VIRTUAL_REWARD_CATALOG,
} from '../data/platformMeta';
import { ADMIN_EMAIL, db, handleFirestoreError, OperationType } from './client';

export interface UserPrivateDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  preferredLanguage: SubjectId;
  skillLevel: SkillLevel;
  xp: number;
  weeklyXp: number;
  coins: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  lastDailyLoginDate?: string;
  completedQuests: number;
  completedQuizzes: number;
  totalCorrect: number;
  totalAnswered: number;
  learningMinutes: number;
  completedMissionIds?: string[];
  earnedBadges?: string[];
  ownedRewardIds?: string[];
  equippedTheme?: string;
  equippedTitle?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicProfileDoc {
  uid: string;
  displayName: string;
  displayNameLower: string;
  photoURL?: string;
  preferredLanguage: SubjectId;
  skillLevel: SkillLevel;
  xp: number;
  weeklyXp: number;
  level: number;
  currentStreak: number;
  longestStreak: number;
  completedQuests: number;
  completedQuizzes: number;
  accuracyPct: number;
  badgesCount: number;
  equippedTitle?: string;
  publicVisible: boolean;
  updatedAt?: Timestamp;
}

export interface QuizAttemptDoc {
  id?: string;
  uid: string;
  quizId: string;
  topic: string;
  language: string;
  difficulty: SkillLevel;
  correctCount: number;
  totalQuestions: number;
  scorePct: number;
  xpEarned: number;
  coinsEarned: number;
  durationSec: number;
  createdAt?: Timestamp;
}

export interface DailyClaimDoc {
  uid: string;
  dateKey: string;
  challengeId: string;
  language: string;
  difficulty: SkillLevel;
  scorePct: number;
  xpEarned: number;
  coinsEarned: number;
  createdAt?: Timestamp;
}

export interface XpTransactionDoc {
  uid: string;
  sourceKey: string;
  kind: 'mission' | 'daily' | 'quiz' | 'login' | 'achievement' | 'store' | 'challenge' | 'chapter';
  label: string;
  xpDelta: number;
  coinsDelta: number;
  createdAt?: Timestamp;
}

export interface ChapterProgressDoc {
  uid: string;
  pathId: string;
  chapterId: string;
  lessonRead: boolean;
  quizBestPct: number;
  completed: boolean;
  updatedAt?: Timestamp;
}

export interface StreakRecordDoc {
  uid: string;
  dateKey: string;
  xpGained: number;
  createdAt?: Timestamp;
}

export interface FriendRequestDoc {
  id: string;
  fromUid: string;
  toUid: string;
  fromName: string;
  toName: string;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FriendshipDoc {
  id: string;
  userA: string;
  userB: string;
  nameA: string;
  nameB: string;
  uids: string[];
  createdAt?: Timestamp;
}

export interface SocialChallengeDoc {
  id: string;
  challengerUid: string;
  opponentUid: string;
  challengerName: string;
  opponentName: string;
  participants: string[];
  language: SubjectId;
  difficulty: SkillLevel;
  questionIds: string[];
  challengerScore: number;
  opponentScore: number;
  challengerDone: boolean;
  opponentDone: boolean;
  winnerUid: string;
  status: 'pending' | 'completed';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface GiveawayDoc {
  id: string;
  title: string;
  description: string;
  rewardLabel: string;
  minLevel: number;
  minStreak: number;
  startsAt: string;
  endsAt: string;
  status: 'active' | 'closed' | 'drawn';
  winnerName: string;
  isPublic: boolean;
  updatedAt?: Timestamp;
}

export interface GiveawayEntryDoc {
  uid: string;
  displayName: string;
  levelAtEntry: number;
  streakAtEntry: number;
  createdAt?: Timestamp;
}

export interface RewardOutcome {
  applied: boolean;
  xpAwarded: number;
  coinsAwarded: number;
  leveledUp: boolean;
  newLevel: number;
  unlockedBadgeIds: string[];
  profile: UserPrivateDoc | null;
}

function safeId(raw: string, maxLen = 100): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, maxLen) || 'item';
}

function computeAccuracyPct(correct: number, answered: number): number {
  if (answered <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((correct / answered) * 100)));
}

function clampName(name: string | null | undefined, fallback = 'Explorer'): string {
  const cleaned = (name ?? '').trim().slice(0, 64);
  return cleaned || fallback;
}

function buildPublicPayload(p: UserPrivateDoc): Record<string, unknown> {
  return {
    uid: p.uid,
    displayName: p.displayName,
    displayNameLower: p.displayName.toLowerCase(),
    photoURL: (p.photoURL ?? '').slice(0, 500),
    preferredLanguage: p.preferredLanguage,
    skillLevel: p.skillLevel,
    xp: p.xp,
    weeklyXp: p.weeklyXp,
    level: p.level,
    currentStreak: p.currentStreak,
    longestStreak: p.longestStreak,
    completedQuests: p.completedQuests,
    completedQuizzes: p.completedQuizzes,
    accuracyPct: computeAccuracyPct(p.totalCorrect, p.totalAnswered),
    badgesCount: (p.earnedBadges ?? []).length,
    equippedTitle: (p.equippedTitle ?? '').slice(0, 64),
    publicVisible: true,
    updatedAt: serverTimestamp(),
  };
}

export function isVerifiedAdminEmail(email: string | null | undefined): boolean {
  return (email ?? '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

/** Ensures private user doc and public profile doc exist on sign-in. */
export async function ensureUserDocs(
  user: User,
  localHints?: { completedMissionIds?: string[]; xp?: number },
): Promise<{ profile: UserPrivateDoc; publicProfile: PublicProfileDoc }> {
  const userPath = `users/${user.uid}`;
  const pubPath = `publicProfiles/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  const pubRef = doc(db, 'publicProfiles', user.uid);

  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const existing = snap.data() as UserPrivateDoc;
      const pubSnap = await getDoc(pubRef);
      if (!pubSnap.exists()) {
        await setDoc(pubRef, buildPublicPayload(existing));
      }
      const latestPub = (pubSnap.exists() ? pubSnap.data() : buildPublicPayload(existing)) as PublicProfileDoc;
      return { profile: existing, publicProfile: latestPub };
    }

    const todayKey = getLocalDateKey();
    const displayName = clampName(user.displayName, (user.email ?? 'Explorer').split('@')[0]);
    // Respect security rule create caps (xp <= 500, coins <= 200)
    const initialXp = Math.min(500, Math.max(0, Math.round(localHints?.xp ?? 0)));
    const initialMissions = (localHints?.completedMissionIds ?? []).slice(0, 60);

    const newProfile: UserPrivateDoc = {
      uid: user.uid,
      email: user.email ?? '',
      displayName,
      photoURL: (user.photoURL ?? '').slice(0, 500),
      preferredLanguage: 'python',
      skillLevel: 'beginner',
      xp: initialXp,
      weeklyXp: initialXp,
      coins: 50,
      level: calculatePlatformLevel(initialXp),
      currentStreak: 1,
      longestStreak: 1,
      lastActiveDate: todayKey,
      lastDailyLoginDate: '',
      completedQuests: initialMissions.length,
      completedQuizzes: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      learningMinutes: 0,
      completedMissionIds: initialMissions,
      earnedBadges: [],
      ownedRewardIds: [],
      equippedTheme: 'default',
      equippedTitle: '',
    };

    const batch = writeBatch(db);
    batch.set(userRef, {
      ...newProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(pubRef, buildPublicPayload(newProfile));
    batch.set(doc(db, 'users', user.uid, 'streaks', todayKey), {
      uid: user.uid,
      dateKey: todayKey,
      xpGained: initialXp,
      createdAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      profile: newProfile,
      publicProfile: buildPublicPayload(newProfile) as unknown as PublicProfileDoc,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${userPath}|${pubPath}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  patch: Partial<Pick<UserPrivateDoc, 'displayName' | 'preferredLanguage' | 'skillLevel' | 'equippedTheme' | 'equippedTitle'>>,
): Promise<UserPrivateDoc> {
  const userPath = `users/${uid}`;
  try {
    const userRef = doc(db, 'users', uid);
    const pubRef = doc(db, 'publicProfiles', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) throw new Error('User profile not found.');
    const cur = snap.data() as UserPrivateDoc;
    const nextName = patch.displayName ? clampName(patch.displayName, cur.displayName) : cur.displayName;
    const next: UserPrivateDoc = {
      ...cur,
      ...patch,
      displayName: nextName,
    };
    const batch = writeBatch(db);
    batch.update(userRef, {
      displayName: next.displayName,
      preferredLanguage: next.preferredLanguage,
      skillLevel: next.skillLevel,
      equippedTheme: next.equippedTheme ?? 'default',
      equippedTitle: (next.equippedTitle ?? '').slice(0, 64),
      updatedAt: serverTimestamp(),
    });
    batch.update(pubRef, {
      displayName: next.displayName,
      displayNameLower: next.displayName.toLowerCase(),
      preferredLanguage: next.preferredLanguage,
      skillLevel: next.skillLevel,
      equippedTitle: (next.equippedTitle ?? '').slice(0, 64),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return next;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }
}

/**
 * Evaluates and unlocks any newly eligible achievement badges deterministically (once per badgeId).
 * Called after XP-granting actions inside safe capped updates.
 */
export async function checkAndUnlockAchievements(
  uid: string,
  extra?: Partial<{
    subjectChaptersCompleted: Partial<Record<SubjectId, number>>;
    perfectQuizzes: number;
    debuggingCleared: number;
    challengesWon: number;
  }>,
): Promise<string[]> {
  const unlocked: string[] = [];
  try {
    const userRef = doc(db, 'users', uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) return unlocked;
    const cur = snap.data() as UserPrivateDoc;
    const owned = new Set(cur.earnedBadges ?? []);

    const stats: AchievementStats = {
      completedQuests: cur.completedQuests,
      completedQuizzes: cur.completedQuizzes,
      totalCorrect: cur.totalCorrect,
      totalAnswered: cur.totalAnswered,
      longestStreak: cur.longestStreak,
      currentStreak: cur.currentStreak,
      xp: cur.xp,
      level: cur.level,
      completedMissionIds: cur.completedMissionIds ?? [],
      subjectChaptersCompleted: extra?.subjectChaptersCompleted ?? {},
      perfectQuizzes: extra?.perfectQuizzes ?? 0,
      debuggingCleared: extra?.debuggingCleared ?? 0,
      challengesWon: extra?.challengesWon ?? 0,
    };

    for (const badge of ACHIEVEMENT_BADGES) {
      if (owned.has(badge.id)) continue;
      if (!badge.isUnlocked(stats)) continue;

      const achRef = doc(db, 'users', uid, 'achievements', badge.id);
      const ledgerKey = safeId(`ach_${badge.id}`);
      const ledgerRef = doc(db, 'users', uid, 'xpLedger', ledgerKey);

      const awarded = await runTransaction(db, async (tx) => {
        const achSnap = await tx.get(achRef);
        const ledSnap = await tx.get(ledgerRef);
        const uSnap = await tx.get(userRef);
        if (!uSnap.exists() || achSnap.exists() || ledSnap.exists()) return false;
        const u = uSnap.data() as UserPrivateDoc;
        const newXp = u.xp + Math.min(300, badge.xpReward);
        const newCoins = u.coins + Math.min(150, badge.coinsReward);
        const nextBadges = Array.from(new Set([...(u.earnedBadges ?? []), badge.id])).slice(0, 40);
        const updatedProfile: UserPrivateDoc = {
          ...u,
          xp: newXp,
          weeklyXp: u.weeklyXp + Math.min(300, badge.xpReward),
          coins: newCoins,
          level: calculatePlatformLevel(newXp),
          earnedBadges: nextBadges,
        };
        tx.set(achRef, {
          uid,
          badgeId: badge.id,
          xpReward: badge.xpReward,
          coinsReward: badge.coinsReward,
          createdAt: serverTimestamp(),
        });
        tx.set(ledgerRef, {
          uid,
          sourceKey: ledgerKey,
          kind: 'achievement',
          label: `Badge: ${badge.title}`.slice(0, 120),
          xpDelta: badge.xpReward,
          coinsDelta: badge.coinsReward,
          createdAt: serverTimestamp(),
        });
        tx.update(userRef, {
          xp: updatedProfile.xp,
          weeklyXp: updatedProfile.weeklyXp,
          coins: updatedProfile.coins,
          level: updatedProfile.level,
          earnedBadges: nextBadges,
          updatedAt: serverTimestamp(),
        });
        tx.update(doc(db, 'publicProfiles', uid), {
          xp: updatedProfile.xp,
          weeklyXp: updatedProfile.weeklyXp,
          level: updatedProfile.level,
          badgesCount: nextBadges.length,
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (awarded) unlocked.push(badge.id);
    }
    return unlocked;
  } catch (err) {
    console.warn('Achievement check warning:', err);
    return unlocked;
  }
}

/** Core atomic ledger-guarded XP & coin awarder preventing duplicate rewards. */
export async function awardXpAndCoinsAtomic(
  uid: string,
  opts: {
    sourceKey: string;
    kind: XpTransactionDoc['kind'];
    label: string;
    xpDelta: number;
    coinsDelta: number;
    incrementQuests?: number;
    incrementQuizzes?: number;
    addCorrect?: number;
    addAnswered?: number;
    addMinutes?: number;
    completedMissionId?: string;
    dailyLoginDate?: string;
    dailyClaim?: Omit<DailyClaimDoc, 'uid' | 'createdAt'>;
    quizAttempt?: Omit<QuizAttemptDoc, 'uid' | 'createdAt' | 'id'>;
    chapterUpdate?: { pathId: string; chapterId: string; lessonRead: boolean; quizBestPct: number; completed: boolean };
  },
): Promise<RewardOutcome> {
  const sourceKey = safeId(opts.sourceKey);
  const xpGain = Math.min(500, Math.max(0, Math.round(opts.xpDelta)));
  const coinGain = Math.min(250, Math.max(0, Math.round(opts.coinsDelta)));
  const todayKey = getLocalDateKey();

  const userRef = doc(db, 'users', uid);
  const pubRef = doc(db, 'publicProfiles', uid);
  const ledgerRef = doc(db, 'users', uid, 'xpLedger', sourceKey);
  const streakRef = doc(db, 'users', uid, 'streaks', todayKey);

  try {
    const txResult = await runTransaction(db, async (tx) => {
      const [uSnap, ledSnap, streakSnap] = await Promise.all([
        tx.get(userRef),
        tx.get(ledgerRef),
        tx.get(streakRef),
      ]);
      if (!uSnap.exists()) throw new Error('User profile not found.');
      const cur = uSnap.data() as UserPrivateDoc;

      if (ledSnap.exists()) {
        return {
          applied: false,
          leveledUp: false,
          newLevel: cur.level,
          profile: cur,
        };
      }

      const prevLevel = cur.level;
      const nextXp = cur.xp + xpGain;
      const nextWeeklyXp = cur.weeklyXp + xpGain;
      const nextCoins = cur.coins + coinGain;
      const nextLevel = calculatePlatformLevel(nextXp);

      const streak = computeNextStreak(cur.lastActiveDate, cur.currentStreak, cur.longestStreak, todayKey);
      const nextMissionIds =
        opts.completedMissionId && !(cur.completedMissionIds ?? []).includes(opts.completedMissionId)
          ? [...(cur.completedMissionIds ?? []), opts.completedMissionId].slice(0, 60)
          : cur.completedMissionIds ?? [];

      const nextProfile: UserPrivateDoc = {
        ...cur,
        xp: nextXp,
        weeklyXp: nextWeeklyXp,
        coins: nextCoins,
        level: nextLevel,
        currentStreak: streak.currentStreak,
        longestStreak: streak.longestStreak,
        lastActiveDate: streak.lastActiveDate,
        lastDailyLoginDate: opts.dailyLoginDate ?? cur.lastDailyLoginDate ?? '',
        completedQuests: cur.completedQuests + (opts.incrementQuests ?? 0),
        completedQuizzes: cur.completedQuizzes + (opts.incrementQuizzes ?? 0),
        totalCorrect: cur.totalCorrect + (opts.addCorrect ?? 0),
        totalAnswered: cur.totalAnswered + (opts.addAnswered ?? 0),
        learningMinutes: cur.learningMinutes + (opts.addMinutes ?? 0),
        completedMissionIds: nextMissionIds,
      };

      tx.set(ledgerRef, {
        uid,
        sourceKey,
        kind: opts.kind,
        label: opts.label.slice(0, 120),
        xpDelta: xpGain,
        coinsDelta: coinGain,
        createdAt: serverTimestamp(),
      });

      tx.update(userRef, {
        xp: nextProfile.xp,
        weeklyXp: nextProfile.weeklyXp,
        coins: nextProfile.coins,
        level: nextProfile.level,
        currentStreak: nextProfile.currentStreak,
        longestStreak: nextProfile.longestStreak,
        lastActiveDate: nextProfile.lastActiveDate,
        lastDailyLoginDate: nextProfile.lastDailyLoginDate,
        completedQuests: nextProfile.completedQuests,
        completedQuizzes: nextProfile.completedQuizzes,
        totalCorrect: nextProfile.totalCorrect,
        totalAnswered: nextProfile.totalAnswered,
        learningMinutes: nextProfile.learningMinutes,
        completedMissionIds: nextMissionIds,
        updatedAt: serverTimestamp(),
      });

      tx.update(pubRef, {
        xp: nextProfile.xp,
        weeklyXp: nextProfile.weeklyXp,
        level: nextProfile.level,
        currentStreak: nextProfile.currentStreak,
        longestStreak: nextProfile.longestStreak,
        completedQuests: nextProfile.completedQuests,
        completedQuizzes: nextProfile.completedQuizzes,
        accuracyPct: computeAccuracyPct(nextProfile.totalCorrect, nextProfile.totalAnswered),
        updatedAt: serverTimestamp(),
      });

      if (!streakSnap.exists()) {
        tx.set(streakRef, {
          uid,
          dateKey: todayKey,
          xpGained: xpGain,
          createdAt: serverTimestamp(),
        });
      }

      if (opts.dailyClaim) {
        const dcRef = doc(db, 'users', uid, 'dailyClaims', opts.dailyClaim.dateKey);
        tx.set(dcRef, {
          uid,
          dateKey: opts.dailyClaim.dateKey,
          challengeId: opts.dailyClaim.challengeId.slice(0, 80),
          language: opts.dailyClaim.language.slice(0, 24),
          difficulty: opts.dailyClaim.difficulty,
          scorePct: opts.dailyClaim.scorePct,
          xpEarned: Math.min(250, opts.dailyClaim.xpEarned),
          coinsEarned: Math.min(100, opts.dailyClaim.coinsEarned),
          createdAt: serverTimestamp(),
        });
      }

      if (opts.quizAttempt) {
        const qaId = safeId(`qa_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 80);
        tx.set(doc(db, 'users', uid, 'quizAttempts', qaId), {
          uid,
          quizId: opts.quizAttempt.quizId.slice(0, 80),
          topic: opts.quizAttempt.topic.slice(0, 80),
          language: opts.quizAttempt.language.slice(0, 24),
          difficulty: opts.quizAttempt.difficulty,
          correctCount: opts.quizAttempt.correctCount,
          totalQuestions: opts.quizAttempt.totalQuestions,
          scorePct: opts.quizAttempt.scorePct,
          xpEarned: Math.min(500, opts.quizAttempt.xpEarned),
          coinsEarned: Math.min(200, opts.quizAttempt.coinsEarned),
          durationSec: Math.min(7200, Math.max(0, Math.round(opts.quizAttempt.durationSec))),
          createdAt: serverTimestamp(),
        });
      }

      if (opts.chapterUpdate) {
        const chRef = doc(db, 'users', uid, 'chapterProgress', opts.chapterUpdate.chapterId);
        tx.set(chRef, {
          uid,
          pathId: opts.chapterUpdate.pathId,
          chapterId: opts.chapterUpdate.chapterId,
          lessonRead: opts.chapterUpdate.lessonRead,
          quizBestPct: opts.chapterUpdate.quizBestPct,
          completed: opts.chapterUpdate.completed,
          updatedAt: serverTimestamp(),
        });
      }

      return {
        applied: true,
        leveledUp: nextLevel > prevLevel,
        newLevel: nextLevel,
        profile: nextProfile,
      };
    });

    if (!txResult.applied) {
      return {
        applied: false,
        xpAwarded: 0,
        coinsAwarded: 0,
        leveledUp: false,
        newLevel: txResult.newLevel,
        unlockedBadgeIds: [],
        profile: txResult.profile,
      };
    }

    const chapterExtra =
      opts.chapterUpdate?.completed && opts.chapterUpdate.pathId
        ? { [opts.chapterUpdate.pathId as SubjectId]: 1 }
        : undefined;
    const isPerfect = (opts.quizAttempt?.scorePct ?? 0) === 100;
    const unlockedBadgeIds = await checkAndUnlockAchievements(uid, {
      subjectChaptersCompleted: chapterExtra,
      perfectQuizzes: isPerfect ? 1 : 0,
    });

    // Re-read final profile if badges added bonus XP
    let finalProfile = txResult.profile;
    if (unlockedBadgeIds.length > 0) {
      const refreshed = await getDoc(userRef);
      if (refreshed.exists()) finalProfile = refreshed.data() as UserPrivateDoc;
    }

    return {
      applied: true,
      xpAwarded: xpGain,
      coinsAwarded: coinGain,
      leveledUp: finalProfile.level > (txResult.profile.level - (txResult.leveledUp ? 1 : 0)),
      newLevel: finalProfile.level,
      unlockedBadgeIds,
      profile: finalProfile,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/xpLedger/${sourceKey}`);
  }
}

export async function claimDailyLoginReward(uid: string): Promise<RewardOutcome> {
  const todayKey = getLocalDateKey();
  return awardXpAndCoinsAtomic(uid, {
    sourceKey: `login_${todayKey}`,
    kind: 'login',
    label: `Daily Login Bonus (${todayKey})`,
    xpDelta: DAILY_LOGIN_BONUS.xp,
    coinsDelta: DAILY_LOGIN_BONUS.coins,
    dailyLoginDate: todayKey,
  });
}

export async function purchaseRewardItem(uid: string, rewardId: string): Promise<UserPrivateDoc> {
  const item = VIRTUAL_REWARD_CATALOG.find((r) => r.id === rewardId);
  if (!item) throw new Error('Reward item not found.');
  const ledgerKey = safeId(`store_${rewardId}`);
  const userRef = doc(db, 'users', uid);
  const ledgerRef = doc(db, 'users', uid, 'xpLedger', ledgerKey);
  const pubRef = doc(db, 'publicProfiles', uid);

  try {
    return await runTransaction(db, async (tx) => {
      const [uSnap, lSnap] = await Promise.all([tx.get(userRef), tx.get(ledgerRef)]);
      if (!uSnap.exists()) throw new Error('User profile not found.');
      const cur = uSnap.data() as UserPrivateDoc;
      if ((cur.ownedRewardIds ?? []).includes(rewardId) || lSnap.exists()) {
        return cur;
      }
      if (cur.coins < item.costCoins) {
        throw new Error(`Need ${item.costCoins} coins to unlock ${item.name}.`);
      }
      const nextCoins = cur.coins - item.costCoins;
      const nextOwned = Array.from(new Set([...(cur.ownedRewardIds ?? []), rewardId])).slice(0, 60);
      const nextTheme = item.category === 'theme' ? item.value : cur.equippedTheme ?? 'default';
      const nextTitle = item.category === 'title' ? item.value : cur.equippedTitle ?? '';

      tx.set(ledgerRef, {
        uid,
        sourceKey: ledgerKey,
        kind: 'store',
        label: `Unlocked: ${item.name}`.slice(0, 120),
        xpDelta: 0,
        coinsDelta: -item.costCoins,
        createdAt: serverTimestamp(),
      });
      tx.update(userRef, {
        coins: nextCoins,
        ownedRewardIds: nextOwned,
        equippedTheme: nextTheme,
        equippedTitle: nextTitle,
        updatedAt: serverTimestamp(),
      });
      if (item.category === 'title') {
        tx.update(pubRef, {
          equippedTitle: nextTitle,
          updatedAt: serverTimestamp(),
        });
      }
      return {
        ...cur,
        coins: nextCoins,
        ownedRewardIds: nextOwned,
        equippedTheme: nextTheme,
        equippedTitle: nextTitle,
      };
    });
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Need ')) throw err;
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}/xpLedger/${ledgerKey}`);
  }
}

export async function loadUserHistory(uid: string): Promise<{
  dailyClaims: DailyClaimDoc[];
  quizAttempts: QuizAttemptDoc[];
  xpLedger: XpTransactionDoc[];
  chapterProgress: Record<string, ChapterProgressDoc>;
  streaks: StreakRecordDoc[];
}> {
  try {
    const [dcSnap, qaSnap, ledSnap, chSnap, stSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'dailyClaims'), orderBy('createdAt', 'desc'), limit(35))),
      getDocs(query(collection(db, 'users', uid, 'quizAttempts'), orderBy('createdAt', 'desc'), limit(40))),
      getDocs(query(collection(db, 'users', uid, 'xpLedger'), orderBy('createdAt', 'desc'), limit(30))),
      getDocs(query(collection(db, 'users', uid, 'chapterProgress'), limit(60))),
      getDocs(query(collection(db, 'users', uid, 'streaks'), orderBy('dateKey', 'desc'), limit(45))),
    ]);

    const chapterProgress: Record<string, ChapterProgressDoc> = {};
    chSnap.forEach((d) => {
      const data = d.data() as ChapterProgressDoc;
      chapterProgress[data.chapterId] = data;
    });

    return {
      dailyClaims: dcSnap.docs.map((d) => d.data() as DailyClaimDoc),
      quizAttempts: qaSnap.docs.map((d) => ({ id: d.id, ...(d.data() as QuizAttemptDoc) })),
      xpLedger: ledSnap.docs.map((d) => d.data() as XpTransactionDoc),
      chapterProgress,
      streaks: stSnap.docs.map((d) => d.data() as StreakRecordDoc),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, `users/${uid}`);
  }
}

export async function markChapterLessonRead(uid: string, pathId: SubjectId, chapterId: string, existing?: ChapterProgressDoc) {
  const path = `users/${uid}/chapterProgress/${chapterId}`;
  try {
    const ref = doc(db, 'users', uid, 'chapterProgress', chapterId);
    if (existing) {
      await updateDoc(ref, {
        lessonRead: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid,
        pathId,
        chapterId,
        lessonRead: true,
        quizBestPct: 0,
        completed: false,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ===================== SOCIAL: PROFILES, FRIENDS, 1v1, LEADERBOARD =====================

export async function searchPublicProfiles(term: string, excludeUid: string): Promise<PublicProfileDoc[]> {
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('publicVisible', '==', true),
      orderBy('xp', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    const needle = term.trim().toLowerCase();
    return snap.docs
      .map((d) => d.data() as PublicProfileDoc)
      .filter((p) => p.uid !== excludeUid && (!needle || p.displayNameLower.includes(needle)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
  }
}

export async function loadLeaderboard(mode: 'global' | 'weekly' | 'friends', friendUids: string[]): Promise<PublicProfileDoc[]> {
  try {
    const field = mode === 'weekly' ? 'weeklyXp' : 'xp';
    const q = query(
      collection(db, 'publicProfiles'),
      where('publicVisible', '==', true),
      orderBy(field, 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    const all = snap.docs.map((d) => d.data() as PublicProfileDoc);
    if (mode === 'friends') {
      const set = new Set(friendUids);
      return all.filter((p) => set.has(p.uid));
    }
    return all;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
  }
}

export async function loadFriendsAndRequests(uid: string): Promise<{
  friends: FriendshipDoc[];
  incoming: FriendRequestDoc[];
  outgoing: FriendRequestDoc[];
}> {
  try {
    const [fSnap, inSnap, outSnap] = await Promise.all([
      getDocs(query(collection(db, 'friendships'), where('uids', 'array-contains', uid), limit(50))),
      getDocs(query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(30))),
      getDocs(query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(30))),
    ]);

    return {
      friends: fSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FriendshipDoc, 'id'>) })),
      incoming: inSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        .filter((r) => r.status === 'pending'),
      outgoing: outSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<FriendRequestDoc, 'id'>) }))
        .filter((r) => r.status === 'pending'),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'friendships|friendRequests');
  }
}

export async function sendFriendRequest(
  fromProfile: { uid: string; displayName: string },
  toProfile: { uid: string; displayName: string },
) {
  const reqId = `${fromProfile.uid}_${toProfile.uid}`;
  const reqPath = `friendRequests/${reqId}`;
  try {
    const ref = doc(db, 'friendRequests', reqId);
    const existing = await getDoc(ref);
    if (existing.exists() && existing.data().status === 'pending') return;
    await setDoc(ref, {
      fromUid: fromProfile.uid,
      toUid: toProfile.uid,
      fromName: clampName(fromProfile.displayName),
      toName: clampName(toProfile.displayName),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, reqPath);
  }
}

export async function respondFriendRequest(req: FriendRequestDoc, accept: boolean) {
  const reqRef = doc(db, 'friendRequests', req.id);
  try {
    if (!accept) {
      await updateDoc(reqRef, {
        status: 'rejected',
        updatedAt: serverTimestamp(),
      });
      return;
    }
    const [userA, userB] = [req.fromUid, req.toUid].sort();
    const nameA = userA === req.fromUid ? req.fromName : req.toName;
    const nameB = userB === req.fromUid ? req.fromName : req.toName;
    const pairId = `${userA}_${userB}`;

    // Commit request update first so friendship security rule `exists(friendRequests/...)` succeeds reliably
    await updateDoc(reqRef, {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'friendships', pairId), {
      userA,
      userB,
      nameA,
      nameB,
      uids: [userA, userB],
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `friendRequests/${req.id}`);
  }
}

export async function removeFriend(pairId: string) {
  try {
    await deleteDoc(doc(db, 'friendships', pairId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `friendships/${pairId}`);
  }
}

export async function createSocialChallenge(
  challenger: { uid: string; displayName: string },
  opponent: { uid: string; displayName: string },
  language: SubjectId,
  difficulty: SkillLevel,
  questionIds: string[],
): Promise<string> {
  const id = safeId(`ch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, 80);
  try {
    await setDoc(doc(db, 'socialChallenges', id), {
      challengerUid: challenger.uid,
      opponentUid: opponent.uid,
      challengerName: clampName(challenger.displayName),
      opponentName: clampName(opponent.displayName),
      participants: [challenger.uid, opponent.uid],
      language,
      difficulty,
      questionIds: questionIds.slice(0, 10),
      challengerScore: 0,
      opponentScore: 0,
      challengerDone: false,
      opponentDone: false,
      winnerUid: '',
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `socialChallenges/${id}`);
  }
}

export async function loadSocialChallenges(uid: string): Promise<SocialChallengeDoc[]> {
  try {
    const q = query(
      collection(db, 'socialChallenges'),
      where('participants', 'array-contains', uid),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<SocialChallengeDoc, 'id'>) }))
      .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'socialChallenges');
  }
}

export async function submitChallengeScore(
  challengeId: string,
  uid: string,
  score: number,
): Promise<SocialChallengeDoc> {
  const ref = doc(db, 'socialChallenges', challengeId);
  const clampedScore = Math.max(0, Math.min(1500, Math.round(score)));
  try {
    const updated = await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('Challenge not found.');
      const cur = snap.data() as Omit<SocialChallengeDoc, 'id'>;
      const isChallenger = uid === cur.challengerUid;
      const isOpponent = uid === cur.opponentUid;
      if (!isChallenger && !isOpponent) throw new Error('Not a participant in this challenge.');

      const nextChallengerScore = isChallenger ? clampedScore : cur.challengerScore;
      const nextOpponentScore = isOpponent ? clampedScore : cur.opponentScore;
      const nextChallengerDone = isChallenger ? true : cur.challengerDone;
      const nextOpponentDone = isOpponent ? true : cur.opponentDone;
      const bothDone = nextChallengerDone && nextOpponentDone;
      const winnerUid = bothDone
        ? nextChallengerScore > nextOpponentScore
          ? cur.challengerUid
          : nextOpponentScore > nextChallengerScore
          ? cur.opponentUid
          : 'draw'
        : '';
      const nextStatus: 'pending' | 'completed' = bothDone ? 'completed' : 'pending';

      const patch = isChallenger
        ? {
            challengerScore: nextChallengerScore,
            challengerDone: true,
            winnerUid,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          }
        : {
            opponentScore: nextOpponentScore,
            opponentDone: true,
            winnerUid,
            status: nextStatus,
            updatedAt: serverTimestamp(),
          };

      tx.update(ref, patch);
      return {
        id: challengeId,
        ...cur,
        challengerScore: nextChallengerScore,
        opponentScore: nextOpponentScore,
        challengerDone: nextChallengerDone,
        opponentDone: nextOpponentDone,
        winnerUid,
        status: nextStatus,
      };
    });

    // Award participation XP (once per user per duel) and check duelist badge if won
    await awardXpAndCoinsAtomic(uid, {
      sourceKey: `duel_${challengeId}`,
      kind: 'challenge',
      label: `1v1 Quiz Duel (${updated.language.toUpperCase()})`,
      xpDelta: updated.winnerUid === uid ? 80 : 40,
      coinsDelta: updated.winnerUid === uid ? 35 : 15,
      incrementQuizzes: 1,
    });

    if (updated.winnerUid === uid) {
      await checkAndUnlockAchievements(uid, { challengesWon: 1 });
    }
    return updated;
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `socialChallenges/${challengeId}`);
  }
}

// ===================== VIRTUAL COMMUNITY GIVEAWAYS =====================

export async function loadGiveaways(uid: string): Promise<{
  giveaways: GiveawayDoc[];
  enteredIds: string[];
}> {
  try {
    const q = query(
      collection(db, 'giveaways'),
      where('isPublic', '==', true),
      limit(20),
    );
    const snap = await getDocs(q);
    const giveaways = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GiveawayDoc, 'id'>) }));

    const enteredIds: string[] = [];
    await Promise.all(
      giveaways.map(async (g) => {
        const entrySnap = await getDoc(doc(db, 'giveaways', g.id, 'entries', uid));
        if (entrySnap.exists()) enteredIds.push(g.id);
      }),
    );
    return { giveaways, enteredIds };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'giveaways');
  }
}

export async function enterGiveaway(
  giveawayId: string,
  profile: UserPrivateDoc,
): Promise<void> {
  const entryPath = `giveaways/${giveawayId}/entries/${profile.uid}`;
  try {
    const ref = doc(db, 'giveaways', giveawayId, 'entries', profile.uid);
    const existing = await getDoc(ref);
    if (existing.exists()) throw new Error('You have already entered this virtual event.');
    await setDoc(ref, {
      uid: profile.uid,
      displayName: clampName(profile.displayName),
      levelAtEntry: profile.level,
      streakAtEntry: profile.currentStreak,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('already entered')) throw err;
    handleFirestoreError(err, OperationType.CREATE, entryPath);
  }
}

/** Admin-only starter virtual giveaway seeding (never promises real cash/prizes). */
export async function seedStarterGiveaways(): Promise<void> {
  const today = getLocalDateKey();
  const events: Omit<GiveawayDoc, 'updatedAt'>[] = [
    {
      id: 'virtual_winter_crest',
      title: 'Season Crest Spotlight (Virtual)',
      description: 'Community draw awarding an exclusive in-platform Season Crest title and virtual coin bundle. No real-money prizes.',
      rewardLabel: 'Exclusive Virtual Title + 250 Virtual Coins',
      minLevel: 1,
      minStreak: 1,
      startsAt: today,
      endsAt: '2027-01-31',
      status: 'active',
      winnerName: '',
      isPublic: true,
    },
    {
      id: 'virtual_streak_legends',
      title: '7-Day Streak Showcase (Virtual)',
      description: 'Special celebration draw for consistent ST. QUEST learners who maintain a 3+ day streak. Virtual cosmetic rewards only.',
      rewardLabel: 'Astral Banner Badge (Virtual Cosmetic)',
      minLevel: 2,
      minStreak: 3,
      startsAt: today,
      endsAt: '2027-02-28',
      status: 'active',
      winnerName: '',
      isPublic: true,
    },
    {
      id: 'virtual_founder_archive',
      title: 'Founders Coding Cup (Completed)',
      description: 'Past community showcase recognizing our earliest virtual arena participants.',
      rewardLabel: 'Pioneer Laurels Virtual Title',
      minLevel: 1,
      minStreak: 1,
      startsAt: '2026-11-01',
      endsAt: '2026-12-01',
      status: 'drawn',
      winnerName: 'Community Pioneer',
      isPublic: true,
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const ev of events) {
      const { id, ...rest } = ev;
      batch.set(doc(db, 'giveaways', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'giveaways');
  }
}

/** Syncs a completed 3D world mission cleanly to Firestore XP, ledger, streak & badges. */
export async function syncMissionCompletionToCloud(
  uid: string,
  missionId: string,
  missionTitle: string,
  xpReward: number,
): Promise<RewardOutcome> {
  return awardXpAndCoinsAtomic(uid, {
    sourceKey: `mission_${missionId}`,
    kind: 'mission',
    label: `3D Mission: ${missionTitle}`,
    xpDelta: Math.min(350, xpReward),
    coinsDelta: 35,
    incrementQuests: 1,
    addMinutes: 10,
    completedMissionId: missionId,
  });
}
