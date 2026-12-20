import { MissionDefinition } from '../game/core/types';

export interface LessonLineDetail {
  code: string;
  what: string;
  why: string;
  whenRuns: string;
}

export interface StructuredLesson {
  topicTitle: string;
  topicIntro: string;
  simpleDefinition: string;
  realLifeExample: string;
  codeExample: string;
  lineByLine: LessonLineDetail[];
  expectedOutput: string;
  gameConnection: string;
  guidedPractice: {
    prompt: string;
    tip: string;
  };
  independentPractice: {
    prompt: string;
    hint: string;
  };
}

const LESSONS_BY_ID: Record<string, StructuredLesson> = {
  'py-1': {
    topicTitle: 'Python Variables, Data Types & Output',
    topicIntro:
      'Programs need a way to remember information while they run, such as a water level, a score, or a warning message. Programmers use variables to give that information a clear name so it can be checked, changed, and printed later.',
    simpleDefinition:
      'A variable is a named container that stores a value in a program. A data type describes what kind of value it holds, such as text (str), a whole number (int), or a decimal number (float).',
    realLifeExample:
      'Think of a water tank with a label written on the side. The water inside can rise or drop, while the label stays the same. A variable works just like that label—its stored value can change whenever new readings arrive.',
    codeExample:
      'water_level = 50\nstation = "North Gate"\nis_danger = False\nprint(station)\nprint(water_level)',
    lineByLine: [
      {
        code: 'water_level = 50',
        what: 'Creates a variable named water_level and puts the whole number (int) 50 inside it.',
        why: 'We need to remember the current water height before we can display or check it.',
        whenRuns: 'Python reserves a spot in memory for water_level and stores the number 50.',
      },
      {
        code: 'station = "North Gate"',
        what: 'Creates a text variable (string) holding "North Gate".',
        why: 'Quotes tell Python the value is words/text, not a number or command.',
        whenRuns: 'Python stores the text "North Gate" under the name station.',
      },
      {
        code: 'is_danger = False',
        what: 'Creates a boolean variable that can only be True or False.',
        why: 'Flags make it easy to track yes/no states such as whether a wave alarm is active.',
        whenRuns: 'Python saves the boolean value False (notice the capital F).',
      },
      {
        code: 'print(station)',
        what: 'Shows the text stored inside station on the screen.',
        why: 'Operators need to read which station sent the alert.',
        whenRuns: 'Outputs North Gate to the console.',
      },
      {
        code: 'print(water_level)',
        what: 'Shows the number stored inside water_level on the screen.',
        why: 'Displaying the number lets the team monitor how high the water is.',
        whenRuns: 'Outputs 50 to the console.',
      },
    ],
    expectedOutput: 'North Gate\n50',
    gameConnection:
      'The emergency flood station stores the incoming wave height in a variable. You must set the right variables and print them so the tsunami warning siren can read live measurements.',
    guidedPractice: {
      prompt: 'Create a variable called depth with value 12 and print it.',
      tip: 'Write depth = 12 on line 1, then print(depth) on line 2 (no quotes around depth!).',
    },
    independentPractice: {
      prompt:
        'Store the name of a safe shelter in a variable, store the number of people inside in another variable, and print both on separate lines.',
      hint: 'Use quotes for the shelter name, no quotes for the number, and call print() for each variable.',
    },
  },
  'py-2': {
    topicTitle: 'Conditionals: if / elif / else',
    topicIntro:
      'Real programs must make decisions instead of doing the exact same thing every time. Conditionals let your code check a rule and choose the safest action.',
    simpleDefinition:
      'An if / elif / else block tests conditions from top to bottom and runs only the first branch whose condition is True.',
    realLifeExample:
      'Think of a traffic light: if it is red, stop; elif it is yellow, slow down; else, go. You only follow one rule at a time based on what you see.',
    codeExample:
      'signal = 35\nif signal >= 70:\n    status = "STRONG"\nelif signal >= 30:\n    status = "WEAK"\nelse:\n    status = "LOST"\nprint(status)',
    lineByLine: [
      {
        code: 'signal = 35',
        what: 'Stores the radio signal strength as 35.',
        why: 'The decision needs a value to test.',
        whenRuns: 'signal is set to 35.',
      },
      {
        code: 'if signal >= 70:',
        what: 'Checks whether signal is 70 or higher.',
        why: 'High signal means rescue radio is clear.',
        whenRuns: '35 >= 70 is False, so Python skips this indented block.',
      },
      {
        code: 'elif signal >= 30:',
        what: 'Checks a backup condition only if the first if was False.',
        why: 'Medium signal still lets us pick up faint survivor pings.',
        whenRuns: '35 >= 30 is True, so Python enters this branch.',
      },
      {
        code: '    status = "WEAK"',
        what: 'Indented line inside the elif branch.',
        why: 'Indentation tells Python which code belongs to each decision.',
        whenRuns: 'status becomes "WEAK", and Python skips the else branch.',
      },
      {
        code: 'else:',
        what: 'Fallback branch when no earlier condition matched.',
        why: 'Guarantees status always gets a safe value.',
        whenRuns: 'Skipped here because elif already matched.',
      },
      {
        code: 'print(status)',
        what: 'Prints the chosen status.',
        why: 'Reports the rescue signal reading.',
        whenRuns: 'Outputs WEAK.',
      },
    ],
    expectedOutput: 'WEAK',
    gameConnection:
      'The missing survivors send distress pings at different strengths. Your decision logic classifies each reading so the rescue team responds correctly.',
    guidedPractice: {
      prompt: 'Set temp = 85. Print "HOT" if temp >= 80, else print "SAFE".',
      tip: 'End both if and else lines with a colon (:) and indent the print statements by 4 spaces.',
    },
    independentPractice: {
      prompt:
        'Check a survivor distance variable: under 10m print "CLOSE", 10m to 50m print "NEARBY", over 50m print "FAR".',
      hint: 'Order your checks cleanly using if, elif, and else so no two branches overlap incorrectly.',
    },
  },
  'py-3': {
    topicTitle: 'Python Loops: for & range()',
    topicIntro:
      'When you need to repeat an action many times—like checking 5 fire zones or adding sensor readings—copy-pasting code is slow and error-prone. A loop repeats a block cleanly for you.',
    simpleDefinition:
      'A for loop repeats a block of code once for each item in a sequence. range(n) creates numbers starting at 0 up to (but not including) n.',
    realLifeExample:
      'Imagine walking down a row of 5 water buckets and filling each one to put out sparks. You repeat the same action for bucket 1, 2, 3, 4, and 5 instead of writing 5 separate instructions.',
    codeExample:
      'total_water = 0\nfor zone in range(1, 4):\n    total_water += 10\n    print("Zone", zone)\nprint(total_water)',
    lineByLine: [
      {
        code: 'total_water = 0',
        what: 'Creates an accumulator starting at 0.',
        why: 'We must start at zero before adding inside the loop.',
        whenRuns: 'total_water is set to 0.',
      },
      {
        code: 'for zone in range(1, 4):',
        what: 'Loops with zone taking values 1, 2, then 3 (stops before 4!).',
        why: 'Saves us from repeating the spray logic for every zone.',
        whenRuns: 'Runs the indented block exactly 3 times.',
      },
      {
        code: '    total_water += 10',
        what: 'Adds 10 to total_water each turn (same as total_water = total_water + 10).',
        why: 'Builds up the total water used across all zones.',
        whenRuns: 'total_water goes 0 → 10 → 20 → 30.',
      },
      {
        code: '    print("Zone", zone)',
        what: 'Prints the current zone number each pass.',
        why: 'Tracks progress while each fire zone is cooled.',
        whenRuns: 'Prints Zone 1, then Zone 2, then Zone 3.',
      },
      {
        code: 'print(total_water)',
        what: 'Runs ONCE after the loop finishes (not indented).',
        why: 'Shows the final sum instead of repeating inside the loop.',
        whenRuns: 'Outputs 30.',
      },
    ],
    expectedOutput: 'Zone 1\nZone 2\nZone 3\n30',
    gameConnection:
      'The wildfire spreads across multiple forest sectors. Your for loop pumps water across every zone in sequence and totals the water spent.',
    guidedPractice: {
      prompt: 'Use range(3) to print "Spray" three times.',
      tip: 'for i in range(3): then indent print("Spray").',
    },
    independentPractice: {
      prompt:
        'Sum the numbers from 1 to 5 using a for loop and an accumulator variable, then print only the final total.',
      hint: 'Remember range(1, 6) includes 5 because the stop value is excluded!',
    },
  },
  'py-4': {
    topicTitle: 'Python Lists & Zero-Based Indexing',
    topicIntro:
      'Instead of making five separate variables like sensor1, sensor2, sensor3, you can group related values inside one ordered list.',
    simpleDefinition:
      'A list stores multiple ordered items inside square brackets [ ]. Python counts positions starting from 0, so the first item is at index 0.',
    realLifeExample:
      'Think of numbered lockers in a hallway where numbering starts at locker 0. Each locker holds one item, and opening locker [1] gives you the second item.',
    codeExample:
      'tracks = ["bear", "wolf", "fox"]\nprint(tracks[0])\nprint(len(tracks))',
    lineByLine: [
      {
        code: 'tracks = ["bear", "wolf", "fox"]',
        what: 'Creates a list with 3 text items.',
        why: 'Groups all spotted predator tracks together.',
        whenRuns: 'Index 0 is "bear", index 1 is "wolf", index 2 is "fox".',
      },
      {
        code: 'print(tracks[0])',
        what: 'Reads the item at index 0 (the FIRST item).',
        why: 'Zero-based indexing is how Python accesses list positions.',
        whenRuns: 'Outputs bear.',
      },
      {
        code: 'print(len(tracks))',
        what: 'Finds how many items are in the list.',
        why: 'Prevents guessing the size or running past the last index.',
        whenRuns: 'Outputs 3.',
      },
    ],
    expectedOutput: 'bear\n3',
    gameConnection:
      'Motion trackers log predator sightings in order. Accessing the exact index tells you which animal is closest before it strikes.',
    guidedPractice: {
      prompt: 'Make a list of 3 safe paths and print the second one.',
      tip: 'The second item lives at index [1], not [2].',
    },
    independentPractice: {
      prompt:
        'Create a list of 4 supplies, print the first item, the last item using index -1, and the list length.',
      hint: 'Negative index -1 always grabs the final item safely.',
    },
  },
  'py-5': {
    topicTitle: 'Python Functions: def, Parameters & return',
    topicIntro:
      'When you use the same formula in several places, putting it inside a function lets you name it once and reuse it cleanly whenever you need it.',
    simpleDefinition:
      'A function is a reusable named block of code created with def. Parameters pass inputs into it, and return sends the calculated result back.',
    realLifeExample:
      'Think of a blender: you put fruit in (parameters), it runs its steps inside, and it hands you back a smoothie (return value).',
    codeExample:
      'def safe_speed(wind):\n    return 100 - wind\n\nlimit = safe_speed(35)\nprint(limit)',
    lineByLine: [
      {
        code: 'def safe_speed(wind):',
        what: 'Defines a function named safe_speed taking one input called wind.',
        why: 'Organizes the wind calculation into one reusable tool.',
        whenRuns: 'Python registers the function without running its body yet.',
      },
      {
        code: '    return 100 - wind',
        what: 'Computes 100 minus wind and hands the answer back to the caller.',
        why: 'return lets us save the answer in a variable and use it later.',
        whenRuns: 'When called with 35, it returns 65.',
      },
      {
        code: 'limit = safe_speed(35)',
        what: 'Calls safe_speed with 35 and saves the returned value in limit.',
        why: 'Now limit holds the computed result.',
        whenRuns: 'limit becomes 65.',
      },
      {
        code: 'print(limit)',
        what: 'Displays the saved result.',
        why: 'Shows the safe evacuation speed before the tornado arrives.',
        whenRuns: 'Outputs 65.',
      },
    ],
    expectedOutput: '65',
    gameConnection:
      'The evacuation gate recalculates safe escape speed as tornado winds change. Packaging the formula in a function keeps the warning system fast and reliable.',
    guidedPractice: {
      prompt: 'Write a function double(x) that returns x * 2, then print double(7).',
      tip: 'Use return x * 2 inside the function—do not just print inside it.',
    },
    independentPractice: {
      prompt:
        'Create a function is_shelter_ready(power, food) that returns True if power > 50 and food > 20, otherwise False.',
      hint: 'Test your function with two different input pairs and print the results.',
    },
  },
  'java-1': {
    topicTitle: 'Java Typed Variables & Output',
    topicIntro:
      'Unlike Python, Java asks you to declare the exact type of every variable up front. That helps catch mistakes before your robot or machine ever runs.',
    simpleDefinition:
      'A typed variable in Java names the data type first (such as int for whole numbers or String for text), then the name and value. System.out.println() prints a line.',
    realLifeExample:
      'Think of labeled storage bins in a robotics lab: one bin is stamped "SCREWS ONLY" (int) and another is stamped "LABELS ONLY" (String). You cannot drop the wrong kind inside.',
    codeExample:
      'int bots = 4;\nString sector = "Lab A";\nSystem.out.println(sector);\nSystem.out.println(bots);',
    lineByLine: [
      {
        code: 'int bots = 4;',
        what: 'Declares an integer variable named bots holding 4.',
        why: 'Java requires the type (int) and a semicolon (;) at the end.',
        whenRuns: 'Allocates integer storage containing 4.',
      },
      {
        code: 'String sector = "Lab A";',
        what: 'Declares a String variable holding text in double quotes.',
        why: 'String starts with a capital S and tracks names/messages.',
        whenRuns: 'Stores "Lab A" in sector.',
      },
      {
        code: 'System.out.println(sector);',
        what: 'Prints the text in sector and moves to a new line.',
        why: 'Displays which lab has the robot outbreak.',
        whenRuns: 'Outputs Lab A.',
      },
      {
        code: 'System.out.println(bots);',
        what: 'Prints the integer stored in bots.',
        why: 'Reports how many rogue bots were counted.',
        whenRuns: 'Outputs 4.',
      },
    ],
    expectedOutput: 'Lab A\n4',
    gameConnection:
      'The Neon District control board requires strictly typed status values before letting you shut down the rogue patrol robots.',
    guidedPractice: {
      prompt: 'Declare int level = 10; and print it using System.out.println().',
      tip: 'Remember every Java statement ends with a semicolon (;).',
    },
    independentPractice: {
      prompt:
        'Store a robot ID (String) and its battery percent (int), then print both on separate lines.',
      hint: 'Double quotes are required for String values in Java.',
    },
  },
  'c-1': {
    topicTitle: 'C Data Types, printf() & Operators',
    topicIntro:
      'C gives you direct control over numbers and hardware inside machines, engines, and mines. You pick exact numeric types and tell printf() how to format the output.',
    simpleDefinition:
      'In C, int stores whole numbers and float stores decimals. printf() displays formatted text using placeholders like %d (int) and %.1f (float).',
    realLifeExample:
      'Think of a printed safety receipt with blank boxes: "Pressure: [___] bar". printf() fills each %d or %f blank box with the matching variable.',
    codeExample:
      'int depth = 120;\nfloat load = 75.5;\nprintf("Depth: %d\\n", depth);\nprintf("Load: %.1f\\n", load);',
    lineByLine: [
      {
        code: 'int depth = 120;',
        what: 'Stores whole-number mine depth 120.',
        why: 'C requires declaring the exact numeric type.',
        whenRuns: 'Saves 120 in memory as an int.',
      },
      {
        code: 'float load = 75.5;',
        what: 'Stores decimal beam stress 75.5.',
        why: 'Use float when fractions matter.',
        whenRuns: 'Saves 75.5 as a floating-point number.',
      },
      {
        code: 'printf("Depth: %d\\n", depth);',
        what: 'Prints "Depth: " followed by the integer depth.',
        why: '%d is the placeholder for an int, and \\n starts a new line.',
        whenRuns: 'Outputs Depth: 120.',
      },
      {
        code: 'printf("Load: %.1f\\n", load);',
        what: 'Prints load rounded to 1 decimal place.',
        why: '%.1f keeps sensor output neat and readable.',
        whenRuns: 'Outputs Load: 75.5.',
      },
    ],
    expectedOutput: 'Depth: 120\nLoad: 75.5',
    gameConnection:
      'The underground support sensors track tunnel depth and steel load. Matching format specifiers prevents misread warnings before a mine collapse.',
    guidedPractice: {
      prompt: 'Create int bolts = 8; and print it with printf("%d\\n", bolts);.',
      tip: 'Always match %d with int and %f with float.',
    },
    independentPractice: {
      prompt:
        'Store oxygen level as a float and tunnel number as an int, then print both clearly using printf().',
      hint: 'Don’t forget semicolons at the end of every statement!',
    },
  },
  'js-1': {
    topicTitle: 'JavaScript Variables (const / let) & Template Literals',
    topicIntro:
      'JavaScript runs networks, live dashboards, and interactive web tools. Modern JS uses const for values that never change and let for values that update.',
    simpleDefinition:
      'Use const to lock a variable reference so it cannot be reassigned, and let when a value may change later. Template literals use backticks (`...`) and ${ } to embed values cleanly.',
    realLifeExample:
      'Think of a printed street sign (const—it stays fixed) versus a digital traffic board showing live car count (let—it updates constantly).',
    codeExample:
      'const tower = "Relay 1";\nlet online = true;\nconsole.log(`${tower} online: ${online}`);',
    lineByLine: [
      {
        code: 'const tower = "Relay 1";',
        what: 'Creates a constant named tower holding "Relay 1".',
        why: 'The tower name should never accidentally get overwritten.',
        whenRuns: 'Locks tower to "Relay 1".',
      },
      {
        code: 'let online = true;',
        what: 'Creates a changeable boolean named online.',
        why: 'Network status can flip between true and false.',
        whenRuns: 'Stores true in online.',
      },
      {
        code: 'console.log(`${tower} online: ${online}`);',
        what: 'Logs a formatted string combining both variables.',
        why: 'Template literals avoid messy + concatenation.',
        whenRuns: 'Outputs Relay 1 online: true.',
      },
    ],
    expectedOutput: 'Relay 1 online: true',
    gameConnection:
      'The Digital Frontier towers broadcast their name and live status. Template literals format clean messages to restore communication.',
    guidedPractice: {
      prompt: 'Use const node = "A7" and log `Node ${node} ready`.',
      tip: 'Use backticks (`), NOT single or double quotes, when using ${ }!',
    },
    independentPractice: {
      prompt:
        'Declare a const region name and a let packet count, increment packets by 5, then log both in one template literal.',
      hint: 'Use packets += 5 before calling console.log().',
    },
  },
};

