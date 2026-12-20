import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gift,
  Info,
  Palette,
  ShieldCheck,
  Sparkles,
  Tag,
  Trophy,
} from 'lucide-react';
import {
  DAILY_LOGIN_BONUS,
  getLocalDateKey,
  VIRTUAL_REWARD_CATALOG,
  VirtualRewardItem,
} from '../../data/platformMeta';
import { formatFriendlyFirestoreError } from '../../firebase/client';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import {
  claimDailyLoginReward,
  enterGiveaway,
  GiveawayDoc,
  loadGiveaways,
  purchaseRewardItem,
  seedStarterGiveaways,
  updateUserPreferences,
} from '../../firebase/platformService';

export const RewardsView: React.FC = () => {
  const { user, isAdmin, profile, applyRewardOutcome, setProfileDirect } = useFirebaseAuth();
  const [giveaways, setGiveaways] = useState<GiveawayDoc[]>([]);
  const [enteredIds, setEnteredIds] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const todayKey = getLocalDateKey();
  const loginClaimed = profile?.lastDailyLoginDate === todayKey;
  const ownedSet = new Set(profile?.ownedRewardIds ?? []);

  const refreshEvents = useCallback(async () => {
    if (!user) return;
    try {
      const data = await loadGiveaways(user.uid);
      setGiveaways(data.giveaways);
      setEnteredIds(data.enteredIds);
    } catch (err) {
      setStatusMsg({ text: formatFriendlyFirestoreError(err), tone: 'err' });
    }
  }, [user]);

  useEffect(() => {
    void refreshEvents();
  }, [refreshEvents]);

  const handleDailyLogin = async () => {
    if (!user || loginClaimed) return;
    setBusyId('login');
    setStatusMsg(null);
    try {
      const outcome = await claimDailyLoginReward(user.uid);
      await applyRewardOutcome(outcome);
      setStatusMsg({
        text: outcome.applied
          ? `Claimed +${DAILY_LOGIN_BONUS.xp} XP and +${DAILY_LOGIN_BONUS.coins} virtual coins!`
          : 'Daily login bonus was already claimed today.',
        tone: 'ok',
      });
    } catch (err) {
      setStatusMsg({ text: formatFriendlyFirestoreError(err), tone: 'err' });
    } finally {
      setBusyId(null);
    }
  };

  const handleBuyOrEquip = async (item: VirtualRewardItem) => {
    if (!user || !profile) return;
    setBusyId(item.id);
    setStatusMsg(null);
    try {
      if (ownedSet.has(item.id)) {
        const patch =
          item.category === 'theme'
            ? { equippedTheme: item.value }
            : item.category === 'title'
            ? { equippedTitle: item.value }
            : {};
        if (Object.keys(patch).length > 0) {
          const updated = await updateUserPreferences(user.uid, patch);
          setProfileDirect(updated);
          setStatusMsg({ text: `Equipped ${item.name}!`, tone: 'ok' });
        }
      } else {
        const updated = await purchaseRewardItem(user.uid, item.id);
        setProfileDirect(updated);
        setStatusMsg({ text: `Unlocked ${item.name}!`, tone: 'ok' });
      }
    } catch (err) {
      setStatusMsg({ text: formatFriendlyFirestoreError(err), tone: 'err' });
    } finally {
      setBusyId(null);
    }
  };

  const handleEnterGiveaway = async (g: GiveawayDoc) => {
    if (!user || !profile) return;
    setBusyId(g.id);
    setStatusMsg(null);
    try {
      await enterGiveaway(g.id, profile);
      setEnteredIds((prev) => Array.from(new Set([...prev, g.id])));
      setStatusMsg({ text: `Successfully entered "${g.title}".`, tone: 'ok' });
    } catch (err) {
      setStatusMsg({ text: formatFriendlyFirestoreError(err), tone: 'err' });
    } finally {
      setBusyId(null);
    }
  };

  const handleSeedEvents = async () => {
    setBusyId('seed');
    setStatusMsg(null);
    try {
      await seedStarterGiveaways();
      await refreshEvents();
      setStatusMsg({ text: 'Starter virtual community events initialized!', tone: 'ok' });
    } catch (err) {
      setStatusMsg({ text: formatFriendlyFirestoreError(err), tone: 'err' });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#4FF2A1] font-semibold mb-1">
            Virtual Economy &amp; Events
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Rewards Store &amp; Virtual Giveaways
          </h1>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#241A0D] border border-[#F3D299]/50 text-[#F3D299] text-sm font-bold tnum self-start">
          <Coins className="w-4 h-4" />
          {(profile?.coins ?? 0).toLocaleString()} Virtual Coins
        </div>
      </div>

      {/* Clear Virtual Reward Disclosure */}
      <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#161229] border border-[#A78ADB]/30 text-xs text-[#CFC4E8]">
        <Info className="w-4 h-4 text-[#A78ADB] shrink-0 mt-0.5" />
        <p>
          All coins, store items, titles, themes, and community event giveaways on ST. QUEST are{' '}
          <strong className="text-white">virtual in-platform rewards</strong> earned through learning — they carry no real-world cash value.
        </p>
      </div>

      {statusMsg && (
        <div
          className={`px-4 py-2.5 rounded-lg border text-xs font-medium ${
            statusMsg.tone === 'ok'
              ? 'bg-[#0F261D] border-[#4FF2A1]/50 text-[#D8FCE9]'
              : 'bg-[#310D19] border-[#E05263]/50 text-[#FFD9DE]'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      {/* Daily Login Bonus */}
      <div className="rounded-2xl border border-[#F3D299]/40 bg-[#120C22] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs uppercase tracking-wider text-[#F3D299] font-semibold mb-1">
            Daily Login Bonus · {todayKey}
          </div>
          <h2 className="text-lg font-bold text-white">Check in every day for bonus rewards</h2>
          <p className="text-xs text-[#C7BBE3] mt-0.5">
            +{DAILY_LOGIN_BONUS.xp} XP and +{DAILY_LOGIN_BONUS.coins} Virtual Coins — once per local calendar day.
          </p>
        </div>
        <button
          onClick={() => void handleDailyLogin()}
          disabled={!user || loginClaimed || busyId === 'login'}
          className={`px-5 py-2.5 rounded-md text-sm font-bold shrink-0 cursor-pointer disabled:cursor-default ${
            loginClaimed
              ? 'bg-[#0F261D] border border-[#4FF2A1]/40 text-[#4FF2A1]'
              : 'bg-[#F3D299] hover:bg-[#f7dfb3] text-[#1D1408] disabled:opacity-50'
          }`}
        >
          {loginClaimed ? 'Claimed Today ✓' : !user ? 'Sign In to Claim' : busyId === 'login' ? 'Claiming...' : 'Claim Daily Bonus'}
        </button>
      </div>

      {/* Virtual Reward Store */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#A78ADB]" />
          Virtual Cosmetic Store
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {VIRTUAL_REWARD_CATALOG.map((item) => {
            const owned = ownedSet.has(item.id);
            const equipped =
              (item.category === 'theme' && profile?.equippedTheme === item.value) ||
              (item.category === 'title' && profile?.equippedTitle === item.value);
            const canAfford = (profile?.coins ?? 0) >= item.costCoins;

            return (
              <div
                key={item.id}
                className="rounded-xl bg-[#1A1230] border border-white/10 p-4 flex flex-col"
                style={{ borderColor: equipped ? `${item.accent}99` : undefined }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span
                    className="inline-flex items-center gap-1 text-[10px] uppercase tracking-wider font-semibold"
                    style={{ color: item.accent }}
                  >
                    {item.category === 'theme' ? <Palette className="w-3 h-3" /> : <Tag className="w-3 h-3" />}
                    {item.category}
                  </span>
                  {owned && <CheckCircle2 className="w-4 h-4 text-[#4FF2A1]" />}
                </div>
                <div className="text-sm font-bold text-white mb-1">{item.name}</div>
                <p className="text-[11px] text-[#B8AAD6] flex-1 mb-4">{item.description}</p>

                <button
                  onClick={() => void handleBuyOrEquip(item)}
                  disabled={!user || busyId === item.id || (!owned && !canAfford) || equipped}
                  className={`w-full py-2 rounded-md text-xs font-bold cursor-pointer disabled:cursor-not-allowed ${
                    equipped
                      ? 'bg-[#0F261D] border border-[#4FF2A1]/40 text-[#4FF2A1]'
                      : owned
                      ? 'bg-[#2B1B4E] hover:bg-[#3a2569] text-white'
                      : canAfford
                      ? 'bg-[#7842B5] hover:bg-[#8c56c8] text-white'
                      : 'bg-[#120D22] border border-white/10 text-[#7F72A1]'
                  }`}
                >
                  {equipped
                    ? 'Equipped'
                    : owned
                    ? item.category === 'theme' || item.category === 'title'
                      ? 'Equip Item'
                      : 'Unlocked'
                    : `${item.costCoins} Coins`}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Virtual Community Giveaways */}
      <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Gift className="w-4 h-4 text-[#4FF2A1]" />
            Virtual Community Giveaways
          </h2>
          {isAdmin && (
            <button
              onClick={() => void handleSeedEvents()}
              disabled={busyId === 'seed'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2A1B4A] hover:bg-[#392663] border border-[#C2A6FF]/50 text-xs font-semibold text-white cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#4FF2A1]" />
              {busyId === 'seed' ? 'Seeding...' : 'Initialize Starter Virtual Events'}
            </button>
          )}
        </div>

        {!user ? (
          <p className="text-xs text-[#9E90BE]">
            Sign in with Google to view active virtual community giveaways and enter eligible draws.
          </p>
        ) : giveaways.length === 0 ? (
          <p className="text-xs text-[#9E90BE]">
            No active virtual community events are scheduled right now. Check back soon!
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {giveaways.map((g) => {
              const entered = enteredIds.includes(g.id);
              const levelOk = (profile?.level ?? 1) >= g.minLevel;
              const streakOk = (profile?.currentStreak ?? 0) >= g.minStreak;
              const eligible = g.status === 'active' && levelOk && streakOk;

              return (
                <div
                  key={g.id}
                  className="rounded-xl bg-[#1A1230] border border-white/10 p-4 flex flex-col"
                >
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider mb-1.5">
                    <span
                      className={
                        g.status === 'active'
                          ? 'text-[#4FF2A1] font-bold'
                          : g.status === 'drawn'
                          ? 'text-[#F3D299] font-bold'
                          : 'text-[#9E90BE]'
                      }
                    >
                      {g.status}
                    </span>
                    <span className="text-[#9E90BE] font-mono">Ends {g.endsAt}</span>
                  </div>
                  <h3 className="text-sm font-bold text-white mb-1">{g.title}</h3>
                  <p className="text-xs text-[#B8AAD6] mb-3 flex-1">{g.description}</p>

                  <div className="p-2.5 rounded-md bg-[#110C20] border border-[#F3D299]/25 text-xs text-[#F3D299] mb-3">
                    {g.rewardLabel}
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#C7BBE3] mb-3 tnum">
                    <span className={levelOk ? 'text-[#4FF2A1]' : 'text-[#FB7185]'}>
                      Min Lv {g.minLevel}
                    </span>
                    <span className={streakOk ? 'text-[#4FF2A1]' : 'text-[#FB7185]'}>
                      Min {g.minStreak}d Streak
                    </span>
                  </div>

                  {g.status === 'drawn' ? (
                    <div className="flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#241A0D] border border-[#F3D299]/40 text-xs text-[#F3D299]">
                      <Trophy className="w-3.5 h-3.5" /> Winner: {g.winnerName || 'Pending'}
                    </div>
                  ) : entered ? (
                    <div className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#0F261D] border border-[#4FF2A1]/45 text-xs font-semibold text-[#4FF2A1]">
                      <CheckCircle2 className="w-4 h-4" /> Entered (Duplicate-Locked)
                    </div>
                  ) : (
                    <button
                      onClick={() => void handleEnterGiveaway(g)}
                      disabled={!eligible || busyId === g.id}
                      className="w-full py-2 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] disabled:bg-[#130E22] disabled:text-[#7F72A1] text-xs font-bold text-white cursor-pointer disabled:cursor-not-allowed"
                    >
                      {busyId === g.id
                        ? 'Entering...'
                        : eligible
                        ? 'Enter Virtual Draw'
                        : 'Requirements Not Met'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
