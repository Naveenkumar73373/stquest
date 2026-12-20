import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Coins,
  HelpCircle,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { PlatformQuestion, QuizQuestionType } from '../../data/platformQuestions';

export interface QuizCompletionResult {
  correctCount: number;
  totalQuestions: number;
  scorePct: number;
  xpEarned: number;
  coinsEarned: number;
  durationSec: number;
  timedOut: boolean;
}

interface QuizEngineProps {
  title: string;
  subtitle?: string;
  questions: PlatformQuestion[];
  timeLimitSec?: number;
  baseXpReward: number;
  baseCoinsReward: number;
  allowRetry?: boolean;
  modeLabel?: string;
  onFinish: (result: QuizCompletionResult) => Promise<void> | void;
  onClose: () => void;
}

const TYPE_LABELS: Record<QuizQuestionType, { label: string; color: string }> = {
  mcq: { label: 'Multiple Choice', color: '#A78ADB' },
  true_false: { label: 'True / False', color: '#4FF2A1' },
  predict_output: { label: 'Predict Output', color: '#38BDF8' },
  find_error: { label: 'Find the Bug', color: '#FB7185' },
  fill_blank: { label: 'Fill in the Blank', color: '#F5E06B' },
  logic: { label: 'Code Logic', color: '#F3B469' },
};

