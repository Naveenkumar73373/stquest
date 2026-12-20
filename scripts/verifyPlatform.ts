import assert from 'node:assert/strict';
import {
  ACHIEVEMENT_BADGES,
  calculatePlatformLevel,
  computeNextStreak,
  getLevelProgress,
  SUBJECT_LIST,
} from '../src/data/platformMeta.ts';
import {
  generateDailyChallenge,
  getQuestionsByIds,
  pickChallengeQuestionIds,
  PLATFORM_QUESTIONS,
} from '../src/data/platformQuestions.ts';
import { isChapterUnlocked, LEARNING_PATHS } from '../src/data/platformCurriculum.ts';

// 1. Timezone-safe local calendar streak logic
const s1 = computeNextStreak('', 0, 0, '2026-12-20');
assert.equal(s1.currentStreak, 1);
assert.equal(s1.longestStreak, 1);
assert.equal(s1.lastActiveDate, '2026-12-20');

const s2 = computeNextStreak('2026-12-20', 3, 5, '2026-12-20');
assert.equal(s2.currentStreak, 3);
assert.equal(s2.incremented, false);

const s3 = computeNextStreak('2026-12-19', 3, 3, '2026-12-20');
assert.equal(s3.currentStreak, 4);
assert.equal(s3.longestStreak, 4);
assert.equal(s3.incremented, true);

const s4 = computeNextStreak('2026-12-17', 6, 8, '2026-12-20');
assert.equal(s4.currentStreak, 1);
assert.equal(s4.longestStreak, 8);

// 2. XP & Level math
assert.equal(calculatePlatformLevel(0), 1);
assert.equal(calculatePlatformLevel(100), 2);
assert.equal(calculatePlatformLevel(1600), 5);
const prog = getLevelProgress(250);
assert.equal(prog.level, 2);
assert.ok(prog.progressPct >= 0 && prog.progressPct <= 100);

// 3. All 8 subjects & 6 question types covered + valid correctIndex
const expectedTypes = new Set(['mcq', 'true_false', 'predict_output', 'find_error', 'fill_blank', 'logic']);
const seenTypes = new Set<string>();
for (const q of PLATFORM_QUESTIONS) {
  seenTypes.add(q.type);
  assert.ok(q.options.length >= 2, `Question ${q.id} needs >=2 options`);
  assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length, `Question ${q.id} invalid correctIndex`);
  assert.ok(q.explanation.length > 10, `Question ${q.id} missing explanation`);
}
for (const t of expectedTypes) {
  assert.ok(seenTypes.has(t), `Missing question type: ${t}`);
}
for (const subj of SUBJECT_LIST) {
  const qs = PLATFORM_QUESTIONS.filter((q) => q.subject === subj.id);
  assert.ok(qs.length >= 8, `Subject ${subj.id} has only ${qs.length} questions`);
}

// 4. Deterministic daily challenge generator
const dA = generateDailyChallenge('2026-12-20', 'python', 'intermediate');
const dB = generateDailyChallenge('2026-12-20', 'python', 'intermediate');
const dC = generateDailyChallenge('2026-12-21', 'python', 'intermediate');
assert.equal(dA.id, dB.id);
assert.deepEqual(
  dA.questions.map((q) => q.id),
  dB.questions.map((q) => q.id),
);
assert.notEqual(dA.id, dC.id);
assert.equal(dA.questions.length, 5);

// 5. All 8 learning paths & sequential chapter unlocks
assert.equal(LEARNING_PATHS.length, 8);
for (const path of LEARNING_PATHS) {
  assert.ok(path.chapters.length >= 4, `Path ${path.id} needs >=4 chapters`);
  assert.equal(isChapterUnlocked(path, 1, new Set()), true);
  assert.equal(isChapterUnlocked(path, 2, new Set()), false);
  assert.equal(isChapterUnlocked(path, 2, new Set([path.chapters[0].id])), true);
  for (const ch of path.chapters) {
    const resolved = getQuestionsByIds(ch.quizQuestionIds);
    assert.equal(resolved.length, ch.quizQuestionIds.length, `Chapter ${ch.id} has unresolved question IDs`);
  }
}

// 6. 1v1 duel question picker
const duelIds = pickChallengeQuestionIds('dsa', 'intermediate', 'seed123');
assert.equal(duelIds.length, 5);
assert.equal(getQuestionsByIds(duelIds).length, 5);

// 7. Achievement auto-unlock predicates
const starterStats = {
  completedQuests: 1,
  completedQuizzes: 5,
  totalCorrect: 25,
  totalAnswered: 28,
  longestStreak: 7,
  currentStreak: 7,
  xp: 1650,
  level: 5,
  completedMissionIds: ['py-1', 'java-1'],
  subjectChaptersCompleted: { python: 1, java: 1 },
  perfectQuizzes: 1,
  debuggingCleared: 3,
  challengesWon: 1,
};
for (const badge of ACHIEVEMENT_BADGES) {
  assert.equal(badge.isUnlocked(starterStats), true, `Expected badge ${badge.id} to unlock`);
}

console.log('ALL ST. QUEST PLATFORM CHECKS PASSED:', {
  questions: PLATFORM_QUESTIONS.length,
  paths: LEARNING_PATHS.length,
  chapters: LEARNING_PATHS.reduce((s, p) => s + p.chapters.length, 0),
  badges: ACHIEVEMENT_BADGES.length,
});
