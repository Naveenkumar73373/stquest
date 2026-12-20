import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck2,
  Coins,
  Compass,
  Flame,
  Gift,
  Home,
  LogIn,
  Menu,
  Sparkles,
  Swords,
  Trophy,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import { RegionId, SaveState } from '../../game/core/types';
import { getLocalDateKey, SkillLevel, SubjectId } from '../../data/platformMeta';
import {
  generateDailyChallenge,
  getQuestionsByIds,
  PlatformQuestion,
} from '../../data/platformQuestions';
import { LearningChapter } from '../../data/platformCurriculum';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import {
  awardXpAndCoinsAtomic,
  SocialChallengeDoc,
  submitChallengeScore,
} from '../../firebase/platformService';
import { DashboardView } from './DashboardView';
import { DailyQuestsView } from './DailyQuestsView';
import { LearningPathsView } from './LearningPathsView';
import { AchievementsView } from './AchievementsView';
import { RewardsView } from './RewardsView';
import { SocialView } from './SocialView';
import { ProfileView } from './ProfileView';
import { QuizCompletionResult, QuizEngine } from './QuizEngine';

export type PlatformTab =
  | 'home'
  | 'daily'
  | 'paths'
  | 'challenges'
  | 'friends'
  | 'leaderboard'
  | 'achievements'
  | 'rewards'
  | 'profile';

interface PlatformShellProps {
  save: SaveState;
  initialTab?: PlatformTab;
  onEnterWorld: (regionId?: RegionId) => void;
  onClose: () => void;
  onToast: (title: string, detail?: string, tone?: 'info' | 'success' | 'warning' | 'danger') => void;
}

interface ActiveQuizSession {
  kind: 'daily' | 'chapter' | 'duel';
  title: string;
  subtitle: string;
  modeLabel: string;
  questions: PlatformQuestion[];
  timeLimitSec: number;
  baseXp: number;
  baseCoins: number;
  challengeId?: string;
  chapter?: LearningChapter;
  dailyMeta?: { dateKey: string; challengeId: string; lang: SubjectId; diff: SkillLevel };
}

const NAV_ITEMS: { id: PlatformTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'daily', label: 'Daily Quests', icon: CalendarCheck2 },
  { id: 'paths', label: 'Learning Paths', icon: BookOpen },
  { id: 'challenges', label: 'Challenges', icon: Swords },
  { id: 'friends', label: 'Friends', icon: Users },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'rewards', label: 'Rewards', icon: Gift },
  { id: 'profile', label: 'Profile', icon: UserIcon },
];

