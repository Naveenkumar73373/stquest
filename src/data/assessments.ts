import { MissionDefinition } from '../game/core/types';

export type AssessmentItemKind = 'mcq' | 'fill_blank' | 'code_order';

export interface BaseAssessmentItem {
  id: string;
  topicTag: string;
  kind: AssessmentItemKind;
  kindLabel: string;
  lessonSectionRef: string;
  prompt: string;
  hint: string;
  wrongExplanation: string;
}

export interface McqAssessmentItem extends BaseAssessmentItem {
  kind: 'mcq';
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FillBlankAssessmentItem extends BaseAssessmentItem {
  kind: 'fill_blank';
  codeTemplate: string;
  acceptedAnswers: string[];
  explanation: string;
}

export interface CodeOrderAssessmentItem extends BaseAssessmentItem {
  kind: 'code_order';
  correctLines: string[];
  explanation: string;
}

export type AssessmentItem =
  | McqAssessmentItem
  | FillBlankAssessmentItem
  | CodeOrderAssessmentItem;

const BANKS_BY_ID: Record<string, AssessmentItem[]> = {
  'py-1': [
    {
      id: 'py1-def',
      topicTag: 'Variables',
      kind: 'mcq',
      kindLabel: 'Definition',
      lessonSectionRef: 'B. Simple Definition',
      prompt: 'What is a variable in Python?',
      options: [
        'A named place used to store a value that can be used or changed',
        'A special button that turns off the computer',
        'A comment that Python deletes forever',
        'A fixed picture that can never hold numbers',
      ],
      correctIndex: 0,
      hint: 'Think of the labeled water tank from the lesson.',
      wrongExplanation: 'A variable is not a picture or comment—it stores data under a name so your program can reuse it.',
      explanation: 'A variable gives a clear name to a stored value so it can be checked, updated, and printed later.',
    },
    {
      id: 'py1-syntax',
      topicTag: 'Assignment Syntax',
      kind: 'mcq',
      kindLabel: 'Find the Error',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'Which variable assignment contains a syntax error?',
      options: [
        'water_level = 50',
        '2nd_wave = 80',
        'station = "North Gate"',
        'is_danger = False',
      ],
      correctIndex: 1,
      hint: 'Variable names cannot begin with a digit.',
      wrongExplanation: 'Check which variable name breaks Python naming rules.',
      explanation: 'Python variable names can contain letters, digits, and underscores, but they cannot start with a digit like 2nd_wave.',
    },
    {
      id: 'py1-out',
      topicTag: 'Output & Updates',
      kind: 'mcq',
      kindLabel: 'Output Prediction',
      lessonSectionRef: 'F. Expected Output',
      prompt: 'What does this code print?\n\nlevel = 20\nlevel = 45\nprint(level)',
      options: ['20', '65', '45', 'level'],
      correctIndex: 2,
      hint: 'The second assignment replaces the old value inside level.',
      wrongExplanation: 'Look carefully at whether level is added together or overwritten on line 2.',
      explanation: 'Assigning level = 45 replaces the old 20 with 45, so print(level) outputs 45.',
    },
    {
      id: 'py1-blank',
      topicTag: 'Output Function',
      kind: 'fill_blank',
      kindLabel: 'Fill in the Blank',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'Fill in the missing function name so the water level is displayed on the screen.',
      codeTemplate: 'water_level = 50\n_____(water_level)',
      acceptedAnswers: ['print'],
      hint: 'It is the lowercase Python command that displays values in the console.',
      wrongExplanation: 'Make sure you use Python’s exact lowercase display function name with no parentheses.',
      explanation: 'print() sends text or variable values to the output screen.',
    },
    {
      id: 'py1-order',
      topicTag: 'Execution Order',
      kind: 'code_order',
      kindLabel: 'Code Ordering',
      lessonSectionRef: 'D. Complete Code Example',
      prompt: 'Put these lines in the correct order so Python creates the variable before printing it.',
      correctLines: [
        'wave_height = 12',
        'alarm = "ON"',
        'print(alarm)',
        'print(wave_height)',
      ],
      hint: 'You must always store a value BEFORE calling print() on that variable.',
      wrongExplanation: 'Python reads from top to bottom—printing a variable before it is assigned causes an error.',
      explanation: 'Variables must be created first, then printed.',
    },
    {
      id: 'py1-edge',
      topicTag: 'Data Types',
      kind: 'mcq',
      kindLabel: 'Debugging & Edge Case',
      lessonSectionRef: 'B. Simple Definition',
      prompt: 'Why does print("water_level") NOT print 50 even after water_level = 50?',
      options: [
        'Quotes turn water_level into literal text instead of reading the variable',
        'Numbers cannot be printed in Python',
        '50 is too large for print()',
        'Variables must be written in ALL CAPS',
      ],
      correctIndex: 0,
      hint: 'Compare print(water_level) vs print("water_level").',
      wrongExplanation: 'Check what quotation marks tell Python to do.',
      explanation: 'Anything inside quotes is treated as plain string text. Remove the quotes to read the variable’s stored value.',
    },
    {
      id: 'py1-scen',
      topicTag: 'Mission Application',
      kind: 'mcq',
      kindLabel: 'Real-Life Scenario',
      lessonSectionRef: 'G. Connection to the Game',
      prompt: 'In the tsunami mission, why should you store the wave height in a variable instead of hardcoding 50 everywhere?',
      options: [
        'Because the live wave height changes and one variable updates every check cleanly',
        'Because Python deletes hardcoded numbers',
        'Because variables stop the ocean from moving',
        'Because hardcoding uses too many colors',
      ],
      correctIndex: 0,
      hint: 'Think back to the water tank analogy—water levels keep changing!',
      wrongExplanation: 'Think about what happens when a new wave reading arrives.',
      explanation: 'A variable lets the warning system update the live measurement in one place and reuse it everywhere.',
    },
  ],
  'py-2': [
    {
      id: 'py2-def',
      topicTag: 'Conditionals',
      kind: 'mcq',
      kindLabel: 'Definition',
      lessonSectionRef: 'B. Simple Definition',
      prompt: 'In an if / elif / else block, how many branches run in one check?',
      options: [
        'Only the first branch whose condition is True',
        'Every single branch every time',
        'Only the last branch',
        'Always two branches',
      ],
      correctIndex: 0,
      hint: 'Think of the traffic light—you follow only one color signal at a time.',
      wrongExplanation: 'if / elif / else stops checking as soon as it finds a matching True branch.',
      explanation: 'Python checks from top to bottom and executes only the first True branch.',
    },
    {
      id: 'py2-err',
      topicTag: 'Comparison Operators',
      kind: 'mcq',
      kindLabel: 'Find the Error',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'Which line causes an error when checking if signal equals 100?',
      options: ['if signal == 100:', 'if signal >= 50:', 'if signal = 100:', 'if signal != 0:'],
      correctIndex: 2,
      hint: 'Single = assigns a value; double == compares values.',
      wrongExplanation: 'Compare assignment (=) with equality testing (==).',
      explanation: 'if signal = 100: tries to assign inside a condition. Use == to compare equality.',
    },
    {
      id: 'py2-blank',
      topicTag: 'Branch Syntax',
      kind: 'fill_blank',
      kindLabel: 'Fill in the Blank',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'Complete the missing keyword for a second condition check in Python.',
      codeTemplate: 'if signal >= 70:\n    print("STRONG")\n____ signal >= 30:\n    print("WEAK")',
      acceptedAnswers: ['elif'],
      hint: 'Python combines "else" and "if" into one 4-letter keyword.',
      wrongExplanation: 'Remember Python does not use "else if" — it has a shorter keyword.',
      explanation: 'elif stands for "else if" and tests an extra condition when the first if is False.',
    },
    {
      id: 'py2-out',
      topicTag: 'Logic Tracing',
      kind: 'mcq',
      kindLabel: 'Output Prediction',
      lessonSectionRef: 'F. Expected Output',
      prompt: 'What is printed when signal = 70?\n\nif signal >= 70:\n    print("A")\nelif signal >= 30:\n    print("B")\nelse:\n    print("C")',
      options: ['A', 'B', 'A and B', 'C'],
      correctIndex: 0,
      hint: 'Does >= include equal values?',
      wrongExplanation: '70 >= 70 is True, so Python stops after the very first branch.',
      explanation: 'Because >= means greater than or equal to, the first branch matches and prints A.',
    },
    {
      id: 'py2-order',
      topicTag: 'Boundary Ordering',
      kind: 'code_order',
      kindLabel: 'Code Ordering',
      lessonSectionRef: 'D. Complete Code Example',
      prompt: 'Order these lines so the highest threshold is checked first before weaker ones.',
      correctLines: [
        'signal = 80',
        'if signal >= 70:',
        '    print("STRONG")',
        'else:',
        '    print("CHECK")',
      ],
      hint: 'Assign signal first, then check if, then its indented body, then else.',
      wrongExplanation: 'Make sure the variable is defined before if and indented lines sit under their header.',
      explanation: 'Correct top-down control flow checks the condition after defining signal.',
    },
  ],
  'py-3': [
    {
      id: 'py3-def',
      topicTag: 'Loops',
      kind: 'mcq',
      kindLabel: 'Concept Understanding',
      lessonSectionRef: 'B. Simple Definition',
      prompt: 'Why do programmers use a for loop?',
      options: [
        'To repeat an action cleanly across a sequence without copy-pasting code',
        'To delete all variables automatically',
        'To make code run only once ever',
        'To turn numbers into text',
      ],
      correctIndex: 0,
      hint: 'Think of watering 5 fire zones in a row.',
      wrongExplanation: 'A loop prevents repetition and handles sequences cleanly.',
      explanation: 'Loops automate repeated work across items or number ranges.',
    },
    {
      id: 'py3-edge',
      topicTag: 'range() Boundaries',
      kind: 'mcq',
      kindLabel: 'Edge Case',
      lessonSectionRef: 'B. Simple Definition',
      prompt: 'Which numbers does range(1, 4) produce?',
      options: ['1, 2, 3', '1, 2, 3, 4', '0, 1, 2, 3', '2, 3, 4'],
      correctIndex: 0,
      hint: 'In Python, range(start, stop) stops BEFORE the stop number.',
      wrongExplanation: 'The stop value in range() is exclusive (not included).',
      explanation: 'range(1, 4) yields 1, 2, and 3—three iterations total.',
    },
    {
      id: 'py3-blank',
      topicTag: 'Accumulation',
      kind: 'fill_blank',
      kindLabel: 'Fill in the Blank',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'Fill in the built-in function that generates numbers for counting loops.',
      codeTemplate: 'total = 0\nfor i in _____(5):\n    total += i',
      acceptedAnswers: ['range'],
      hint: 'It takes a count like (5) and produces 0, 1, 2, 3, 4.',
      wrongExplanation: 'Use Python’s lowercase sequence helper inside for i in ___(5):.',
      explanation: 'range(5) generates the integers 0 through 4.',
    },
    {
      id: 'py3-order',
      topicTag: 'Loop Structure',
      kind: 'code_order',
      kindLabel: 'Code Ordering',
      lessonSectionRef: 'D. Complete Code Example',
      prompt: 'Put these lines in order to sum 10 three times and print the final total ONCE.',
      correctLines: [
        'total = 0',
        'for i in range(3):',
        '    total += 10',
        'print(total)',
      ],
      hint: 'Initialize total before the loop and print it after the loop ends.',
      wrongExplanation: 'Printing inside the loop prints every partial sum; initializing inside resets to 0 every turn.',
      explanation: 'Starting total at 0 before the loop and printing after yields 30 once.',
    },
    {
      id: 'py3-debug',
      topicTag: 'Debugging Loops',
      kind: 'mcq',
      kindLabel: 'Debugging',
      lessonSectionRef: 'E. Line-by-Line Explanation',
      prompt: 'A player writes `total = 0` INSIDE the for loop body. What bug happens?',
      options: [
        'total resets back to 0 on every turn, losing earlier additions',
        'The loop runs backwards',
        'Python doubles every value',
        'Nothing changes',
      ],
      correctIndex: 0,
      hint: 'Every line inside the loop repeats on EVERY turn.',
      wrongExplanation: 'Think about what happens when total = 0 runs again on iteration 2 and 3.',
      explanation: 'Accumulators must be initialized before the loop so each turn adds onto the running total.',
    },
  ],
};

function buildGenericBank(m: MissionDefinition): AssessmentItem[] {
  const items: AssessmentItem[] = m.mcqs.map((q, idx) => ({
    id: `${m.id}-mcq-${idx}`,
    topicTag: m.concepts[idx % Math.max(1, m.concepts.length)] ?? 'Core Concept',
    kind: 'mcq',
    kindLabel: idx === 0 ? 'Concept Understanding' : idx === 1 ? 'Syntax & Logic' : 'Scenario & Application',
    lessonSectionRef: idx === 0 ? 'B. Simple Definition' : 'E. Line-by-Line Explanation',
    prompt: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    hint: m.hints[idx % Math.max(1, m.hints.length)] ?? 'Re-read the lesson example carefully.',
    wrongExplanation: 'Check the code example and line-by-line explanation, then try again.',
    explanation: q.explanation,
  }));

  // Add a syntax ordering item from the mission's actual verified example/solution lines
  const cleanLines = m.exampleCode
    .split('\n')
    .filter((l) => l.trim().length > 0 && !l.trim().startsWith('#') && !l.trim().startsWith('//'))
    .slice(0, 4);
  if (cleanLines.length >= 3) {
    items.push({
      id: `${m.id}-order`,
      topicTag: 'Execution Order',
      kind: 'code_order',
      kindLabel: 'Code Ordering',
      lessonSectionRef: 'D. Complete Code Example',
      prompt: `Arrange these lines from the ${m.language.toUpperCase()} example in the exact order they should run.`,
      correctLines: cleanLines,
      hint: 'Setup variables/functions first, run logic next, display output last.',
      wrongExplanation: 'One or more lines are out of sequence. Trace from top to bottom.',
      explanation: 'Correct execution order prevents undefined-variable and control-flow errors.',
    });
  }

  // Add a mission-specific Fill-in-the-Blank check for the primary keyword/output call
  const kwByLang: Record<string, { blank: string; template: string; hint: string }> = {
    python: { blank: 'print', template: '# Show the status message\n_____("OK")', hint: 'Python display function name.' },
    java: { blank: 'int', template: '// Store whole number count\n___ count = 3;', hint: 'Java type for whole numbers.' },
    c: { blank: 'printf', template: '// Display formatted number\n______("%d\\n", count);', hint: 'C formatted print function.' },
    javascript: { blank: 'const', template: '// Fixed tower label\n_____ tower = "A1";', hint: 'JS keyword for non-reassignable values.' },
    origin: { blank: 'return', template: '// Hand back status from function\nfunction ok() { ______ true; }', hint: 'Keyword that sends a value back.' },
  };
  const kw = kwByLang[m.language] ?? kwByLang.python;
  items.push({
    id: `${m.id}-blank`,
    topicTag: 'Syntax Recall',
    kind: 'fill_blank',
    kindLabel: 'Fill in the Blank',
    lessonSectionRef: 'E. Line-by-Line Explanation',
    prompt: `Complete the missing ${m.language.toUpperCase()} keyword/function below.`,
    codeTemplate: kw.template,
    acceptedAnswers: [kw.blank],
    hint: kw.hint,
    wrongExplanation: `Check exact spelling and capitalization in ${m.language.toUpperCase()}.`,
    explanation: `${kw.blank} is a core building block required in this region.`,
  });

  return items;
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = out.length - 1; i > 0; i -= 1) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Returns a deduplicated, randomized mastery attempt preserving full topic coverage.
 * MCQ option order AND code_order line order are shuffled cleanly per attempt seed.
 */
export function buildAssessmentAttempt(
  mission: MissionDefinition,
  attemptSeed: number,
): AssessmentItem[] {
  const base = BANKS_BY_ID[mission.id] ?? buildGenericBank(mission);
  const seen = new Set<string>();
  const unique = base.filter((it) => {
    if (seen.has(it.id)) return false;
    seen.add(it.id);
    return true;
  });

  return seededShuffle(unique, attemptSeed + 1).map((item, idx) => {
    if (item.kind === 'mcq') {
      const tagged = item.options.map((text, oi) => ({ text, isCorrect: oi === item.correctIndex }));
      const shuffled = seededShuffle(tagged, attemptSeed * 7 + idx + 3);
      return {
        ...item,
        options: shuffled.map((o) => o.text),
        correctIndex: shuffled.findIndex((o) => o.isCorrect),
      };
    }
    return item;
  });
}

export function getInitialShuffledLines(lines: string[], seed: number): string[] {
  if (lines.length <= 1) return [...lines];
  const shuffled = seededShuffle(lines, seed + 17);
  // Guarantee it never starts already solved
  if (shuffled.every((l, i) => l === lines[i])) {
    const swapped = [...shuffled];
    [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
    return swapped;
  }
  return shuffled;
}
