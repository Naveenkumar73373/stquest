import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Code2,
  HelpCircle,
  Lightbulb,
  Play,
  RefreshCw,
  RotateCcw,
  Terminal,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import { MissionDefinition, SaveState } from '../../game/core/types';
import { ExecutionResult, runMissionCode } from '../../learning/codeRunner';
import { shouldShowAlternateAnalogy } from '../../learning/adaptive';
import { getMissionStage, getMissionSteps } from '../../game/missions/missionState';
import { getStructuredLesson } from '../../data/lessons';
import {
  AssessmentItem,
  buildAssessmentAttempt,
  getInitialShuffledLines,
} from '../../data/assessments';

interface LearningTerminalProps {
  mission: MissionDefinition;
  save: SaveState;
  onClose: () => void;
  onRecordAttempt: (mission: MissionDefinition, succeeded: boolean) => void;
  onCompleteMission: (mission: MissionDefinition) => void;
}

type TerminalTab = 'briefing' | 'learn' | 'code' | 'assess';

export const LearningTerminal: React.FC<LearningTerminalProps> = ({
  mission,
  save,
  onClose,
  onRecordAttempt,
  onCompleteMission,
}) => {
  const alreadyCompleted = save.completedMissionIds.includes(mission.id);
  const stage = getMissionStage(mission, save);
  const alreadyPassedCode = alreadyCompleted || stage === 'code_passed';
  const hasWorldAction = Boolean(mission.actionLocation);
  const langProg = save.languageProgress[mission.language];
  const lesson = useMemo(() => getStructuredLesson(mission), [mission]);
  const steps = useMemo(() => getMissionSteps(mission), [mission]);

  const [tab, setTab] = useState<TerminalTab>('briefing');
  const [code, setCode] = useState(alreadyPassedCode ? mission.solutionCode : mission.starterCode);
  const [execResult, setExecResult] = useState<ExecutionResult | null>(null);
  const [hintIdx, setHintIdx] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showPracticeHint, setShowPracticeHint] = useState(false);

  // Multi-type mastery assessment state
  const [attemptSeed, setAttemptSeed] = useState(1);
  const assessmentItems = useMemo(
    () => buildAssessmentAttempt(mission, attemptSeed),
    [mission, attemptSeed],
  );
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [blankAnswers, setBlankAnswers] = useState<Record<string, string>>({});
  const [orderAnswers, setOrderAnswers] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    setCode(alreadyPassedCode ? mission.solutionCode : mission.starterCode);
    setExecResult(null);
    setHintIdx(0);
    setShowHint(false);
    setShowPracticeHint(false);
    setAttemptSeed(1);
    setMcqAnswers({});
    setBlankAnswers({});
    setOrderAnswers({});
    setSubmitted(false);
    setTab('briefing');
  }, [mission.id, alreadyPassedCode, mission.solutionCode, mission.starterCode]);

  // Initialize shuffled ordering items when attemptSeed or mission changes
  useEffect(() => {
    const nextOrders: Record<string, string[]> = {};
    assessmentItems.forEach((it, idx) => {
      if (it.kind === 'code_order') {
        nextOrders[it.id] = getInitialShuffledLines(it.correctLines, attemptSeed + idx);
      }
    });
    setOrderAnswers(nextOrders);
    setMcqAnswers({});
    setBlankAnswers({});
    setSubmitted(false);
  }, [assessmentItems, attemptSeed]);

  const showAnalogy = shouldShowAlternateAnalogy(langProg);

  const highlightedLines = useMemo(() => {
    return code.split('\n').map((line) => tokenizeLine(line, mission.language));
  }, [code, mission.language]);

  const handleRunCode = () => {
    const res = runMissionCode(mission, code);
    setExecResult(res);
    onRecordAttempt(mission, res.allPassed);
  };

  const handleLoadExample = () => {
    setCode(mission.solutionCode);
    setExecResult(null);
  };

  const handleReset = () => {
    setCode(mission.starterCode);
    setExecResult(null);
  };

  const handleNextHint = () => {
    setShowHint(true);
    setHintIdx((prev) => Math.min(mission.hints.length - 1, prev + 1));
  };

  const moveOrderLine = (itemId: string, idx: number, dir: -1 | 1) => {
    setSubmitted(false);
    setOrderAnswers((prev) => {
      const list = [...(prev[itemId] ?? [])];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return prev;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...prev, [itemId]: list };
    });
  };

  const isItemAnswered = (item: AssessmentItem): boolean => {
    if (item.kind === 'mcq') return mcqAnswers[item.id] !== undefined;
    if (item.kind === 'fill_blank') return (blankAnswers[item.id] ?? '').trim().length > 0;
    return (orderAnswers[item.id]?.length ?? 0) === item.correctLines.length;
  };

  const isItemCorrect = (item: AssessmentItem): boolean => {
    if (item.kind === 'mcq') return mcqAnswers[item.id] === item.correctIndex;
    if (item.kind === 'fill_blank') {
      const val = (blankAnswers[item.id] ?? '').trim();
      return item.acceptedAnswers.some((acc) => acc === val || acc.toLowerCase() === val.toLowerCase());
    }
    const cur = orderAnswers[item.id] ?? [];
    return item.correctLines.every((line, i) => cur[i] === line);
  };

  const allAnswered = assessmentItems.every(isItemAnswered);
  const allCorrect = assessmentItems.every(isItemCorrect);
  const codePassed = Boolean(execResult?.allPassed) || alreadyPassedCode;

  const handleSubmitAssessment = () => {
    setSubmitted(true);
    if (allCorrect && codePassed) {
      if (!alreadyCompleted) {
        onCompleteMission(mission);
      }
    } else {
      onRecordAttempt(mission, false);
    }
  };

  const handleRetryShuffle = () => {
    setAttemptSeed((s) => s + 1);
  };

  return (
    <div className="fixed inset-2 sm:inset-y-4 sm:right-4 sm:left-auto z-40 w-auto sm:w-[min(780px,96vw)] max-h-[calc(100dvh-16px)] sm:max-h-[calc(100dvh-32px)] flex flex-col bg-[#080F20]/96 border border-[#7842B5]/55 rounded-lg overflow-hidden shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-3.5 sm:px-5 py-2.5 sm:py-3.5 bg-[#1B1028] border-b border-[#A78ADB]/20">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-[#A78ADB]">
            <Terminal className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {mission.language.toUpperCase()} · Mission {String(mission.order).padStart(2, '0')}
            </span>
            {alreadyCompleted && <span className="text-[#63E2A5] shrink-0">· Completed</span>}
            {!alreadyCompleted && stage === 'code_passed' && (
              <span className="text-[#4FF2A1] shrink-0">· Switch Ready</span>
            )}
          </div>
          <h2
            className="text-base sm:text-lg font-bold text-white truncate"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {mission.title}
          </h2>
        </div>

        <button
          onClick={onClose}
          aria-label="Close terminal"
          className="p-2 text-[#C8BCE4] hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 px-3 sm:px-5 py-2 bg-[#110C20] border-b border-[#A78ADB]/15 overflow-x-auto whitespace-nowrap">
        <TabBtn active={tab === 'briefing'} onClick={() => setTab('briefing')} label="1. Briefing" />
        <TabBtn active={tab === 'learn'} onClick={() => setTab('learn')} label="2. Learn" />
        <TabBtn
          active={tab === 'code'}
          onClick={() => setTab('code')}
          label="3. Code Lab"
          done={codePassed}
        />
        <TabBtn
          active={tab === 'assess'}
          onClick={() => setTab('assess')}
          label="4. Mastery Test"
          done={alreadyCompleted}
        />
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto game-scroll p-5 space-y-5 text-sm text-[#E4DDF5]">
        {/* ================= 1. BRIEFING (Answers the 5 simple-English questions) ================= */}
        {tab === 'briefing' && (
          <>
            <div className="grid grid-cols-1 gap-3">
              <div className="p-4 rounded-md bg-[#1B1028] border border-[#A78ADB]/25">
                <div className="text-xs font-semibold text-[#A78ADB] mb-1">What happened?</div>
                <p className="text-[#EDE8F8] leading-relaxed">{mission.storyIntro}</p>
              </div>

              {mission.dangerSummary && (
                <div className="p-3.5 rounded-md bg-[#2B1D0E] border border-[#F2BE6B]/40 flex items-start gap-2.5 text-xs text-[#FFF0CE]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F2BE6B]" />
                  <div>
                    <div className="font-semibold text-[#F5BE73] mb-0.5">Why is it dangerous?</div>
                    <p>{mission.dangerSummary}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="p-4 rounded-md bg-[#110C20] border border-[#A78ADB]/18 space-y-1">
                <div className="text-xs font-semibold text-[#A78ADB]">What should I do?</div>
                <p className="text-white font-medium">{mission.objective}</p>
              </div>
              <div className="p-4 rounded-md bg-[#110C20] border border-[#A78ADB]/18 space-y-1">
                <div className="text-xs font-semibold text-[#A78ADB]">Where should I go?</div>
                <p className="text-[#E4DCF7]">
                  {hasWorldAction
                    ? `Use this terminal first, then follow the green beacon to ${mission.actionLabel ?? 'the system control switch'}.`
                    : 'Follow the golden mission beacon on your compass and map.'}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-md bg-[#110C20] border border-[#A78ADB]/18 space-y-2">
              <div className="text-xs font-semibold text-[#A78ADB]">How do I complete it?</div>
              <ol className="space-y-1.5 text-xs text-[#DFD6F4]">
                {steps.map((s, idx) => (
                  <li key={s.id} className="flex items-start gap-2">
                    <span className="font-mono text-[#F3D299] shrink-0">{idx + 1}.</span>
                    <span>{s.label}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="p-3.5 rounded-md bg-[#1B1028] border border-[#F3D299]/25 flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-[#A78ADB]">Reward Preview</div>
                <div className="text-sm font-semibold text-[#F3D299]">
                  {mission.rewardLabel} (+{mission.xpReward} XP)
                </div>
              </div>
              <button
                onClick={() => setTab('learn')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md shrink-0 cursor-pointer"
              >
                Open Full Lesson
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </>
        )}

        {/* ================= 2. STRUCTURED LESSON (A–I) ================= */}
        {tab === 'learn' && (
          <>
            <div className="border-b border-white/10 pb-3">
              <div className="text-xs text-[#A78ADB] mb-0.5">{mission.concepts.join(' · ')}</div>
              <h3
                className="text-xl font-bold text-white"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {lesson.topicTitle}
              </h3>
            </div>

            <LessonSection letter="A" title="Topic Introduction">
              <p className="text-[#E6E0F7] leading-relaxed">{lesson.topicIntro}</p>
            </LessonSection>

            <LessonSection letter="B" title="Simple Definition" accent="#63E2A5">
              <p className="text-white font-medium leading-relaxed">{lesson.simpleDefinition}</p>
            </LessonSection>

            <LessonSection letter="C" title="Real-Life Example" accent="#F3D299">
              <p className="text-[#F5ECFA] leading-relaxed">{lesson.realLifeExample}</p>
              {showAnalogy && (
                <div className="mt-2.5 p-3 rounded bg-[#2A1940] border border-[#F3D299]/35 text-xs text-[#FCEBC9]">
                  <strong>Extra Analogy:</strong> {mission.alternateAnalogy}
                </div>
              )}
            </LessonSection>

            <LessonSection letter="D" title="Programming Example">
              <pre className="p-3.5 rounded-md bg-[#0B0816] border border-[#7842B5]/35 font-mono text-xs text-[#E8E2FA] overflow-x-auto m-0">
                {lesson.codeExample}
              </pre>
            </LessonSection>

            <LessonSection letter="E" title="Line-by-Line Explanation">
              <div className="space-y-2.5">
                {lesson.lineByLine.map((lb, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-md bg-[#0E0A1B] border border-[#A78ADB]/20 space-y-1 text-xs"
                  >
                    <code className="font-mono text-[#C29BFF] font-semibold block">
                      Line {idx + 1}: {lb.code}
                    </code>
                    <div className="text-[#EDE8FA]">
                      <strong>What it does:</strong> {lb.what}
                    </div>
                    <div className="text-[#C7BBE3]">
                      <strong>Why it is needed:</strong> {lb.why}
                    </div>
                    <div className="text-[#9CE0B5]">
                      <strong>When it runs:</strong> {lb.whenRuns}
                    </div>
                  </div>
                ))}
              </div>
            </LessonSection>

            <LessonSection letter="F" title="Expected Output" accent="#63E2A5">
              <pre className="p-3 rounded-md bg-[#081512] border border-[#63E2A5]/35 font-mono text-xs text-[#B6F5D5] m-0 whitespace-pre-wrap">
                {lesson.expectedOutput}
              </pre>
            </LessonSection>

            <LessonSection letter="G" title="Connection to the Game" accent="#A78ADB">
              <p className="text-[#E4DCF7] leading-relaxed">{lesson.gameConnection}</p>
            </LessonSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <LessonSection letter="H" title="Guided Practice">
                <p className="text-xs text-[#E4DCF7] mb-1.5">{lesson.guidedPractice.prompt}</p>
                <p className="text-[11px] text-[#F3D299]">Tip: {lesson.guidedPractice.tip}</p>
              </LessonSection>

              <LessonSection letter="I" title="Independent Practice">
                <p className="text-xs text-[#E4DCF7] mb-2">{lesson.independentPractice.prompt}</p>
                <button
                  onClick={() => setShowPracticeHint((v) => !v)}
                  className="text-[11px] text-[#A78ADB] underline hover:text-white cursor-pointer"
                >
                  {showPracticeHint ? 'Hide hint' : 'Need a hint?'}
                </button>
                {showPracticeHint && (
                  <p className="text-[11px] text-[#F3D299] mt-1">{lesson.independentPractice.hint}</p>
                )}
              </LessonSection>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setTab('code')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
              >
                <Code2 className="w-4 h-4" />
                Practice in Code Lab
              </button>
            </div>
          </>
        )}

        {/* ================= 3. PRACTICAL CODE LAB ================= */}
        {tab === 'code' && (
          <>
            <div className="p-3.5 rounded-md bg-[#1B1028] border border-[#A78ADB]/20">
              <div className="text-xs text-[#A78ADB] mb-1">Practical Coding Challenge</div>
              <p className="text-white">{mission.guidedPrompt}</p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-[#BFB2DC]">
                {mission.language === 'javascript' || mission.language === 'origin'
                  ? 'Execution: Sandboxed JS Runtime (Client-side)'
                  : `Execution: In-Browser ${mission.language.toUpperCase()} Simulator`}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleNextHint}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#F3D299] bg-[#221633] hover:bg-[#312049] rounded border border-[#F3D299]/30 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  Hint
                </button>
                <button
                  onClick={handleLoadExample}
                  className="px-2.5 py-1.5 text-xs text-[#D3C7EF] bg-[#1B1028] hover:bg-[#2a1940] rounded border border-[#A78ADB]/25 cursor-pointer"
                >
                  Load Solution
                </button>
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-[#D3C7EF] bg-[#1B1028] hover:bg-[#2a1940] rounded border border-[#A78ADB]/25 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                <button
                  onClick={handleRunCode}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  Run Code
                </button>
              </div>
            </div>

            {showHint && (
              <div className="p-3 rounded-md bg-[#2A1940] border border-[#F3D299]/35 text-xs text-[#FCEBC9]">
                Hint {hintIdx + 1}/{mission.hints.length}: {mission.hints[hintIdx]}
              </div>
            )}

            <div className="relative flex rounded-md bg-[#0B0816] border border-[#7842B5]/40 overflow-hidden min-h-[190px]">
              <div className="py-3 px-2.5 bg-[#120D22] text-[#7A6B9E] font-mono text-xs leading-[1.6] text-right select-none border-r border-white/5">
                {code.split('\n').map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <div className="relative flex-1 code-editor-layer overflow-x-auto">
                <pre aria-hidden="true" className="p-3 pointer-events-none m-0 min-h-[190px]">
                  {highlightedLines.map((tokens, lineIdx) => (
                    <div key={lineIdx}>
                      {tokens.length === 0
                        ? ' '
                        : tokens.map((tok, ti) => (
                            <span key={ti} className={tok.cls}>
                              {tok.text}
                            </span>
                          ))}
                    </div>
                  ))}
                </pre>
                <textarea
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  aria-label="Mission code editor"
                  className="absolute inset-0 w-full h-full p-3 bg-transparent text-transparent resize-none outline-none font-mono text-[13px] leading-[1.6]"
                />
              </div>
            </div>

            {execResult && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-md bg-[#0B0816] border border-[#A78ADB]/25">
                  <div className="text-[11px] text-[#A78ADB] mb-1">
                    Console Output · {execResult.engineLabel}
                  </div>
                  {execResult.error ? (
                    <div className="font-mono text-xs text-[#FF8A96]">{execResult.error}</div>
                  ) : execResult.outputLines.length > 0 ? (
                    <pre className="font-mono text-xs text-[#B6F5D5] m-0 whitespace-pre-wrap">
                      {execResult.outputLines.join('\n')}
                    </pre>
                  ) : (
                    <div className="text-xs text-[#9C8EC0]">(No output printed)</div>
                  )}
                </div>

                <div className="space-y-1.5">
                  {execResult.testResults.map((tr) => (
                    <div
                      key={tr.id}
                      className={`flex items-start justify-between gap-3 px-3.5 py-2 rounded border text-xs ${
                        tr.passed
                          ? 'bg-[#10261E] border-[#63E2A5]/40 text-[#D8FBE9]'
                          : 'bg-[#2A111B] border-[#E05263]/40 text-[#FFD9DE]'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {tr.passed ? (
                          <CheckCircle2 className="w-4 h-4 text-[#63E2A5] shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-[#FF8A96] shrink-0" />
                        )}
                        <span>{tr.label}</span>
                      </div>
                      {!tr.passed && <span className="text-[#F3D299] text-right">{tr.hint}</span>}
                    </div>
                  ))}
                </div>

                {execResult.allPassed && (
                  <div className="flex justify-end">
                    <button
                      onClick={() => setTab('assess')}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#7842B5] hover:bg-[#8c56c8] rounded-md cursor-pointer"
                    >
                      Start Mastery Test
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ================= 4. MULTI-TYPE MASTERY TEST ================= */}
        {tab === 'assess' && (
          <>
            {/* Topic Coverage Checklist */}
            <div className="p-4 rounded-md bg-[#1B1028] border border-[#A78ADB]/25 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-[#A78ADB]">
                    Topic Mastery Checklist (100% Required)
                  </div>
                  <p className="text-xs text-[#D4C9EC] mt-0.5">
                    Complete every question type AND pass Code Lab to unlock{' '}
                    <strong className="text-[#F3D299]">{mission.rewardLabel}</strong>.
                  </p>
                </div>
                <button
                  onClick={handleRetryShuffle}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-[#D5C9F0] bg-[#120D22] hover:bg-[#2a1940] border border-[#A78ADB]/30 rounded cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Shuffle Attempt
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <CoverageChip label="Code Lab" passed={codePassed} checked />
                {assessmentItems.map((it) => (
                  <CoverageChip
                    key={it.id}
                    label={it.topicTag}
                    passed={submitted && isItemCorrect(it)}
                    checked={submitted}
                  />
                ))}
              </div>
            </div>

            {!codePassed && (
              <div className="p-3 rounded-md bg-[#2A111B] border border-[#E05263]/40 text-xs text-[#FFD9DE] flex items-center justify-between">
                <span>Pass all practical Code Lab tests first to complete mastery.</span>
                <button
                  onClick={() => setTab('code')}
                  className="underline font-semibold text-white ml-2 cursor-pointer"
                >
                  Open Code Lab
                </button>
              </div>
            )}

            <div className="space-y-4">
              {assessmentItems.map((item, idx) => {
                const ok = isItemCorrect(item);
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-md border space-y-3 ${
                      submitted
                        ? ok
                          ? 'bg-[#10241D]/70 border-[#63E2A5]/45'
                          : 'bg-[#28121B]/80 border-[#E05263]/45'
                        : 'bg-[#110C20] border-[#A78ADB]/18'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-medium text-white flex items-start gap-2 whitespace-pre-wrap">
                        <HelpCircle className="w-4 h-4 text-[#A78ADB] shrink-0 mt-0.5" />
                        <span>
                          {idx + 1}. {item.prompt}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded bg-[#1F1536] border border-[#A78ADB]/25 text-[#C7BBE3] shrink-0">
                        {item.kindLabel}
                      </span>
                    </div>

                    {/* MCQ */}
                    {item.kind === 'mcq' && (
                      <div className="grid grid-cols-1 gap-2">
                        {item.options.map((opt, optIdx) => {
                          const selected = mcqAnswers[item.id] === optIdx;
                          let style =
                            'bg-[#1A132D] border-transparent text-[#D6CBEF] hover:border-[#A78ADB]/40';
                          if (submitted && selected && ok) {
                            style = 'bg-[#10261E] border-[#63E2A5] text-[#D8FBE9]';
                          } else if (submitted && selected && !ok) {
                            style = 'bg-[#310D19] border-[#E05263] text-[#FFD9DE]';
                          } else if (selected) {
                            style = 'bg-[#54218A] border-[#A78ADB] text-white';
                          }
                          return (
                            <button
                              key={optIdx}
                              onClick={() => {
                                setSubmitted(false);
                                setMcqAnswers((prev) => ({ ...prev, [item.id]: optIdx }));
                              }}
                              className={`text-left px-3.5 py-2 rounded border text-xs transition-colors cursor-pointer ${style}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Fill in the Blank */}
                    {item.kind === 'fill_blank' && (
                      <div className="space-y-2">
                        <pre className="p-3 rounded bg-[#0B0816] border border-[#A78ADB]/25 font-mono text-xs text-[#D7C9FF] m-0">
                          {item.codeTemplate}
                        </pre>
                        <input
                          type="text"
                          value={blankAnswers[item.id] ?? ''}
                          onChange={(e) => {
                            setSubmitted(false);
                            setBlankAnswers((prev) => ({ ...prev, [item.id]: e.target.value }));
                          }}
                          placeholder="Type the missing code here..."
                          spellCheck={false}
                          className="w-full px-3 py-2 rounded bg-[#0E0A1B] border border-[#A78ADB]/35 text-xs font-mono text-white outline-none focus:border-[#A78ADB]"
                        />
                      </div>
                    )}

                    {/* Code Ordering */}
                    {item.kind === 'code_order' && (
                      <div className="space-y-1.5">
                        {(orderAnswers[item.id] ?? []).map((line, li) => (
                          <div
                            key={`${item.id}-${li}`}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-[#0B0816] border border-[#A78ADB]/25 font-mono text-xs text-[#EDE8FA]"
                          >
                            <span className="truncate">
                              <span className="text-[#8E7FB5] mr-2">{li + 1}.</span>
                              {line}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => moveOrderLine(item.id, li, -1)}
                                disabled={li === 0}
                                aria-label="Move line up"
                                className="p-1 rounded bg-[#1B1028] hover:bg-[#54218A] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => moveOrderLine(item.id, li, 1)}
                                disabled={li === (orderAnswers[item.id]?.length ?? 1) - 1}
                                aria-label="Move line down"
                                className="p-1 rounded bg-[#1B1028] hover:bg-[#54218A] disabled:opacity-30 cursor-pointer"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Feedback WITHOUT revealing the answer immediately on wrong attempts */}
                    {submitted && (
                      <div
                        className={`text-xs pt-2 border-t border-white/10 space-y-1 ${
                          ok ? 'text-[#63E2A5]' : 'text-[#FCEBC9]'
                        }`}
                      >
                        {ok ? (
                          <div>
                            <strong>Mastered:</strong> {item.explanation}
                          </div>
                        ) : (
                          <>
                            <div className="text-[#FF9AA6]">
                              <strong>Not quite:</strong> {item.wrongExplanation}
                            </div>
                            <div>
                              <strong>Hint:</strong> {item.hint}
                            </div>
                            <button
                              onClick={() => setTab('learn')}
                              className="inline-flex items-center gap-1 text-[#A78ADB] underline hover:text-white mt-1 cursor-pointer"
                            >
                              <BookOpen className="w-3 h-3" />
                              Review {item.lessonSectionRef}
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {alreadyCompleted ? (
              <div className="p-4 rounded-md bg-[#10261E] border border-[#63E2A5]/45 flex items-center gap-3 text-[#D8FBE9]">
                <Trophy className="w-6 h-6 text-[#F3D299] shrink-0" />
                <div>
                  <div className="font-semibold text-white">
                    Mission Mastered — Reward Earned: {mission.rewardLabel}
                  </div>
                  <div className="text-xs opacity-90">{mission.inWorldEffect}</div>
                </div>
              </div>
            ) : stage === 'code_passed' && hasWorldAction ? (
              <div className="p-4 rounded-md bg-[#10261E] border border-[#4FF2A1]/50 flex items-center justify-between gap-4 text-[#D8FBE9]">
                <div>
                  <div className="font-semibold text-white">
                    Mastery Passed — Green Switch Unlocked!
                  </div>
                  <div className="text-xs opacity-90">
                    Close this terminal, follow the green beacon, and press E to{' '}
                    {mission.actionLabel ?? 'finish the mission'}.
                  </div>
                </div>
                <button
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#4FF2A1] text-[#080F20] hover:bg-[#6cf5b0] shrink-0 cursor-pointer"
                >
                  Return to World
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#B8AAD6]">
                  {submitted && !allCorrect
                    ? 'Fix the highlighted items above using the hints, then submit again.'
                    : 'Every question and Code Lab test must pass (100%).'}
                </span>
                <button
                  disabled={!allAnswered || !codePassed}
                  onClick={handleSubmitAssessment}
                  className={`px-6 py-2.5 text-sm font-semibold rounded-md transition-colors ${
                    allAnswered && codePassed
                      ? 'bg-[#7842B5] hover:bg-[#8c56c8] text-white cursor-pointer'
                      : 'bg-[#2A223D] text-[#7D709E] cursor-not-allowed'
                  }`}
                >
                  {hasWorldAction ? 'Verify Mastery & Unlock Switch' : 'Verify Mastery & Reward'}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const LessonSection: React.FC<{
  letter: string;
  title: string;
  accent?: string;
  children: React.ReactNode;
}> = ({ letter, title, accent = '#A78ADB', children }) => (
  <div className="p-4 rounded-md bg-[#110C20] border border-[#A78ADB]/18 space-y-2">
    <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: accent }}>
      <span className="w-5 h-5 inline-flex items-center justify-center rounded bg-white/10 font-mono text-[11px]">
        {letter}
      </span>
      <span>{title}</span>
    </div>
    {children}
  </div>
);

const CoverageChip: React.FC<{ label: string; passed: boolean; checked: boolean }> = ({
  label,
  passed,
  checked,
}) => (
  <span
    className={`inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded border ${
      passed
        ? 'bg-[#10261E] border-[#63E2A5]/45 text-[#63E2A5]'
        : checked
        ? 'bg-[#2A111B] border-[#E05263]/35 text-[#FF9AA6]'
        : 'bg-[#120D22] border-white/10 text-[#B8AAD6]'
    }`}
  >
    {passed ? <CheckCircle2 className="w-3 h-3" /> : null}
    {label}
  </span>
);

const TabBtn: React.FC<{
  active: boolean;
  label: string;
  done?: boolean;
  onClick: () => void;
}> = ({ active, label, done, onClick }) => (
  <button
    onClick={onClick}
    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
      active
        ? 'bg-[#54218A] text-white'
        : 'text-[#BFB2DC] hover:text-white hover:bg-white/5'
    }`}
  >
    <span>{label}</span>
    {done && <CheckCircle2 className="w-3.5 h-3.5 text-[#63E2A5]" />}
  </button>
);

function tokenizeLine(
  line: string,
  lang: MissionDefinition['language'],
): Array<{ text: string; cls: string }> {
  const commentChar = lang === 'python' ? '#' : '//';
  const commentIdx = line.indexOf(commentChar);
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const kwRegex =
    /\b(def|return|if|elif|else|for|in|while|range|try|except|class|True|False|None|const|let|var|function|public|static|void|String|int|float|double|boolean|true|false|new|extends|printf|print|console|log|System|out|println|include|main|and|or|not)\b/g;

  const tokens: Array<{ text: string; cls: string }> = [];
  const rawParts = codePart.split(/("[^"]*"|'[^']*'|`[^`]*`)/g);
  for (const part of rawParts) {
    if (!part) continue;
    if (
      (part.startsWith('"') && part.endsWith('"')) ||
      (part.startsWith("'") && part.endsWith("'")) ||
      (part.startsWith('`') && part.endsWith('`'))
    ) {
      tokens.push({ text: part, cls: 'text-[#9CE0B5]' });
    } else {
      let lastIndex = 0;
      let m: RegExpExecArray | null;
      kwRegex.lastIndex = 0;
      while ((m = kwRegex.exec(part)) !== null) {
        if (m.index > lastIndex) {
          tokens.push({ text: part.slice(lastIndex, m.index), cls: 'text-[#EDE8FA]' });
        }
        tokens.push({ text: m[0], cls: 'text-[#C29BFF]' });
        lastIndex = m.index + m[0].length;
      }
      if (lastIndex < part.length) {
        tokens.push({ text: part.slice(lastIndex), cls: 'text-[#EDE8FA]' });
      }
    }
  }
  if (commentPart) {
    tokens.push({ text: commentPart, cls: 'text-[#756C93]' });
  }
  return tokens;
}