export const PlatformShell: React.FC<PlatformShellProps> = ({
  save,
  initialTab = 'home',
  onEnterWorld,
  onClose,
  onToast,
}) => {
  const {
    user,
    profile,
    authError,
    clearAuthError,
    signInWithGoogle,
    applyRewardOutcome,
    chapterProgress,
    dailyClaims,
    refreshAll,
  } = useFirebaseAuth();
  const [tab, setTab] = useState<PlatformTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [quizSession, setQuizSession] = useState<ActiveQuizSession | null>(null);

  const handleSignIn = () => {
    void signInWithGoogle({
      completedMissionIds: save.completedMissionIds,
      xp: save.player.xp,
    });
  };

  const launchDailyQuiz = (lang?: SubjectId, diff?: SkillLevel) => {
    const todayKey = getLocalDateKey();
    const l = lang ?? profile?.preferredLanguage ?? 'python';
    const d = diff ?? profile?.skillLevel ?? 'beginner';
    const plan = generateDailyChallenge(todayKey, l, d);
    setQuizSession({
      kind: 'daily',
      title: plan.title,
      subtitle: `${todayKey} · Personalized ${d} challenge`,
      modeLabel: 'Daily Quest',
      questions: plan.questions,
      timeLimitSec: plan.timeLimitSec,
      baseXp: plan.xpReward,
      baseCoins: plan.coinsReward,
      dailyMeta: { dateKey: todayKey, challengeId: plan.id, lang: l, diff: d },
    });
  };

  const launchChapterQuiz = (chapter: LearningChapter) => {
    const qs = getQuestionsByIds(chapter.quizQuestionIds);
    setQuizSession({
      kind: 'chapter',
      title: chapter.title,
      subtitle: `${chapter.pathId.toUpperCase()} · Chapter ${chapter.order}`,
      modeLabel: 'Chapter Mastery Quiz',
      questions: qs,
      timeLimitSec: 180,
      baseXp: chapter.xpReward,
      baseCoins: chapter.coinsReward,
      chapter,
    });
  };

  const launchDuelQuiz = (challenge: SocialChallengeDoc) => {
    const qs = getQuestionsByIds(challenge.questionIds);
    setQuizSession({
      kind: 'duel',
      title: `1v1 Duel: ${challenge.challengerName} vs ${challenge.opponentName}`,
      subtitle: `${challenge.language.toUpperCase()} · ${challenge.difficulty}`,
      modeLabel: 'Social Arena 1v1',
      questions: qs,
      timeLimitSec: 180,
      baseXp: 80,
      baseCoins: 35,
      challengeId: challenge.id,
    });
  };

  const handleFinishQuiz = async (result: QuizCompletionResult) => {
    if (!quizSession) return;
    if (!user) {
      onToast(
        'Practice Complete',
        `Score ${result.scorePct}%. Sign in with Google to save XP & coins to the cloud!`,
        'info',
      );
      return;
    }

    if (quizSession.kind === 'duel' && quizSession.challengeId) {
      const scorePoints = result.correctCount * 200 + Math.max(0, 180 - result.durationSec);
      const updated = await submitChallengeScore(quizSession.challengeId, user.uid, scorePoints);
      await refreshAll();
      onToast(
        updated.status === 'completed' ? '1v1 Battle Complete!' : 'Score Submitted!',
        updated.status === 'completed'
          ? updated.winnerUid === user.uid
            ? 'You won the duel!'
            : updated.winnerUid === 'draw'
            ? 'Match ended in a draw.'
            : 'Good fight! Rematch anytime.'
          : 'Waiting for your friend to finish their round.',
        'success',
      );
      return;
    }

    if (quizSession.kind === 'daily' && quizSession.dailyMeta) {
      const { dateKey, challengeId, lang, diff } = quizSession.dailyMeta;
      const alreadyClaimed = dailyClaims.some((c) => c.dateKey === dateKey);
      const outcome = await awardXpAndCoinsAtomic(user.uid, {
        sourceKey: alreadyClaimed ? `practice_${dateKey}_${Date.now()}` : `daily_${dateKey}`,
        kind: alreadyClaimed ? 'quiz' : 'daily',
        label: alreadyClaimed
          ? `Daily Practice (${lang.toUpperCase()})`
          : `Daily Quest (${dateKey})`,
        xpDelta: alreadyClaimed ? 15 : result.xpEarned,
        coinsDelta: alreadyClaimed ? 5 : result.coinsEarned,
        incrementQuests: alreadyClaimed ? 0 : 1,
        incrementQuizzes: 1,
        addCorrect: result.correctCount,
        addAnswered: result.totalQuestions,
        addMinutes: Math.max(1, Math.round(result.durationSec / 60)),
        dailyClaim: alreadyClaimed
          ? undefined
          : {
              dateKey,
              challengeId,
              language: lang,
              difficulty: diff,
              scorePct: result.scorePct,
              xpEarned: result.xpEarned,
              coinsEarned: result.coinsEarned,
            },
        quizAttempt: {
          quizId: challengeId,
          topic: `Daily ${lang.toUpperCase()} Quest`,
          language: lang,
          difficulty: diff,
          correctCount: result.correctCount,
          totalQuestions: result.totalQuestions,
          scorePct: result.scorePct,
          xpEarned: alreadyClaimed ? 15 : result.xpEarned,
          coinsEarned: alreadyClaimed ? 5 : result.coinsEarned,
          durationSec: result.durationSec,
        },
      });
      await applyRewardOutcome(outcome);
      onToast(
        alreadyClaimed ? 'Practice Saved' : 'Daily Quest Claimed!',
        alreadyClaimed
          ? '+15 practice XP earned.'
          : `+${outcome.xpAwarded} XP · +${outcome.coinsAwarded} Coins saved!`,
        'success',
      );
      return;
    }

    if (quizSession.kind === 'chapter' && quizSession.chapter) {
      const ch = quizSession.chapter;
      const prev = chapterProgress[ch.id];
      const passed = result.scorePct >= 50;
      const best = Math.max(prev?.quizBestPct ?? 0, result.scorePct);
      const outcome = await awardXpAndCoinsAtomic(user.uid, {
        sourceKey: prev?.completed
          ? `ch_retry_${ch.id}_${Date.now()}`
          : `chapter_${ch.id}`,
        kind: 'chapter',
        label: `Chapter: ${ch.title}`,
        xpDelta: prev?.completed ? 20 : result.xpEarned,
        coinsDelta: prev?.completed ? 5 : result.coinsEarned,
        incrementQuests: !prev?.completed && passed ? 1 : 0,
        incrementQuizzes: 1,
        addCorrect: result.correctCount,
        addAnswered: result.totalQuestions,
        addMinutes: Math.max(2, Math.round(result.durationSec / 60)),
        chapterUpdate: {
          pathId: ch.pathId,
          chapterId: ch.id,
          lessonRead: true,
          quizBestPct: best,
          completed: Boolean(prev?.completed || passed),
        },
        quizAttempt: {
          quizId: ch.id,
          topic: ch.title,
          language: ch.pathId,
          difficulty: ch.difficulty,
          correctCount: result.correctCount,
          totalQuestions: result.totalQuestions,
          scorePct: result.scorePct,
          xpEarned: prev?.completed ? 20 : result.xpEarned,
          coinsEarned: prev?.completed ? 5 : result.coinsEarned,
          durationSec: result.durationSec,
        },
      });
      await applyRewardOutcome(outcome);
      onToast(
        passed ? 'Chapter Completed!' : 'Good Attempt!',
        passed ? `Unlocked next chapter in ${ch.pathId.toUpperCase()}!` : 'Score 50%+ to unlock the next chapter.',
        passed ? 'success' : 'warning',
      );
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex bg-[#080F20] text-[#F2EFFA] overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#0D0919] border-r border-[#A78ADB]/18 p-4">
        <div className="flex items-center justify-between px-2 py-2 mb-5">
          <img
            src="/assets/st-quest-logo-dark.png"
            alt="st. QUEST"
            className="h-7 w-auto object-contain select-none"
          />
        </div>

        <button
          onClick={() => onEnterWorld()}
          className="w-full mb-4 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#7842B5] hover:bg-[#8c56c8] text-white text-sm font-bold tracking-wide cursor-pointer"
        >
          <Compass className="w-4 h-4" />
          Explore 3D World
        </button>

        <nav className="flex-1 space-y-1 overflow-y-auto game-scroll">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#261646] text-white border border-[#A78ADB]/40'
                    : 'text-[#C2B6DC] hover:bg-[#19112E] hover:text-white border border-transparent'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 text-[#A78ADB]" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="w-full py-2 rounded-md bg-[#18102A] hover:bg-[#241840] border border-white/10 text-xs font-semibold text-[#C7BBE3] hover:text-white cursor-pointer"
          >
            Close Hub
          </button>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/65" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 w-64 bg-[#0D0919] border-r border-[#A78ADB]/25 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <img src="/assets/st-quest-logo-dark.png" alt="st. QUEST" className="h-6 w-auto" />
              <button onClick={() => setMobileNavOpen(false)} className="text-[#B8AAD6] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <button
              onClick={() => {
                setMobileNavOpen(false);
                onEnterWorld();
              }}
              className="w-full mb-3 flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#7842B5] text-white text-sm font-bold cursor-pointer"
            >
              <Compass className="w-4 h-4" />
              Explore 3D World
            </button>
            <nav className="space-y-1 flex-1 overflow-y-auto">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                      tab === item.id ? 'bg-[#261646] text-white' : 'text-[#C2B6DC]'
                    }`}
                  >
                    <Icon className="w-4 h-4 text-[#A78ADB]" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 shrink-0 flex items-center justify-between gap-3 px-4 sm:px-6 bg-[#0B0816] border-b border-[#A78ADB]/18">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md bg-[#18102A] text-[#E5DFF5] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <img
              src="/assets/st-quest-logo-dark.png"
              alt="st. QUEST"
              className="lg:hidden h-6 w-auto object-contain"
            />
            <span className="hidden lg:inline text-xs font-semibold uppercase tracking-[0.2em] text-[#A78ADB]">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {profile && (
              <>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1A1230] border border-white/10 text-xs text-[#FB923C] tnum font-semibold">
                  <Flame className="w-3.5 h-3.5" /> {profile.currentStreak}d
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1A1230] border border-white/10 text-xs text-[#A78ADB] tnum font-semibold">
                  <Sparkles className="w-3.5 h-3.5" /> {profile.xp} XP
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#241A0D] border border-[#F3D299]/35 text-xs text-[#F3D299] tnum font-semibold">
                  <Coins className="w-3.5 h-3.5" /> {profile.coins}
                </span>
              </>
            )}

            {user ? (
              <button
                onClick={() => setTab('profile')}
                className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-[#1B1028] hover:bg-[#2a1940] border border-[#A78ADB]/30 text-xs font-semibold text-white cursor-pointer"
              >
                <span className="max-w-[100px] truncate">{profile?.displayName ?? user.displayName ?? 'Profile'}</span>
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-xs font-bold text-white cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
            )}

            <button
              onClick={onClose}
              aria-label="Close platform hub"
              className="p-2 rounded-md text-[#B8AAD6] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Auth Error Notice */}
        {authError && (
          <div className="mx-4 sm:mx-6 mt-4 flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-[#310D19] border border-[#E05263]/50 text-xs text-[#FFD9DE]">
            <span>{authError}</span>
            <button onClick={clearAuthError} className="underline cursor-pointer shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto game-scroll p-4 sm:p-6 lg:p-8">
          <div className="max-w-6xl mx-auto pb-8">
            {tab === 'home' && (
              <DashboardView
                save={save}
                onNavigate={setTab}
                onEnterWorld={() => onEnterWorld()}
                onOpenDailyQuiz={() => launchDailyQuiz()}
                onRequestSignIn={handleSignIn}
              />
            )}
            {tab === 'daily' && (
              <DailyQuestsView onStartDaily={(lang, diff) => launchDailyQuiz(lang, diff)} />
            )}
            {tab === 'paths' && (
              <LearningPathsView
                onStartChapterQuiz={launchChapterQuiz}
                onEnterRegion={(rid) => onEnterWorld(rid)}
              />
            )}
            {(tab === 'friends' || tab === 'challenges' || tab === 'leaderboard') && (
              <SocialView
                mode={tab}
                onModeChange={(m) => setTab(m)}
                onPlayChallenge={launchDuelQuiz}
              />
            )}
            {tab === 'achievements' && <AchievementsView />}
            {tab === 'rewards' && <RewardsView />}
            {tab === 'profile' && <ProfileView onRequestSignIn={handleSignIn} />}
          </div>
        </main>
      </div>

      {/* Reusable Interactive Quiz Engine Modal */}
      {quizSession && (
        <QuizEngine
          title={quizSession.title}
          subtitle={quizSession.subtitle}
          questions={quizSession.questions}
          timeLimitSec={quizSession.timeLimitSec}
          baseXpReward={quizSession.baseXp}
          baseCoinsReward={quizSession.baseCoins}
          allowRetry={quizSession.kind !== 'duel'}
          modeLabel={quizSession.modeLabel}
          onFinish={handleFinishQuiz}
          onClose={() => setQuizSession(null)}
        />
      )}
    </div>
  );
};
