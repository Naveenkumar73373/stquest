import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, formatFriendlyFirestoreError, googleProvider, testConnection } from './client';
import {
  ensureUserDocs,
  isVerifiedAdminEmail,
  loadUserHistory,
  ChapterProgressDoc,
  DailyClaimDoc,
  PublicProfileDoc,
  QuizAttemptDoc,
  RewardOutcome,
  StreakRecordDoc,
  UserPrivateDoc,
  XpTransactionDoc,
} from './platformService';
import { ACHIEVEMENT_BADGES } from '../data/platformMeta';

export interface CelebrationEvent {
  id: string;
  kind: 'level_up' | 'badge';
  title: string;
  detail: string;
  accent: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  profile: UserPrivateDoc | null;
  publicProfile: PublicProfileDoc | null;
  dailyClaims: DailyClaimDoc[];
  quizAttempts: QuizAttemptDoc[];
  xpLedger: XpTransactionDoc[];
  chapterProgress: Record<string, ChapterProgressDoc>;
  streaks: StreakRecordDoc[];
  loadingData: boolean;
  authError: string | null;
  celebrations: CelebrationEvent[];
  dismissCelebration: (id: string) => void;
  signInWithGoogle: (localHints?: { completedMissionIds?: string[]; xp?: number }) => Promise<void>;
  signOutUser: () => Promise<void>;
  refreshAll: () => Promise<void>;
  applyRewardOutcome: (outcome: RewardOutcome) => Promise<void>;
  setProfileDirect: (profile: UserPrivateDoc) => void;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const FirebaseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserPrivateDoc | null>(null);
  const [publicProfile, setPublicProfile] = useState<PublicProfileDoc | null>(null);
  const [dailyClaims, setDailyClaims] = useState<DailyClaimDoc[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptDoc[]>([]);
  const [xpLedger, setXpLedger] = useState<XpTransactionDoc[]>([]);
  const [chapterProgress, setChapterProgress] = useState<Record<string, ChapterProgressDoc>>({});
  const [streaks, setStreaks] = useState<StreakRecordDoc[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [celebrations, setCelebrations] = useState<CelebrationEvent[]>([]);

  const pushCelebration = useCallback((ev: Omit<CelebrationEvent, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setCelebrations((prev) => [...prev.slice(-2), { ...ev, id }]);
    window.setTimeout(() => {
      setCelebrations((prev) => prev.filter((c) => c.id !== id));
    }, 5200);
  }, []);

  const dismissCelebration = useCallback((id: string) => {
    setCelebrations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const hydrateUser = useCallback(async (u: User, localHints?: { completedMissionIds?: string[]; xp?: number }) => {
    setLoadingData(true);
    try {
      const { profile: p, publicProfile: pub } = await ensureUserDocs(u, localHints);
      setProfile(p);
      setPublicProfile(pub);
      const history = await loadUserHistory(u.uid);
      setDailyClaims(history.dailyClaims);
      setQuizAttempts(history.quizAttempts);
      setXpLedger(history.xpLedger);
      setChapterProgress(history.chapterProgress);
      setStreaks(history.streaks);
    } catch (err) {
      setAuthError(formatFriendlyFirestoreError(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        await hydrateUser(u);
      } else {
        setProfile(null);
        setPublicProfile(null);
        setDailyClaims([]);
        setQuizAttempts([]);
        setXpLedger([]);
        setChapterProgress({});
        setStreaks([]);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, [hydrateUser]);

  const signInWithGoogle = useCallback(
    async (localHints?: { completedMissionIds?: string[]; xp?: number }) => {
      setAuthError(null);
      try {
        const res = await signInWithPopup(auth, googleProvider);
        if (res.user) {
          await hydrateUser(res.user, localHints);
        }
      } catch (err) {
        setAuthError(formatFriendlyFirestoreError(err));
      }
    },
    [hydrateUser],
  );

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const refreshAll = useCallback(async () => {
    if (!user) return;
    await hydrateUser(user);
  }, [user, hydrateUser]);

  const applyRewardOutcome = useCallback(
    async (outcome: RewardOutcome) => {
      if (outcome.profile) setProfile(outcome.profile);
      if (outcome.leveledUp) {
        pushCelebration({
          kind: 'level_up',
          title: `Level Up! Level ${outcome.newLevel}`,
          detail: 'Your mastery across ST. QUEST just reached a new tier.',
          accent: '#F3D299',
        });
      }
      for (const badgeId of outcome.unlockedBadgeIds) {
        const meta = ACHIEVEMENT_BADGES.find((b) => b.id === badgeId);
        if (meta) {
          pushCelebration({
            kind: 'badge',
            title: `Badge Unlocked: ${meta.title}`,
            detail: `+${meta.xpReward} XP · +${meta.coinsReward} Coins`,
            accent: meta.accent,
          });
        }
      }
      if (user) {
        const history = await loadUserHistory(user.uid);
        setDailyClaims(history.dailyClaims);
        setQuizAttempts(history.quizAttempts);
        setXpLedger(history.xpLedger);
        setChapterProgress(history.chapterProgress);
        setStreaks(history.streaks);
      }
    },
    [user, pushCelebration],
  );

  const isAdmin = Boolean(user?.emailVerified && isVerifiedAdminEmail(user.email));

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        isAdmin,
        profile,
        publicProfile,
        dailyClaims,
        quizAttempts,
        xpLedger,
        chapterProgress,
        streaks,
        loadingData,
        authError,
        celebrations,
        dismissCelebration,
        signInWithGoogle,
        signOutUser,
        refreshAll,
        applyRewardOutcome,
        setProfileDirect: setProfile,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useFirebaseAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useFirebaseAuth must be used inside FirebaseProvider');
  return ctx;
}
