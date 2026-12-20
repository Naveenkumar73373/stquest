import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Flame,
  Search,
  Swords,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { SkillLevel, SUBJECT_LIST, SubjectId } from '../../data/platformMeta';
import { pickChallengeQuestionIds } from '../../data/platformQuestions';
import { formatFriendlyFirestoreError } from '../../firebase/client';
import { useFirebaseAuth } from '../../firebase/AuthContext';
import {
  createSocialChallenge,
  FriendRequestDoc,
  FriendshipDoc,
  loadFriendsAndRequests,
  loadLeaderboard,
  loadSocialChallenges,
  PublicProfileDoc,
  removeFriend,
  respondFriendRequest,
  searchPublicProfiles,
  sendFriendRequest,
  SocialChallengeDoc,
} from '../../firebase/platformService';

interface SocialViewProps {
  mode: 'friends' | 'challenges' | 'leaderboard';
  onModeChange: (m: 'friends' | 'challenges' | 'leaderboard') => void;
  onPlayChallenge: (challenge: SocialChallengeDoc) => void;
}

export const SocialView: React.FC<SocialViewProps> = ({
  mode,
  onModeChange,
  onPlayChallenge,
}) => {
  const { user, profile } = useFirebaseAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<PublicProfileDoc[]>([]);
  const [friends, setFriends] = useState<FriendshipDoc[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestDoc[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestDoc[]>([]);
  const [challenges, setChallenges] = useState<SocialChallengeDoc[]>([]);
  const [boardMode, setBoardMode] = useState<'global' | 'weekly' | 'friends'>('global');
  const [leaderboard, setLeaderboard] = useState<PublicProfileDoc[]>([]);
  const [duelLang, setDuelLang] = useState<SubjectId>('python');
  const [duelDiff, setDuelDiff] = useState<SkillLevel>('beginner');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSocialState = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [fr, ch] = await Promise.all([
        loadFriendsAndRequests(user.uid),
        loadSocialChallenges(user.uid),
      ]);
      setFriends(fr.friends);
      setIncoming(fr.incoming);
      setOutgoing(fr.outgoing);
      setChallenges(ch);

      const friendUids = fr.friends.map((f) => (f.userA === user.uid ? f.userB : f.userA));
      const lb = await loadLeaderboard(boardMode, [user.uid, ...friendUids]);
      setLeaderboard(lb);
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    } finally {
      setLoading(false);
    }
  }, [user, boardMode]);

  useEffect(() => {
    void loadSocialState();
  }, [loadSocialState]);

  const handleSearch = async () => {
    if (!user) return;
    setStatusMsg(null);
    try {
      const res = await searchPublicProfiles(searchTerm, user.uid);
      setSearchResults(res);
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    }
  };

  const handleAddFriend = async (target: PublicProfileDoc) => {
    if (!user || !profile) return;
    try {
      await sendFriendRequest(
        { uid: user.uid, displayName: profile.displayName },
        { uid: target.uid, displayName: target.displayName },
      );
      setStatusMsg(`Friend request sent to ${target.displayName}.`);
      await loadSocialState();
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    }
  };

  const handleRespond = async (req: FriendRequestDoc, accept: boolean) => {
    try {
      await respondFriendRequest(req, accept);
      setStatusMsg(accept ? `You and ${req.fromName} are now friends!` : 'Request declined.');
      await loadSocialState();
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    }
  };

  const handleRemoveFriend = async (f: FriendshipDoc) => {
    try {
      await removeFriend(f.id);
      await loadSocialState();
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    }
  };

  const handleCreateChallenge = async (friendUid: string, friendName: string) => {
    if (!user || !profile) return;
    try {
      const questionIds = pickChallengeQuestionIds(duelLang, duelDiff, `${Date.now()}_${friendUid}`);
      await createSocialChallenge(
        { uid: user.uid, displayName: profile.displayName },
        { uid: friendUid, displayName: friendName },
        duelLang,
        duelDiff,
        questionIds,
      );
      setStatusMsg(`1v1 ${duelLang.toUpperCase()} challenge sent to ${friendName}!`);
      onModeChange('challenges');
      await loadSocialState();
    } catch (err) {
      setStatusMsg(formatFriendlyFirestoreError(err));
    }
  };

  const friendPairs = friends.map((f) => ({
    pair: f,
    otherUid: f.userA === user?.uid ? f.userB : f.userA,
    otherName: f.userA === user?.uid ? f.nameB : f.nameA,
  }));
  const friendUidSet = new Set(friendPairs.map((fp) => fp.otherUid));
  const pendingOutSet = new Set(outgoing.map((r) => r.toUid));

  if (!user) {
    return (
      <div className="rounded-2xl border border-[#A78ADB]/30 bg-[#120C22] p-8 text-center">
        <Users className="w-10 h-10 text-[#A78ADB] mx-auto mb-3" />
        <h2
          className="text-xl font-bold text-white mb-2"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Sign in to Join the Social Arena
        </h2>
        <p className="text-sm text-[#CFC4E8] max-w-md mx-auto">
          Connect with Google to search classmates, accept friend requests, play 1v1 programming quiz battles, and appear on the live leaderboards.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#38BDF8] font-semibold mb-1">
            Community &amp; Competition
          </p>
          <h1
            className="text-2xl sm:text-3xl font-bold text-white"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {mode === 'friends'
              ? 'Friends & Requests'
              : mode === 'challenges'
              ? '1v1 Social Quiz Battles'
              : 'Live Leaderboards'}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 bg-[#120C22] border border-[#A78ADB]/25 p-1 rounded-lg self-start">
          {(['friends', 'challenges', 'leaderboard'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => onModeChange(tab)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                mode === tab ? 'bg-[#7842B5] text-white' : 'text-[#C7BBE3] hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2.5 rounded-lg bg-[#1A1432] border border-[#A78ADB]/40 text-xs text-[#EAE4F8]">
          {statusMsg}
        </div>
      )}

      {/* FRIENDS TAB */}
      {mode === 'friends' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Search students */}
          <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5 space-y-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Search className="w-4 h-4 text-[#A78ADB]" />
              Find Students
            </h2>
            <div className="flex gap-2">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleSearch()}
                placeholder="Search by display name..."
                className="flex-1 px-3.5 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-sm text-white placeholder-[#7F72A1] outline-none focus:border-[#C2A6FF]"
              />
              <button
                onClick={() => void handleSearch()}
                className="px-4 py-2 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-xs font-bold text-white cursor-pointer"
              >
                Search
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto game-scroll pr-1">
              {searchResults.length === 0 ? (
                <p className="text-xs text-[#9E90BE]">
                  Click Search to discover public student profiles on ST. QUEST.
                </p>
              ) : (
                searchResults.map((p) => {
                  const alreadyFriend = friendUidSet.has(p.uid);
                  const pending = pendingOutSet.has(p.uid);
                  return (
                    <div
                      key={p.uid}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#1A1230] border border-white/10"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-white truncate">{p.displayName}</div>
                        <div className="text-[11px] text-[#B8AAD6] tnum">
                          Lv {p.level} · {p.xp} XP · {p.preferredLanguage.toUpperCase()}
                        </div>
                      </div>
                      {alreadyFriend ? (
                        <span className="text-xs text-[#4FF2A1] font-semibold">Friend</span>
                      ) : pending ? (
                        <span className="text-xs text-[#F3D299]">Pending</span>
                      ) : (
                        <button
                          onClick={() => void handleAddFriend(p)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#54218A] hover:bg-[#7842B5] text-xs font-semibold text-white cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" /> Add
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Incoming Requests + Friends List */}
          <div className="space-y-5">
            {incoming.length > 0 && (
              <div className="rounded-xl border border-[#F3D299]/40 bg-[#120C22] p-5">
                <h2 className="text-base font-bold text-white mb-3">
                  Incoming Requests ({incoming.length})
                </h2>
                <div className="space-y-2">
                  {incoming.map((req) => (
                    <div
                      key={req.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#1A1230] border border-white/10"
                    >
                      <span className="text-sm font-semibold text-white truncate">{req.fromName}</span>
                      <div className="flex gap-2 shrink-0">
                        <button
                          onClick={() => void handleRespond(req, true)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#143025] border border-[#4FF2A1]/60 text-[#4FF2A1] text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button
                          onClick={() => void handleRespond(req, false)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#310D19] border border-[#E05263]/50 text-[#FF8C9A] text-xs cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
              <h2 className="text-base font-bold text-white mb-3">
                Your Friends ({friendPairs.length})
              </h2>
              {friendPairs.length === 0 ? (
                <p className="text-xs text-[#9E90BE]">
                  No friends added yet. Search students to connect and start 1v1 duels.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {friendPairs.map(({ pair, otherUid, otherName }) => (
                    <div
                      key={pair.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#1A1230] border border-white/10"
                    >
                      <span className="text-sm font-bold text-white truncate">{otherName}</span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => void handleCreateChallenge(otherUid, otherName)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-xs font-bold text-white cursor-pointer"
                        >
                          <Swords className="w-3.5 h-3.5" /> Duel
                        </button>
                        <button
                          onClick={() => void handleRemoveFriend(pair)}
                          aria-label="Remove friend"
                          className="p-1.5 rounded-md text-[#9E90BE] hover:text-[#FF8C9A] hover:bg-[#310D19] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 1v1 CHALLENGES TAB */}
      {mode === 'challenges' && (
        <div className="space-y-5">
          {/* Quick Duel Launcher */}
          <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
            <h2 className="text-base font-bold text-white mb-3">Launch a 1v1 Quiz Duel</h2>
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <select
                value={duelLang}
                onChange={(e) => setDuelLang(e.target.value as SubjectId)}
                className="px-3 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-xs text-white"
              >
                {SUBJECT_LIST.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={duelDiff}
                onChange={(e) => setDuelDiff(e.target.value as SkillLevel)}
                className="px-3 py-2 rounded-md bg-[#0C0818] border border-[#A78ADB]/30 text-xs text-white capitalize"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            {friendPairs.length === 0 ? (
              <p className="text-xs text-[#9E90BE]">
                Add a friend first in the <button onClick={() => onModeChange('friends')} className="text-[#A78ADB] underline cursor-pointer">Friends</button> tab to start a 1v1 battle.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {friendPairs.map(({ otherUid, otherName }) => (
                  <button
                    key={otherUid}
                    onClick={() => void handleCreateChallenge(otherUid, otherName)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#54218A] hover:bg-[#7842B5] text-xs font-bold text-white cursor-pointer"
                  >
                    <Swords className="w-3.5 h-3.5" /> Challenge {otherName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Duel List & History */}
          <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
            <h2 className="text-base font-bold text-white mb-4">Your Battles &amp; History</h2>
            {challenges.length === 0 ? (
              <p className="text-xs text-[#9E90BE]">No 1v1 duels yet. Pick a friend above to start one!</p>
            ) : (
              <div className="space-y-3">
                {challenges.map((c) => {
                  const amChallenger = c.challengerUid === user.uid;
                  const myDone = amChallenger ? c.challengerDone : c.opponentDone;
                  const winnerLabel =
                    c.status === 'completed'
                      ? c.winnerUid === 'draw'
                        ? 'Draw'
                        : c.winnerUid === c.challengerUid
                        ? `${c.challengerName} Wins!`
                        : `${c.opponentName} Wins!`
                      : myDone
                      ? 'Waiting for opponent'
                      : 'Your turn!';

                  return (
                    <div
                      key={c.id}
                      className="rounded-xl bg-[#1A1230] border border-white/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wider mb-1">
                          <span className="text-[#38BDF8] font-semibold">{c.language}</span>
                          <span className="text-[#7F72A1]">·</span>
                          <span className="text-[#C7BBE3]">{c.difficulty}</span>
                          <span className="text-[#7F72A1]">·</span>
                          <span
                            className={
                              c.status === 'completed'
                                ? 'text-[#F3D299] font-bold'
                                : myDone
                                ? 'text-[#A78ADB]'
                                : 'text-[#4FF2A1] font-bold'
                            }
                          >
                            {winnerLabel}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white tnum">
                          {c.challengerName}{' '}
                          <span className="text-[#4FF2A1]">{c.challengerDone ? c.challengerScore : '—'}</span>
                          <span className="mx-2 text-[#7F72A1]">vs</span>
                          <span className="text-[#F3D299]">{c.opponentDone ? c.opponentScore : '—'}</span>{' '}
                          {c.opponentName}
                        </div>
                      </div>

                      {!myDone && c.status === 'pending' && (
                        <button
                          onClick={() => onPlayChallenge(c)}
                          className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-[#4FF2A1] hover:bg-[#6df7b3] text-[#081511] text-xs font-bold cursor-pointer shrink-0"
                        >
                          <Swords className="w-3.5 h-3.5" /> Play Round
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* LEADERBOARD TAB */}
      {mode === 'leaderboard' && (
        <div className="rounded-xl border border-[#A78ADB]/25 bg-[#120C22] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#F3D299]" />
              Rankings
            </h2>
            <div className="flex gap-1.5">
              {(['global', 'weekly', 'friends'] as const).map((bm) => (
                <button
                  key={bm}
                  onClick={() => setBoardMode(bm)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold capitalize border cursor-pointer ${
                    boardMode === bm
                      ? 'bg-[#54218A] border-[#C2A6FF] text-white'
                      : 'bg-[#1A1230] border-white/10 text-[#C7BBE3]'
                  }`}
                >
                  {bm}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <p className="text-xs text-[#9E90BE]">Loading live rankings...</p>
          ) : leaderboard.length === 0 ? (
            <p className="text-xs text-[#9E90BE]">No profiles found for this leaderboard yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#9E90BE]">
                    <th className="py-2 pr-3">#</th>
                    <th className="py-2 pr-4">Student</th>
                    <th className="py-2 pr-4">Focus</th>
                    <th className="py-2 pr-4 tnum">Level</th>
                    <th className="py-2 pr-4 tnum">Streak</th>
                    <th className="py-2 pr-4 tnum">Accuracy</th>
                    <th className="py-2 text-right tnum">{boardMode === 'weekly' ? 'Weekly XP' : 'Total XP'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {leaderboard.map((p, idx) => {
                    const isMe = p.uid === user.uid;
                    return (
                      <tr
                        key={p.uid}
                        className={isMe ? 'bg-[#251745]/70 text-white font-semibold' : 'text-[#E5DFF5]'}
                      >
                        <td className="py-3 pr-3 font-mono tnum">
                          <span className={idx < 3 ? 'text-[#F3D299] font-bold' : 'text-[#9E90BE]'}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="py-3 pr-4">
                          <div>{p.displayName}{isMe ? ' (You)' : ''}</div>
                          {p.equippedTitle && (
                            <div className="text-[10px] text-[#F3D299]">{p.equippedTitle}</div>
                          )}
                        </td>
                        <td className="py-3 pr-4 uppercase text-[#A78ADB]">{p.preferredLanguage}</td>
                        <td className="py-3 pr-4 tnum">Lv {p.level}</td>
                        <td className="py-3 pr-4 tnum">
                          <span className="inline-flex items-center gap-1 text-[#FB923C]">
                            <Flame className="w-3 h-3" /> {p.currentStreak}d
                          </span>
                        </td>
                        <td className="py-3 pr-4 tnum text-[#4FF2A1]">{p.accuracyPct}%</td>
                        <td className="py-3 text-right tnum font-mono text-white">
                          {(boardMode === 'weekly' ? p.weeklyXp : p.xp).toLocaleString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