function buildFallbackLesson(m: MissionDefinition): StructuredLesson {
  const firstOutput =
    m.testCases.find((tc) => tc.expectedOutputIncludes?.length)?.expectedOutputIncludes?.join('\n') ??
    'Task completed successfully';
  const cleanLb = m.lineByLine.filter((lb) => lb.line.trim().length > 0);
  const detailedLines: LessonLineDetail[] =
    cleanLb.length > 0
      ? cleanLb.map((lb) => ({
          code: lb.line,
          what: lb.explanation,
          why: `Applies ${m.concepts[0] ?? 'this concept'} accurately in ${m.language.toUpperCase()}.`,
          whenRuns: `Executes in order as part of the ${m.title.toLowerCase()} check.`,
        }))
      : m.exampleCode
          .split('\n')
          .filter((l) => l.trim().length > 0)
          .slice(0, 6)
          .map((line) => ({
            code: line,
            what: 'Performs one required step of the example.',
            why: `Demonstrates ${m.concepts.join(' and ')}.`,
            whenRuns: 'Runs sequentially from top to bottom.',
          }));

  return {
    topicTitle: `${m.language.toUpperCase()}: ${m.concepts.join(' · ')}`,
    topicIntro: m.explanation.beginner,
    simpleDefinition: `${m.concepts[0] ?? 'This concept'} lets you solve "${m.title}" cleanly and safely in ${m.language.toUpperCase()}. ${m.explanation.beginner.split('.')[0]}.`,
    realLifeExample: m.realLifeExample || m.alternateAnalogy,
    codeExample: m.exampleCode,
    lineByLine: detailedLines,
    expectedOutput: firstOutput,
    gameConnection: `In "${m.title}", you must use ${m.concepts.join(', ')} to overcome the danger: ${m.dangerSummary ?? m.objective}`,
    guidedPractice: {
      prompt: m.guidedPrompt,
      tip: m.hints[0] ?? 'Start from the starter code and check every symbol carefully.',
    },
    independentPractice: {
      prompt: `Modify the working example to handle a slightly different input value for "${m.title}" and predict the output before clicking Run Code.`,
      hint: m.hints[Math.min(1, m.hints.length - 1)] ?? 'Trace each line from top to bottom.',
    },
  };
}

export function getStructuredLesson(mission: MissionDefinition): StructuredLesson {
  return LESSONS_BY_ID[mission.id] ?? buildFallbackLesson(mission);
}
