# ST. QUEST — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: `email` lives strictly inside `/users/{uid}`. Only the owner (`request.auth.uid == uid`) or a verified admin (`email_verified == true`) can read `/users/{uid}`. Leaderboards and friend search read `/publicProfiles/{uid}`, which contains zero email or contact info.
2. **Duplicate Reward Prevention**: `dailyClaims/{dateKey}`, `xpLedger/{txId}`, `achievements/{badgeId}`, `streaks/{dateKey}`, and `giveaways/{giveawayId}/entries/{uid}` use deterministic IDs and are strictly immutable (`allow update, delete: if false;`).
3. **Score & XP Bounds**: Users cannot modify another student's `xp`, `coins`, `level`, or `streak`. On self-updates to `/users/{uid}`, `xp` may increase by at most `+500` and `coins` by at most `+200` per write, and neither may go negative.
4. **Immutable Identity & Timestamps**: `uid`, `email`, and `createdAt` cannot change after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
5. **Social Integrity**: Friend requests can only be sent by `fromUid == request.auth.uid`, never to self, and cannot be reopened once `accepted` or `rejected`. 1v1 challenges allow each participant to submit ONLY their own score/done fields once; once `status == 'completed'`, the challenge is permanently locked.
6. **Verified Auth**: All writes require `request.auth != null && request.auth.token.email_verified == true`.
7. **Master Gate & Giveaway Eligibility**: Creating `/giveaways/{giveawayId}/entries/{uid}` requires `exists()` on the parent giveaway with `status == 'active'`, `uid == request.auth.uid`, and checking the student's `/users/{uid}` doc meets `minLevel` and `minStreak`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user XP spoof**: User A writes `/users/{userB}` `{ xp: 99999 }`.
2. **Shadow ghost field**: User A creates `/publicProfiles/{userA}` with extra `{ isAdmin: true }`.
3. **PII leak attempt**: User A executes `get /users/{userB}` or `list /users`.
4. **Duplicate daily reward**: User A overwrites existing `/users/{userA}/dailyClaims/2026-12-20`.
5. **Duplicate XP ledger overwrite**: User A updates `/users/{userA}/xpLedger/mission_py-1`.
6. **Poisoned giant doc ID**: User A writes `/users/{'a'.repeat(200)}`.
7. **Fake client timestamp**: User A creates `/users/{userA}/quizAttempts/q1` with `createdAt: '2020-01-01'`.
8. **Spoofed admin email**: Token has `email: 'naveenkumarthadem7@gmail.com'`, `email_verified: false`.
9. **Blanket opponent score tamper**: Challenger A modifies `opponentScore` inside `/socialChallenges/{id}`.
10. **Terminal challenge reopen**: User updates `/socialChallenges/{id}` when `existing().status == 'completed'`.
11. **Duplicate giveaway entry**: User A writes `/giveaways/ev-1/entries/{userA}` a second time.
12. **Self-friend request**: User A creates `/friendRequests/a_a` with `fromUid == toUid`.