export const QuizEngine: React.FC<QuizEngineProps> = ({
  title,
  subtitle,
  questions,
  timeLimitSec = 0,
  baseXpReward,
  baseCoinsReward,
  allowRetry = true,
  modeLabel = 'Interactive Quiz',
  onFinish,
  onClose,
}) => {
  const [index, setIndex] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(timeLimitSec);
  const [finished, setFinished] = useState<QuizCompletionResult | null>(null);
  const [saving, setSaving] = useState(false);
  const startedAtRef = useRef(Date.now());
  const finishedOnceRef = useRef(false);

  const current = questions[index];
  const progressPct = useMemo(
    () => Math.round(((index + (submitted ? 1 : 0)) / Math.max(1, questions.length)) * 100),
    [index, submitted, questions.length],
  );

  const finalizeQuiz = async (finalCorrect: number, timedOut: boolean) => {
    if (finishedOnceRef.current) return;
    finishedOnceRef.current = true;
    const total = Math.max(1, questions.length);
    const scorePct = Math.round((finalCorrect / total) * 100);
    const ratio = Math.max(0.25, finalCorrect / total);
    const bonus = scorePct === 100 ? 1.2 : 1.0;
    const xpEarned = Math.round(baseXpReward * ratio * bonus);
    const coinsEarned = Math.round(baseCoinsReward * ratio * bonus);
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));

    const result: QuizCompletionResult = {
      correctCount: finalCorrect,
      totalQuestions: total,
      scorePct,
      xpEarned,
      coinsEarned,
      durationSec,
      timedOut,
    };

    setFinished(result);
    setSaving(true);
    try {
      await onFinish(result);
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    if (timeLimitSec <= 0 || finished) return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          void finalizeQuiz(correctCount, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timeLimitSec, finished, correctCount]);

  const handleSelectOption = (optIdx: number) => {
    if (submitted || finished) return;
    setSelectedIdx(optIdx);
  };

  const handleSubmitAnswer = () => {
    if (selectedIdx === null || submitted || !current) return;
    setSubmitted(true);
    if (selectedIdx === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 >= questions.length) {
      void finalizeQuiz(correctCount, false);
      return;
    }
    setIndex((i) => i + 1);
    setSelectedIdx(null);
    setSubmitted(false);
    setShowHint(false);
  };

  const handleRetry = () => {
    finishedOnceRef.current = false;
    startedAtRef.current = Date.now();
    setIndex(0);
    setSelectedIdx(null);
    setSubmitted(false);
    setShowHint(false);
    setCorrectCount(0);
    setTimeLeft(timeLimitSec);
    setFinished(null);
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  if (!current && !finished) {
    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#080F20]/90 p-4">
        <div className="w-full max-w-md rounded-xl border border-[#A78ADB]/35 bg-[#120C22] p-6 text-center">
          <p className="text-sm text-[#CFC4E8] mb-4">No questions found for this quiz.</p>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-md bg-[#7842B5] text-white text-sm font-semibold cursor-pointer"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-[#080F20]/92 p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-xl border border-[#A78ADB]/40 bg-[#120C22] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#19102E] border-b border-white/10">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-widest text-[#A78ADB] font-semibold">
              {modeLabel}
            </div>
            <h2
              className="text-lg font-bold text-white truncate"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {title}
            </h2>
            {subtitle && <p className="text-xs text-[#C2B6DC] truncate">{subtitle}</p>}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {timeLimitSec > 0 && !finished && (
              <div
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono tnum ${
                  timeLeft <= 30
                    ? 'bg-[#310D19] border-[#E05263]/60 text-[#FF99A6]'
                    : 'bg-[#0C0818] border-[#A78ADB]/30 text-[#E5DFF5]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {formatTime(timeLeft)}
              </div>
            )}
            <button
              onClick={onClose}
              aria-label="Close quiz"
              className="p-1.5 rounded-md text-[#B8AAD6] hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!finished ? (
          <div className="p-5 sm:p-6">
            {/* Progress */}
            <div className="flex items-center justify-between text-xs text-[#C7BBE3] mb-2 tnum">
              <span>
                Question {index + 1} of {questions.length}
              </span>
              <span>{progressPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#1F1436] overflow-hidden mb-5">
              <div
                className="h-full bg-[#7842B5] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Badges row */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <span
                  className="text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: TYPE_LABELS[current.type].color }}
                >
                  {TYPE_LABELS[current.type].label}
                </span>
                <span className="text-[#6E618F]">·</span>
                <span className="text-xs text-[#C7BBE3]">{current.topic}</span>
              </div>
              <button
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-[#A78ADB] hover:text-white cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                {showHint ? 'Hide Hint' : 'Hint'}
              </button>
            </div>

            {/* Prompt */}
            <h3 className="text-base sm:text-lg font-semibold text-white leading-snug mb-3">
              {current.prompt}
            </h3>

            {current.code && (
              <pre className="mb-4 p-3.5 rounded-lg bg-[#080D1C] border border-[#A78ADB]/22 text-xs sm:text-[13px] font-mono text-[#E7DFFF] overflow-x-auto leading-relaxed">
                <code>{current.code}</code>
              </pre>
            )}

            {showHint && (
              <div className="mb-4 px-3.5 py-2.5 rounded-md bg-[#1D1536] border border-[#F3D299]/30 text-xs text-[#F3D299]">
                Hint: {current.hint}
              </div>
            )}

            {/* Options */}
            <div className="space-y-2.5 mb-5">
              {current.options.map((opt, i) => {
                const isSelected = selectedIdx === i;
                const isCorrect = i === current.correctIndex;
                let borderClass = 'border-[#A78ADB]/25 bg-[#18102C] hover:border-[#A78ADB]/65';
                let textClass = 'text-[#EAE4F8]';
                if (submitted) {
                  if (isCorrect) {
                    borderClass = 'border-[#4FF2A1]/80 bg-[#0F261D]';
                    textClass = 'text-[#D6FCE9]';
                  } else if (isSelected && !isCorrect) {
                    borderClass = 'border-[#E05263]/80 bg-[#310D19]';
                    textClass = 'text-[#FFD6DC]';
                  } else {
                    borderClass = 'border-white/10 bg-[#140E24] opacity-65';
                  }
                } else if (isSelected) {
                  borderClass = 'border-[#C2A6FF] bg-[#361D60]';
                  textClass = 'text-white';
                }

                return (
                  <button
                    key={i}
                    onClick={() => handleSelectOption(i)}
                    disabled={submitted}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left text-sm transition-colors cursor-pointer disabled:cursor-default ${borderClass} ${textClass}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 h-6 rounded bg-black/25 border border-white/15 flex items-center justify-center text-xs font-mono shrink-0">
                        {String.fromCharCode(65 + i)}
                      </span>
                      <span className="break-words">{opt}</span>
                    </div>
                    {submitted && isCorrect && <CheckCircle2 className="w-4 h-4 text-[#4FF2A1] shrink-0" />}
                    {submitted && isSelected && !isCorrect && <XCircle className="w-4 h-4 text-[#FF7B89] shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Instant Explanation */}
            {submitted && (
              <div
                className={`mb-5 p-3.5 rounded-lg border text-xs sm:text-sm ${
                  selectedIdx === current.correctIndex
                    ? 'bg-[#0F261D] border-[#4FF2A1]/45 text-[#DCFCE9]'
                    : 'bg-[#2B1220] border-[#E05263]/45 text-[#FFE0E6]'
                }`}
              >
                <div className="font-bold mb-1">
                  {selectedIdx === current.correctIndex ? 'Correct!' : 'Not quite — review why:'}
                </div>
                <p className="opacity-95">{current.explanation}</p>
              </div>
            )}

            {/* Footer Action */}
            <div className="flex items-center justify-end gap-3">
              {!submitted ? (
                <button
                  onClick={handleSubmitAnswer}
                  disabled={selectedIdx === null}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] disabled:opacity-40 text-white text-sm font-semibold cursor-pointer disabled:cursor-not-allowed"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#4FF2A1] hover:bg-[#6df7b3] text-[#081511] text-sm font-bold cursor-pointer"
                >
                  {index + 1 >= questions.length ? 'Finish & Claim Rewards' : 'Next Question'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Summary Result Screen */
          <div className="p-6 sm:p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-[#1E1338] border border-[#F3D299]/60 flex items-center justify-center">
              <Trophy className="w-8 h-8 text-[#F3D299]" />
            </div>
            <div className="text-xs uppercase tracking-[0.2em] text-[#4FF2A1] font-semibold mb-1">
              {finished.timedOut ? 'Time Up — Recorded!' : 'Challenge Complete'}
            </div>
            <h3
              className="text-2xl sm:text-3xl font-bold text-white mb-2"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {finished.scorePct}% Accuracy
            </h3>
            <p className="text-sm text-[#CFC4E8] mb-6">
              You answered <strong className="text-white">{finished.correctCount}</strong> out of{' '}
              <strong className="text-white">{finished.totalQuestions}</strong> correctly in {finished.durationSec}s.
            </p>

            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto mb-6">
              <div className="p-3.5 rounded-lg bg-[#1A1230] border border-[#A78ADB]/30">
                <div className="flex items-center justify-center gap-1.5 text-[#A78ADB] text-xs mb-1">
                  <Sparkles className="w-3.5 h-3.5" /> XP Earned
                </div>
                <div className="text-xl font-bold text-white tnum">+{finished.xpEarned}</div>
              </div>
              <div className="p-3.5 rounded-lg bg-[#1A1230] border border-[#F3D299]/30">
                <div className="flex items-center justify-center gap-1.5 text-[#F3D299] text-xs mb-1">
                  <Coins className="w-3.5 h-3.5" /> Coins Earned
                </div>
                <div className="text-xl font-bold text-white tnum">+{finished.coinsEarned}</div>
              </div>
            </div>

            {saving && <p className="text-xs text-[#A78ADB] mb-4">Syncing rewards to your account...</p>}

            <div className="flex flex-wrap items-center justify-center gap-3">
              {allowRetry && (
                <button
                  onClick={handleRetry}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#A78ADB]/40 bg-[#1B1028] hover:bg-[#2a1940] text-sm font-semibold text-white cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Retry Quiz
                </button>
              )}
              <button
                onClick={onClose}
                className="px-6 py-2.5 rounded-md bg-[#7842B5] hover:bg-[#8c56c8] text-sm font-semibold text-white cursor-pointer"
              >
                Back to Hub
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
