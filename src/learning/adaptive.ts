import { DifficultyLevel, LanguageProgress } from '../game/core/types';

export function recordAttemptResult(
  progress: LanguageProgress,
  succeeded: boolean,
): LanguageProgress {
  const next: LanguageProgress = {
    ...progress,
    totalAttempts: progress.totalAttempts + 1,
    totalMistakes: progress.totalMistakes + (succeeded ? 0 : 1),
    consecutiveMistakes: succeeded ? 0 : progress.consecutiveMistakes + 1,
    consecutiveSuccesses: succeeded ? progress.consecutiveSuccesses + 1 : 0,
  };

  if (next.consecutiveSuccesses >= 2) {
    next.currentDifficulty = escalateDifficulty(next.currentDifficulty);
    next.consecutiveSuccesses = 0;
  } else if (next.consecutiveMistakes >= 2) {
    next.currentDifficulty = relaxDifficulty(next.currentDifficulty);
  }
  return next;
}

function escalateDifficulty(d: DifficultyLevel): DifficultyLevel {
  if (d === 'beginner') return 'intermediate';
  if (d === 'intermediate') return 'advanced';
  return 'advanced';
}

function relaxDifficulty(d: DifficultyLevel): DifficultyLevel {
  if (d === 'advanced') return 'intermediate';
  if (d === 'intermediate') return 'beginner';
  return 'beginner';
}

export function shouldShowAlternateAnalogy(progress: LanguageProgress): boolean {
  return progress.consecutiveMistakes >= 2;
}
