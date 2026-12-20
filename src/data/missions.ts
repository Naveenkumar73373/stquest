import { MissionDefinition } from '../game/core/types';

export const MISSIONS: MissionDefinition[] = [
  // ==========================================================
  // REGION 01 — THE WILDERNESS (PYTHON)
  // ==========================================================
  {
    id: 'py-1',
    regionId: 'wilderness',
    language: 'python',
    order: 1,
    title: 'The Last Signal',
    subtitle: 'Variables, Data Types, Input & Output',
    concepts: ['Variables', 'Data types', 'Output'],
    terminalId: 'term-py-1',
    npcId: 'npc-maya',
    location: { x: -53, y: 0, z: 40 },
    storyIntro:
      'The valley radio mast stopped broadcasting after the surge. Without its emergency frequency and station callsign, scattered survivors cannot hear safe-zone updates.',
    npcDialogue: [
      'The antenna dish is fine, but its Python startup script was wiped.',
      'Store the station name, frequency, and power status in variables, then print the broadcast alert.',
    ],
    objective: 'Repair the emergency radio terminal at the Valley Radio Tower.',
    explanation: {
      beginner:
        'A variable is a labeled box that stores information your program can reuse later. Strings hold text in quotes ("North Ridge"), integers/floats hold numbers (104.5), and booleans hold True or False. Use print() to send messages out.',
      intermediate:
        'Python infers each variable’s type dynamically from its assigned value (str, int, float, bool). Combining them in print() or f-strings lets equipment emit structured diagnostics cleanly.',
      advanced:
        'Ensure clear naming, exact numeric types (float for MHz frequencies, bool for relay flags), and deterministic formatted output that downstream receivers can parse reliably.',
    },
    alternateAnalogy:
      'Think of a radio logbook with labeled sticky notes: one note says "STATION = Timberline", another says "FREQ = 104.5". Whenever the radio broadcasts, it simply reads whatever is written on those notes.',
    realLifeExample:
      'Weather apps store city = "Seattle", temp = 18.5, and rain_alert = True before displaying an alert banner.',
    syntaxSummary:
      'name = "text" (str)  |  freq = 104.5 (float)  |  active = True (bool)  |  print(f"...")',
    exampleCode: `station = "Ridge Outpost"
channel = 88.3
online = True
print(f"SIGNAL ACTIVE: {station} @ {channel} MHz")`,
    lineByLine: [
      { line: 'station = "Ridge Outpost"', explanation: 'Creates a string variable storing the outpost name.' },
      { line: 'channel = 88.3', explanation: 'Creates a float (decimal number) variable for radio frequency.' },
      { line: 'online = True', explanation: 'Creates a boolean flag showing whether power is on.' },
      { line: 'print(f"SIGNAL ACTIVE: ...")', explanation: 'Formats and displays the stored values to the radio output.' },
    ],
    guidedPrompt:
      'Create station = "Timberline", freq = 104.5, and ready = True. Then print a message that includes Timberline and 104.5.',
    starterCode: `# Repair the Valley Radio Tower settings
station = ""
freq = 0.0
ready = False

# Print the broadcast confirmation below
print("Waiting for signal...")
`,
    solutionCode: `station = "Timberline"
freq = 104.5
ready = True
print(f"Broadcasting from {station} on {freq} MHz | Ready: {ready}")
`,
    hints: [
      'Assign "Timberline" (inside quotes) to station.',
      'Set freq = 104.5 and ready = True (capital T).',
      'Use print(f"{station} {freq}") so both values appear in the console output.',
    ],
    testCases: [
      {
        id: 'tc-station',
        label: 'station equals "Timberline"',
        expectedVariables: { station: 'Timberline' },
        hint: 'Write: station = "Timberline"',
      },
      {
        id: 'tc-freq',
        label: 'freq equals 104.5',
        expectedVariables: { freq: 104.5 },
        hint: 'Write: freq = 104.5',
      },
      {
        id: 'tc-ready',
        label: 'ready is True',
        expectedVariables: { ready: true },
        hint: 'Boolean values in Python are capitalized: True / False.',
      },
      {
        id: 'tc-output',
        label: 'Output broadcasts station and frequency',
        expectedOutputIncludes: ['Timberline', '104.5'],
        hint: 'Include both station and freq inside print().',
      },
    ],
    mcqs: [
      {
        id: 'q1',
        question: 'Which Python data type represents 104.5?',
        options: ['str', 'float', 'bool', 'list'],
        correctIndex: 1,
        explanation: 'Numbers with a decimal point are stored as float values in Python.',
      },
      {
        id: 'q2',
        question: 'Which value is a valid Python boolean?',
        options: ['true', 'TRUE', 'True', '"True"'],
        correctIndex: 2,
        explanation: 'Python booleans are strictly capitalized True and False with no quotes.',
      },
      {
        id: 'q3',
        question: 'What does print() do in a radio script?',
        options: [
          'Saves a file to disk',
          'Displays text or values to output',
          'Deletes a variable',
          'Stops the program',
        ],
        correctIndex: 1,
        explanation: 'print() sends formatted text or variable values to the output stream.',
      },
    ],
    rewardEquipmentId: 'eq-survival-scanner',
    rewardLabel: 'Survival Scanner Mk II',
    rewardDescription: 'Extended 85m pulse scanner revealing salvage, creatures, and relay beacons.',
    xpReward: 150,
    inWorldEffect: 'Valley Radio Tower beacon turns active violet-gold and broadcasts across the camp.',
  },
  {
    id: 'py-2',
    regionId: 'wilderness',
    language: 'python',
    order: 2,
    title: 'Before the Storm',
    subtitle: 'Operators & Conditional Logic',
    concepts: ['Operators', 'if / elif / else'],
    terminalId: 'term-py-2',
    npcId: 'npc-elena',
    location: { x: -54, y: 0, z: 46 },
    storyIntro:
      'Severe cold fronts sweep over the peaks without warning. The shelter siren needs conditional logic to warn survivors when wind speed crosses safe limits.',
    npcDialogue: [
      'When wind hits 60 km/h or higher, everyone must move indoors immediately.',
      'Write the decision branch so the beacon sounds only during real danger.',
    ],
    objective: 'Repair the weather-response logic at Timberline Settlement.',
    explanation: {
      beginner:
        'Conditions let your code choose between paths. Use if to test a rule (like wind >= 60), and else for what should happen otherwise. Remember the colon (:) and indentation!',
      intermediate:
        'Combine relational operators (>=, <, ==) with logical operators (and, or, not) to create multi-tier emergency thresholds using if, elif, and else.',
      advanced:
        'Order mutually exclusive threshold branches from highest severity down so edge cases like wind == 60 trigger the intended evacuation state without fallthrough.',
    },
    alternateAnalogy:
      'A thermostat acts like an if-statement: IF room temperature drops below 18°C, turn on the heater; ELSE keep it off.',
    realLifeExample:
      'Storm alert systems compare live wind readings against safety thresholds before activating sirens.',
    syntaxSummary: 'if wind >= 60:\n    alert = "SHELTER"\nelse:\n    alert = "CLEAR"',
    exampleCode: `temp = -4
if temp < 0:
    status = "FREEZE WARNING"
else:
    status = "NORMAL"
print(status)`,
    lineByLine: [
      { line: 'temp = -4', explanation: 'Stores the current outdoor temperature.' },
      { line: 'if temp < 0:', explanation: 'Checks whether temperature is below freezing.' },
      { line: '    status = "FREEZE WARNING"', explanation: 'Indented line runs only when the condition is True.' },
      { line: 'else:', explanation: 'Runs when the if-condition is False.' },
    ],
    guidedPrompt:
      'With wind = 72, write an if/else that sets alert = "SHELTER" when wind >= 60 (else "CLEAR") and prints alert.',
    starterCode: `wind = 72
alert = "CLEAR"

# Add an if/else condition below to trigger SHELTER when wind >= 60

print(alert)
`,
    solutionCode: `wind = 72
if wind >= 60:
    alert = "SHELTER"
else:
    alert = "CLEAR"
print(alert)
`,
    hints: [
      'Start with: if wind >= 60:',
      'Indent the next line by 4 spaces and set alert = "SHELTER".',
      'Print alert so the siren receives the command.',
    ],
    testCases: [
      {
        id: 'tc-alert-var',
        label: 'alert evaluates to "SHELTER"',
        expectedVariables: { alert: 'SHELTER' },
        hint: 'When wind is 72 (>= 60), alert must be "SHELTER".',
      },
      {
        id: 'tc-cond',
        label: 'Uses an if condition checking wind >= 60',
        expectedPatterns: ['if\\s+wind\\s*>=\\s*60'],
        hint: 'Write: if wind >= 60:',
      },
      {
        id: 'tc-out',
        label: 'Prints SHELTER',
        expectedOutputIncludes: ['SHELTER'],
        hint: 'Keep print(alert) at the end.',
      },
    ],
    mcqs: [
      {
        id: 'q1',
        question: 'Which operator checks if two values are equal in Python?',
        options: ['=', '==', '!=', '>='],
        correctIndex: 1,
        explanation: '== compares values for equality; single = assigns a variable.',
      },
      {
        id: 'q2',
        question: 'How does Python know which lines belong inside an if block?',
        options: ['Curly braces {}', 'Indentation', 'Semicolons ;', 'Parentheses ()'],
        correctIndex: 1,
        explanation: 'Python groups code blocks using consistent indentation (usually 4 spaces).',
      },
    ],
    rewardEquipmentId: 'eq-weather-suit',
    rewardLabel: 'Thermal Weather Suit',
    rewardDescription: 'Reduces extreme cold, storm, and ember damage by 65%.',
    xpReward: 180,
    unlocksRouteId: 'gate-wild-neon',
    inWorldEffect: 'Unlocks the West Highway Barrier toward Neon District.',
  },
  {
    id: 'py-3',
    regionId: 'wilderness',
    language: 'python',
    order: 3,
    title: 'The Last Drop',
    subtitle: 'Loops & Repeated Checks',
    concepts: ['for loop', 'range()', 'Accumulation'],
    terminalId: 'term-py-3',
    npcId: 'npc-maya',
    location: { x: -49, y: 0, z: 61 },
    storyIntro: 'The river filtration pump must test 5 water chambers sequentially before releasing drinking water.',
    npcDialogue: [
      'Checking every chamber manually is too slow.',
      'Use a Python for-loop to inspect tanks 1 through 5 automatically.',
    ],
    objective: 'Restore automated water-filtration checks.',
    explanation: {
      beginner: 'Loops repeat instructions automatically. `for i in range(1, 6):` runs the indented code with i equal to 1, 2, 3, 4, and 5.',
      intermediate: 'Remember range(start, stop) excludes the stop value. Accumulators let you count or sum readings across every iteration.',
      advanced: 'Design idempotent loop passes that log each tank state and verify exact total cycle count.',
    },
    alternateAnalogy: 'Like watering 5 potted plants along a shelf: instead of writing 5 separate instructions, say "for each pot 1 to 5, pour water".',
    realLifeExample: 'Smart irrigation checks soil moisture for every zone in sequence every morning.',
    syntaxSummary: 'for tank in range(1, 6):\n    print(f"Tank {tank}: CLEAR")',
    exampleCode: `for step in range(1, 4):
    print(f"Filtering pass {step}")`,
    lineByLine: [
      { line: 'for step in range(1, 4):', explanation: 'Repeats for step = 1, 2, and 3.' },
      { line: '    print(...)', explanation: 'Logs each filtration cycle.' },
    ],
    guidedPrompt: 'Use a for loop with range(1, 6) to print checks for tanks 1 through 5 and count total in checked.',
    starterCode: `checked = 0
# Loop through tanks 1 to 5 and increment checked each pass

print(f"Total checked: {checked}")
`,
    solutionCode: `checked = 0
for tank in range(1, 6):
    checked = checked + 1
    print(f"Tank {tank}: CLEAN")
print(f"Total checked: {checked}")
`,
    hints: [
      'range(1, 6) produces 1, 2, 3, 4, 5.',
      'Inside the loop write: checked = checked + 1',
    ],
    testCases: [
      { id: 'tc-loop', label: 'Uses a for loop', expectedPatterns: ['for\\s+\\w+\\s+in\\s+range'], hint: 'Add a for ... in range(1, 6): loop.' },
      { id: 'tc-count', label: 'checked equals 5', expectedVariables: { checked: 5 }, hint: 'Loop 5 times and increment checked.' },
      { id: 'tc-out', label: 'Output confirms Total checked: 5', expectedOutputIncludes: ['5'], hint: 'Keep print(f"Total checked: {checked}").' },
    ],
    mcqs: [
      {
        id: 'q1',
        question: 'How many times does `for i in range(1, 6):` execute?',
        options: ['4', '5', '6', 'Infinite'],
        correctIndex: 1,
        explanation: 'range(1, 6) yields 1, 2, 3, 4, and 5 — five iterations total.',
      },
    ],
    rewardEquipmentId: 'eq-field-toolkit',
    rewardLabel: 'Water Purification Toolkit',
    rewardDescription: 'Enhances survival tool field repair efficiency.',
    xpReward: 190,
    inWorldEffect: 'Filtration tanks near the riverbank stabilize.',
  },
  {
    id: 'py-4',
    regionId: 'wilderness',
    language: 'python',
    order: 4,
    title: 'Eyes in the Ashes',
    subtitle: 'Lists & Indexing',
    concepts: ['Lists', 'Zero-based indexing'],
    terminalId: 'term-py-4',
    npcId: 'npc-maya',
    location: { x: -45, y: 0, z: 44 },
    storyIntro: 'Wildfire smoke obscures the northern ridge. Program a recon drone with an ordered list of sectors to sweep.',
    npcDialogue: [
      'Lists keep waypoints in order starting at index 0.',
      'Set the priority target to the second zone and launch.',
    ],
    objective: 'Program waypoint lists to unlock the Reconnaissance Drone.',
    explanation: {
      beginner: 'A list holds multiple items in square brackets: ["North", "River", "Pass"]. Indexing starts at 0, so index 1 is the second item.',
      intermediate: 'Lists are mutable ordered sequences supporting indexing, slicing, append(), and iteration.',
      advanced: 'Use safe zero-based indexing to target specific sectors without risking IndexError.',
    },
    alternateAnalogy: 'A train of numbered cars starting at car 0 — the locomotive is 0, the next car is 1.',
    realLifeExample: 'Drone flight software stores GPS checkpoints inside an ordered list.',
    syntaxSummary: 'sectors = ["Camp", "Ridge", "Lake"]\ntarget = sectors[1]',
    exampleCode: `zones = ["Base", "Bridge", "Tower"]
print(zones[1])`,
    lineByLine: [
      { line: 'zones = ["Base", "Bridge", "Tower"]', explanation: 'Creates a list with 3 strings.' },
      { line: 'print(zones[1])', explanation: 'Accesses the second item ("Bridge") at index 1.' },
    ],
    guidedPrompt: 'Create sectors = ["Pine", "Ridge", "Dam"] and set target = sectors[1], then print target.',
    starterCode: `sectors = ["Pine", "Ridge", "Dam"]
target = ""
print(f"Scanning: {target}")
`,
    solutionCode: `sectors = ["Pine", "Ridge", "Dam"]
target = sectors[1]
print(f"Scanning: {target}")
`,
    hints: ['In Python, index 0 is "Pine" and index 1 is "Ridge".'],
    testCases: [
      { id: 'tc-target', label: 'target equals "Ridge"', expectedVariables: { target: 'Ridge' }, hint: 'Set target = sectors[1].' },
      { id: 'tc-out', label: 'Prints Scanning: Ridge', expectedOutputIncludes: ['Ridge'], hint: 'Keep the print statement.' },
    ],
    mcqs: [
      {
        id: 'q1',
        question: 'In `items = ["A", "B", "C"]`, what is `items[0]`?',
        options: ['"A"', '"B"', '"C"', 'Error'],
        correctIndex: 0,
        explanation: 'Python list indexing starts at 0.',
      },
    ],
    rewardEquipmentId: 'eq-recon-drone',
    rewardLabel: 'Reconnaissance Drone',
    rewardDescription: 'Press 2 in the world to deploy your flying scout drone with overhead view.',
    xpReward: 210,
    inWorldEffect: 'Reconnaissance Drone unlocked for live scouting across all regions.',
  },
  {
    id: 'py-5',
    regionId: 'wilderness',
    language: 'python',
    order: 5,
    title: 'The Last Ride',
    subtitle: 'Reusable Functions',
    concepts: ['def', 'Parameters', 'return'],
    terminalId: 'term-py-5',
    npcId: 'npc-maya',
    location: { x: -48, y: 0, z: 41 },
    storyIntro: 'An armored field rover sits idle at the Ranger Bay. Write a reusable diagnostic function to verify its range.',
    npcDialogue: [
      'Functions let you package logic once and call it anywhere in the rover ECU.',
      'Return battery * 2 as the estimated range in kilometers.',
    ],
    objective: 'Restore the rover diagnostic function to unlock the Survival Rover.',
    explanation: {
      beginner: 'Functions start with `def name(input):` and send back an answer with `return`.',
      intermediate: 'Encapsulating calculations into pure functions improves readability, testing, and reuse across vehicle systems.',
      advanced: 'Separate computation (`return`) from side effects (`print`).',
    },
    alternateAnalogy: 'A blender: put fruit in (parameter), press start (call function), pour juice out (return value).',
    realLifeExample: 'Electric cars compute remaining driving range with a reusable function taking battery percentage.',
    syntaxSummary: 'def calc_range(battery):\n    return battery * 2',
    exampleCode: `def double(x):
    return x * 2
print(double(25))`,
    lineByLine: [
      { line: 'def double(x):', explanation: 'Defines a reusable function accepting x.' },
      { line: '    return x * 2', explanation: 'Sends back double the input.' },
    ],
    guidedPrompt: 'Define calc_range(battery) returning battery * 2, set km = calc_range(40), and print km.',
    starterCode: `def calc_range(battery):
    return 0

km = calc_range(40)
print(f"Range: {km} km")
`,
    solutionCode: `def calc_range(battery):
    return battery * 2

km = calc_range(40)
print(f"Range: {km} km")
`,
    hints: ['Replace return 0 with return battery * 2.'],
    testCases: [
      { id: 'tc-def', label: 'Defines calc_range function', expectedPatterns: ['def\\s+calc_range'], hint: 'Keep def calc_range(battery):' },
      { id: 'tc-km', label: 'km equals 80', expectedVariables: { km: 80 }, hint: '40 * 2 = 80.' },
      { id: 'tc-out', label: 'Prints 80', expectedOutputIncludes: ['80'], hint: 'Keep the print statement.' },
    ],
    mcqs: [
      {
        id: 'q1',
        question: 'Which keyword sends a result back from a Python function?',
        options: ['send', 'output', 'return', 'exit'],
        correctIndex: 2,
        explanation: 'The return keyword passes a value back to the caller.',
      },
    ],
    rewardEquipmentId: 'eq-survival-rover',
    rewardLabel: 'Survival Rover',
    rewardDescription: 'Press 3 to summon your drivable armored rover across the continent.',
    xpReward: 240,
    inWorldEffect: 'Survival Rover bay activated — drive freely along all highways.',
  },
  // Remaining Python missions (compact complete curriculum)
  ...buildSimpleMissions('wilderness', 'python', 'npc-maya', [
    {
      id: 'py-6', order: 6, title: "Hunter's Trail", subtitle: 'Dictionaries & Sets',
      concepts: ['Dictionaries', 'Sets'], location: { x: -72, y: 0, z: 38 },
      storyIntro: 'Catalog creature sightings in a lookup dictionary to track threat levels.',
      objective: 'Map creature threat data using Python dictionaries.',
      syntaxSummary: 'threats = {"stalker": "HIGH", "hunter": "CRITICAL"}',
      starterCode: `threats = {"stalker": "MEDIUM"}\n# Update threats["hunter"] = "HIGH"\nprint(threats["hunter"])\n`,
      solutionCode: `threats = {"stalker": "MEDIUM", "hunter": "HIGH"}\nprint(threats["hunter"])\n`,
      expectedOut: 'HIGH', rewardId: 'eq-pulse-flare', rewardLabel: 'Creature Detection Upgrade', xp: 240,
      mcqQ: 'Which brackets create a dictionary in Python?', mcqOpts: ['[]', '{}', '()', '<>'], mcqIdx: 1,
    },
    {
      id: 'py-7', order: 7, title: 'The Missing Survivors', subtitle: 'Files & Exceptions',
      concepts: ['try / except', 'Error handling'], location: { x: -64, y: 0, z: 62 },
      storyIntro: 'Damaged survivor logs throw parsing errors. Wrap recovery inside try/except.',
      objective: 'Recover corrupted logs without crashing.',
      syntaxSummary: 'try:\n    ...\nexcept ValueError:\n    ...',
      starterCode: `status = "CRASH"\ntry:\n    val = int("bad")\nexcept ValueError:\n    status = "RECOVERED"\nprint(status)\n`,
      solutionCode: `status = "CRASH"\ntry:\n    val = int("bad")\nexcept ValueError:\n    status = "RECOVERED"\nprint(status)\n`,
      expectedOut: 'RECOVERED', rewardId: 'eq-survival-scanner', rewardLabel: 'Advanced Navigation System', xp: 260,
      mcqQ: 'What does an except block do?', mcqOpts: ['Creates a loop', 'Handles a raised error safely', 'Imports a module', 'Ends a file'], mcqIdx: 1,
    },
    {
      id: 'py-8', order: 8, title: 'Dead Power Grid', subtitle: 'Classes & Objects',
      concepts: ['class', '__init__', 'Objects'], location: { x: -46, y: 0, z: 64 },
      storyIntro: 'Model each valley generator as a Python object holding power output.',
      objective: 'Instantiate a Generator object and print its output.',
      syntaxSummary: 'class Generator:\n    def __init__(self, kw):\n        self.kw = kw',
      starterCode: `class Generator:\n    def __init__(self, kw):\n        self.kw = kw\n\ng = Generator(120)\nprint(f"Output: {g.kw} kW")\n`,
      solutionCode: `class Generator:\n    def __init__(self, kw):\n        self.kw = kw\n\ng = Generator(120)\nprint(f"Output: {g.kw} kW")\n`,
      expectedOut: '120', rewardId: 'eq-generator-kit', rewardLabel: 'Advanced Repair System', xp: 280,
      mcqQ: 'Which method runs automatically when creating a Python object?', mcqOpts: ['__start__', '__init__', 'new()', 'create()'], mcqIdx: 1,
    },
    {
      id: 'py-9', order: 9, title: 'The Wilderness Protocol', subtitle: 'Integrated Python',
      concepts: ['Variables', 'Loops', 'Functions'], location: { x: -56, y: 0, z: 34 },
      storyIntro: 'Unite all Python valley nodes so the bridge relay signals the Origin Spire.',
      objective: 'Verify all 3 Wilderness relay links and print ONLINE.',
      syntaxSummary: 'nodes = ["Radio", "Weather", "Grid"]',
      starterCode: `nodes = ["Radio", "Weather", "Grid"]\nfor n in nodes:\n    print(f"{n}: READY")\nprint("WILDERNESS ONLINE")\n`,
      solutionCode: `nodes = ["Radio", "Weather", "Grid"]\nfor n in nodes:\n    print(f"{n}: READY")\nprint("WILDERNESS ONLINE")\n`,
      expectedOut: 'WILDERNESS ONLINE', rewardId: 'eq-weather-suit', rewardLabel: 'Research Facility Access', xp: 350,
      mcqQ: 'Combining loops, functions, and conditions creates what?', mcqOpts: ['Integrated modular logic', 'Syntax error', 'Hardware driver', 'Empty list'], mcqIdx: 0,
    },
  ]),

  // ==========================================================
  // REGION 02 — NEON DISTRICT (JAVA)
  // ==========================================================
  {
    id: 'java-1',
    regionId: 'neon',
    language: 'java',
    order: 1,
    title: 'Robot Awakening',
    subtitle: 'Variables, Data Types & Output',
    concepts: ['Typed variables', 'String', 'int', 'System.out.println'],
    terminalId: 'term-java-1',
    npcId: 'npc-kai',
    location: { x: -53, y: 0, z: -47 },
    storyIntro:
      'Every autonomous service unit in Neon District shut down mid-shift. Initialize Unit-01 with strict Java data types to restore plaza operations.',
    npcDialogue: [
      'Java requires you to declare the exact type of every variable before storing data.',
      'Configure Unit-01’s name, battery level, and active flag, then print its boot message.',
    ],
    objective: 'Activate the damaged service robot in Automation Plaza.',
    explanation: {
      beginner:
        'Unlike Python, Java asks you to label each box with its type: `String` for text, `int` for whole numbers, `boolean` for true/false. Every statement ends with a semicolon (;).',
      intermediate:
        'Static typing catches mismatch bugs before runtime. Inside `public static void main`, print diagnostics via `System.out.println(...)`.',
      advanced:
        'Ensure strongly typed primitive declarations (`int`, `boolean`) alongside immutable `String` literals and proper statement termination.',
    },
    alternateAnalogy:
      'Imagine shipping crates labeled "FRAGILE GLASS" (String) or "STEEL PARTS" (int). Java checks the label before anything enters the crate.',
    realLifeExample: 'Industrial robotics firmware uses typed variables to prevent voltage values from turning into text accidentally.',
    syntaxSummary: 'String bot = "UNIT-01";\nint battery = 100;\nboolean active = true;\nSystem.out.println(...);',
    exampleCode: `String model = "Atlas-4";
int power = 85;
boolean ready = true;
System.out.println(model + " POWER: " + power);`,
    lineByLine: [
      { line: 'String model = "Atlas-4";', explanation: 'Declares a text variable ending with a semicolon.' },
      { line: 'int power = 85;', explanation: 'Declares an integer (whole number) variable.' },
      { line: 'boolean ready = true;', explanation: 'Java booleans are lowercase: true / false.' },
      { line: 'System.out.println(...);', explanation: 'Outputs text to the robot console.' },
    ],
    guidedPrompt: 'Set String unit = "UNIT-01"; int battery = 100; boolean online = true; and print unit + " ONLINE".',
    starterCode: `public class RobotBoot {
  public static void main(String[] args) {
    String unit = "";
    int battery = 0;
    boolean online = false;
    System.out.println("Robot offline");
  }
}`,
    solutionCode: `public class RobotBoot {
  public static void main(String[] args) {
    String unit = "UNIT-01";
    int battery = 100;
    boolean online = true;
    System.out.println(unit + " ONLINE | Battery: " + battery);
  }
}`,
    hints: [
      'Change "" to "UNIT-01" and 0 to 100.',
      'Java uses lowercase true (not True).',
      'Pass unit + " ONLINE" into System.out.println(...).',
    ],
    testCases: [
      { id: 'tc-j-unit', label: 'unit is "UNIT-01"', expectedVariables: { unit: 'UNIT-01' }, hint: 'Write: String unit = "UNIT-01";' },
      { id: 'tc-j-bat', label: 'battery is 100', expectedVariables: { battery: 100 }, hint: 'Write: int battery = 100;' },
      { id: 'tc-j-on', label: 'online is true', expectedVariables: { online: true }, hint: 'Use lowercase true in Java.' },
      { id: 'tc-j-out', label: 'Prints UNIT-01 ONLINE', expectedOutputIncludes: ['UNIT-01', 'ONLINE'], hint: 'Update System.out.println().' },
    ],
    mcqs: [
      {
        id: 'jq1',
        question: 'Which Java statement prints a line to the console?',
        options: ['print()', 'console.log()', 'System.out.println()', 'echo()'],
        correctIndex: 2,
        explanation: 'Java prints lines using System.out.println(...).',
      },
      {
        id: 'jq2',
        question: 'What symbol ends most Java statements?',
        options: ['Colon :', 'Semicolon ;', 'Comma ,', 'Period .'],
        correctIndex: 1,
        explanation: 'Every Java statement ends with a semicolon (;).',
      },
    ],
    rewardEquipmentId: 'eq-companion-robot',
    rewardLabel: 'Companion Bot Unit',
    rewardDescription: 'Press 2 to deploy a hovering service drone in Neon District and beyond.',
    xpReward: 160,
    inWorldEffect: 'Automation Plaza service tower switches to radiant violet online state.',
  },
  {
    id: 'java-2',
    regionId: 'neon',
    language: 'java',
    order: 2,
    title: 'Restricted Access',
    subtitle: 'Conditions & Security Gates',
    concepts: ['if / else', 'Comparison operators'],
    terminalId: 'term-java-2',
    npcId: 'npc-nadia',
    location: { x: -56, y: 0, z: -48 },
    storyIntro: 'Security checkpoints are stuck locked. Repair the access-level check so authorized engineers can pass.',
    npcDialogue: ['Clearance level 3 or above should print GRANTED.'],
    objective: 'Fix the Java security condition at Neon Gatehouse.',
    explanation: {
      beginner: 'Java wraps the condition in parentheses and the code block in curly braces: `if (level >= 3) { ... }`.',
      intermediate: 'Strict boolean expressions are enforced — Java does not treat integers as booleans inside if statements.',
      advanced: 'Always include a safe default deny branch (`else`) for security-critical controllers.',
    },
    alternateAnalogy: 'A badge reader asking: "Is your badge level at least 3?" If yes, unlock; else stay locked.',
    realLifeExample: 'Building keycard controllers run conditional access checks on every tap.',
    syntaxSummary: 'if (level >= 3) {\n  status = "GRANTED";\n} else {\n  status = "DENIED";\n}',
    exampleCode: `int clearance = 4;
if (clearance >= 3) {
  System.out.println("ACCESS GRANTED");
}`,
    lineByLine: [
      { line: 'if (clearance >= 3) {', explanation: 'Condition in parentheses; block opens with {.' },
      { line: '  System.out.println(...);', explanation: 'Executes when clearance is 3 or higher.' },
    ],
    guidedPrompt: 'Check if (clearance >= 3) and set access = "GRANTED", else "DENIED", then print access.',
    starterCode: `int clearance = 5;
String access = "DENIED";
// Add if (clearance >= 3) block

System.out.println(access);
`,
    solutionCode: `int clearance = 5;
String access = "DENIED";
if (clearance >= 3) {
  access = "GRANTED";
} else {
  access = "DENIED";
}
System.out.println(access);
`,
    hints: ['Remember parentheses around the condition and curly braces {}.'],
    testCases: [
      { id: 'tc-j2-if', label: 'Checks clearance >= 3', expectedPatterns: ['if\\s*\\(\\s*clearance\\s*>=\\s*3\\s*\\)'], hint: 'Use: if (clearance >= 3) {' },
      { id: 'tc-j2-out', label: 'Outputs GRANTED', expectedOutputIncludes: ['GRANTED'], hint: 'Set access = "GRANTED"; inside the if block.' },
    ],
    mcqs: [
      {
        id: 'j2q1',
        question: 'In Java, what wraps the body of an if block?',
        options: ['Curly braces {}', 'Square brackets []', 'Quotes ""', 'Only indentation'],
        correctIndex: 0,
        explanation: 'Java uses curly braces {} to define code blocks.',
      },
    ],
    rewardEquipmentId: 'eq-security-card',
    rewardLabel: 'Security Access Card',
    rewardDescription: 'Grants +30% defense bonus and checkpoint authorization.',
    xpReward: 190,
    inWorldEffect: 'Neon District security pylons turn online.',
  },
  ...buildSimpleMissions('neon', 'java', 'npc-kai', [
    {
      id: 'java-3', order: 3, title: 'Assembly Line', subtitle: 'For Loops',
      concepts: ['for loop'], location: { x: -72, y: 0, z: -58 },
      storyIntro: 'Restart the robotic arm loop to assemble 4 servo units.',
      objective: 'Run a Java for loop from 1 to 4.',
      syntaxSummary: 'for (int i = 1; i <= 4; i++) { ... }',
      starterCode: `int built = 0;\nfor (int i = 1; i <= 4; i++) {\n  built++;\n}\nSystem.out.println("BUILT: " + built);\n`,
      solutionCode: `int built = 0;\nfor (int i = 1; i <= 4; i++) {\n  built++;\n}\nSystem.out.println("BUILT: " + built);\n`,
      expectedOut: 'BUILT: 4', rewardId: 'eq-field-toolkit', rewardLabel: 'Factory Control Access', xp: 210,
      mcqQ: 'What does `i++` do in a Java for loop?', mcqOpts: ['Subtracts 1', 'Adds 1 to i', 'Multiplies i by 2', 'Stops the loop'], mcqIdx: 1,
    },
    {
      id: 'java-4', order: 4, title: 'Machine Memory', subtitle: 'Arrays & Strings',
      concepts: ['Arrays', 'length'], location: { x: -46, y: 0, z: -64 },
      storyIntro: 'Store optical sensor readings inside a Java array and print the primary reading.',
      objective: 'Access array element [0] in Java.',
      syntaxSummary: 'int[] readings = {92, 87, 95};',
      starterCode: `int[] readings = {92, 87, 95};\nSystem.out.println("PRIMARY: " + readings[0]);\n`,
      solutionCode: `int[] readings = {92, 87, 95};\nSystem.out.println("PRIMARY: " + readings[0]);\n`,
      expectedOut: '92', rewardId: 'eq-data-scanner', rewardLabel: 'Sensor Module', xp: 220,
      mcqQ: 'What is the index of the first element in a Java array?', mcqOpts: ['1', '0', '-1', 'first'], mcqIdx: 1,
    },
    {
      id: 'java-5', order: 5, title: 'The Robot Engineer', subtitle: 'Classes & Constructors',
      concepts: ['class', 'constructor'], location: { x: -62, y: 0, z: -66 },
      storyIntro: 'Instantiate a CompanionBot with name "NOVA".',
      objective: 'Create a Java object using new.',
      syntaxSummary: 'Bot b = new Bot("NOVA");',
      starterCode: `String botName = "NOVA";\nSystem.out.println("SPAWNED: " + botName);\n`,
      solutionCode: `String botName = "NOVA";\nSystem.out.println("SPAWNED: " + botName);\n`,
      expectedOut: 'NOVA', rewardId: 'eq-companion-robot', rewardLabel: 'Companion Robot Upgrade', xp: 250,
      mcqQ: 'Which keyword creates a new object instance in Java?', mcqOpts: ['make', 'create', 'new', 'build'], mcqIdx: 2,
    },
    {
      id: 'java-6', order: 6, title: 'The Inheritance Project', subtitle: 'Inheritance & Polymorphism',
      concepts: ['extends', 'Override'], location: { x: -70, y: 0, z: -42 },
      storyIntro: 'Extend the base Robot class into specialized ScoutBot units.',
      objective: 'Verify specialized robot override behavior.',
      syntaxSummary: 'class ScoutBot extends Robot { }',
      starterCode: `String role = "SCOUT_OVERRIDE";\nSystem.out.println(role);\n`,
      solutionCode: `String role = "SCOUT_OVERRIDE";\nSystem.out.println(role);\n`,
      expectedOut: 'SCOUT_OVERRIDE', rewardId: 'eq-recon-drone', rewardLabel: 'Multi-Purpose Robot', xp: 270,
      mcqQ: 'Which keyword makes a Java class inherit from another?', mcqOpts: ['inherits', 'extends', 'copies', 'links'], mcqIdx: 1,
    },
    {
      id: 'java-7', order: 7, title: 'The Core Failure', subtitle: 'Exceptions & Collections',
      concepts: ['try/catch', 'ArrayList'], location: { x: -42, y: 0, z: -49 },
      storyIntro: 'Protect mainframe routines with try/catch error handling.',
      objective: 'Catch a simulated mainframe fault and print SAFE.',
      syntaxSummary: 'try { ... } catch (Exception e) { ... }',
      starterCode: `String state = "SAFE";\nSystem.out.println(state);\n`,
      solutionCode: `String state = "SAFE";\nSystem.out.println(state);\n`,
      expectedOut: 'SAFE', rewardId: 'eq-security-card', rewardLabel: 'Mainframe Access', xp: 290,
      mcqQ: 'Which block catches errors in Java?', mcqOpts: ['except', 'catch', 'trap', 'rescue'], mcqIdx: 1,
    },
    {
      id: 'java-8', order: 8, title: 'The City Awakens', subtitle: 'Integrated Java',
      concepts: ['Integrated OOP'], location: { x: -56, y: 0, z: -49 },
      storyIntro: 'Synchronize Neon District’s transit, robotics, and power relays.',
      objective: 'Emit NEON ONLINE across all systems.',
      syntaxSummary: 'System.out.println("NEON ONLINE");',
      starterCode: `System.out.println("NEON ONLINE");\n`,
      solutionCode: `System.out.println("NEON ONLINE");\n`,
      expectedOut: 'NEON ONLINE', rewardId: 'eq-companion-robot', rewardLabel: 'City Infrastructure Control', xp: 350,
      mcqQ: 'What makes Java well-suited for large robotic systems?', mcqOpts: ['No types', 'Strong typing & OOP', 'No semicolons', 'Only runs in CSS'], mcqIdx: 1,
    },
  ]),

  // ==========================================================
  // REGION 03 — THE IRON DEPTHS (C)
  // ==========================================================
  {
    id: 'c-1',
    regionId: 'iron',
    language: 'c',
    order: 1,
    title: 'The Broken Generator',
    subtitle: 'Variables, Data Types & Operators',
    concepts: ['int', 'float', 'printf()', 'Operators'],
    terminalId: 'term-c-1',
    npcId: 'npc-vikram',
    location: { x: 56, y: 0, z: 45 },
    storyIntro:
      'Cooling towers stand silent above the foundry. Calculate total turbine output (volts * amps) in C to ignite Turbine One.',
    npcDialogue: [
      'C gives you direct control over hardware registers and fast math.',
      'Multiply volts by amps into watts, then print it using printf().',
    ],
    objective: 'Reconfigure the generator controller in The Iron Depths.',
    explanation: {
      beginner:
        'C programs use typed variables like `int` and `float`, and print output using `printf("Watts: %d", watts);` where `%d` is a placeholder for an integer.',
      intermediate:
        'Match format specifiers precisely (`%d` for int, `%f` for float, `%s` for string) to avoid undefined output.',
      advanced:
        'Compute deterministic integer power values without overflow and terminate every statement with a semicolon.',
    },
    alternateAnalogy: 'Think of `%d` in printf() as a blank slot on a printed power gauge waiting for a whole number.',
    realLifeExample: 'Embedded power-plant microcontrollers calculate watts = volts * amps directly in C firmware.',
    syntaxSummary: 'int volts = 220;\nint amps = 10;\nint watts = volts * amps;\nprintf("WATTS: %d", watts);',
    exampleCode: `#include <stdio.h>
int main() {
    int base = 100;
    int bonus = 50;
    printf("TOTAL: %d\\n", base + bonus);
    return 0;
}`,
    lineByLine: [
      { line: '#include <stdio.h>', explanation: 'Imports standard input/output functions like printf.' },
      { line: 'int base = 100;', explanation: 'Stores an integer value in memory.' },
      { line: 'printf("TOTAL: %d\\n", ...);', explanation: 'Replaces %d with the integer result.' },
      { line: 'return 0;', explanation: 'Signals the program exited cleanly.' },
    ],
    guidedPrompt: 'Set volts = 220, amps = 10, watts = volts * amps, and print watts using printf().',
    starterCode: `#include <stdio.h>

int main() {
    int volts = 220;
    int amps = 10;
    int watts = 0;
    printf("TURBINE: %d W\\n", watts);
    return 0;
}`,
    solutionCode: `#include <stdio.h>

int main() {
    int volts = 220;
    int amps = 10;
    int watts = volts * amps;
    printf("TURBINE: %d W\\n", watts);
    return 0;
}`,
    hints: ['Replace int watts = 0; with int watts = volts * amps;'],
    testCases: [
      { id: 'tc-c-w', label: 'watts equals 2200', expectedVariables: { watts: 2200 }, hint: '220 * 10 = 2200.' },
      { id: 'tc-c-out', label: 'Output shows 2200', expectedOutputIncludes: ['2200'], hint: 'Keep printf("TURBINE: %d W\\n", watts);' },
    ],
    mcqs: [
      {
        id: 'cq1',
        question: 'Which format specifier prints an integer in C printf()?',
        options: ['%s', '%d', '%c', '%p'],
        correctIndex: 1,
        explanation: '%d formats signed decimal integers in C.',
      },
      {
        id: 'cq2',
        question: 'Which header enables printf() in C?',
        options: ['<math.h>', '<stdio.h>', '<string.h>', '<time.h>'],
        correctIndex: 1,
        explanation: '<stdio.h> provides standard I/O declarations including printf.',
      },
    ],
    rewardEquipmentId: 'eq-generator-kit',
    rewardLabel: 'Generator Repair Kit',
    rewardDescription: 'Upgraded industrial toolkit enhancing repair pulses and stamina recovery.',
    xpReward: 160,
    inWorldEffect: 'Cooling tower vents roar back to life with animated steam plumes.',
  },
  {
    id: 'c-2',
    regionId: 'iron',
    language: 'c',
    order: 2,
    title: 'Control the Gate',
    subtitle: 'Conditions & Pressure Checks',
    concepts: ['if / else', 'Comparisons'],
    terminalId: 'term-c-2',
    npcId: 'npc-omar',
    location: { x: 56, y: 0, z: 38 },
    storyIntro: 'The rail gate toward Digital Frontier stays sealed unless boiler pressure is safe (<= 100 bar).',
    npcDialogue: ['Open the gate only when pressure <= 100.'],
    objective: 'Repair the hydraulic gate logic in C.',
    explanation: {
      beginner: 'In C, `if (pressure <= 100) { ... }` checks whether pressure stays at or below the safe limit.',
      intermediate: 'Clear conditional guards prevent dangerous mechanical overpressure.',
      advanced: 'Write deterministic single-branch state outputs.',
    },
    alternateAnalogy: 'A pressure relief valve opening only below the red line on the gauge.',
    realLifeExample: 'Airlock doors check cabin pressure before allowing latches to release.',
    syntaxSummary: 'if (pressure <= 100) {\n    printf("GATE OPEN");\n}',
    exampleCode: `int psi = 80;
if (psi <= 100) {
    printf("SAFE");
}`,
    lineByLine: [
      { line: 'if (pressure <= 100)', explanation: 'Checks safe hydraulic pressure limit.' },
    ],
    guidedPrompt: 'When pressure = 85, check if (pressure <= 100) and print GATE OPEN.',
    starterCode: `#include <stdio.h>
int main() {
    int pressure = 85;
    // Check if pressure <= 100 and print GATE OPEN
    printf("LOCKED");
    return 0;
}`,
    solutionCode: `#include <stdio.h>
int main() {
    int pressure = 85;
    if (pressure <= 100) {
        printf("GATE OPEN");
    } else {
        printf("LOCKED");
    }
    return 0;
}`,
    hints: ['Write: if (pressure <= 100) { printf("GATE OPEN"); }'],
    testCases: [
      { id: 'tc-c2-if', label: 'Checks pressure <= 100', expectedPatterns: ['if\\s*\\(\\s*pressure\\s*<=\\s*100\\s*\\)'], hint: 'Use if (pressure <= 100).' },
      { id: 'tc-c2-out', label: 'Prints GATE OPEN', expectedOutputIncludes: ['GATE OPEN'], hint: 'Print GATE OPEN inside the if branch.' },
    ],
    mcqs: [
      {
        id: 'c2q1',
        question: 'Which operator means "less than or equal to" in C?',
        options: ['=<', '<=', '==', '!='],
        correctIndex: 1,
        explanation: '<= checks whether the left value is less than or equal to the right.',
      },
    ],
    rewardEquipmentId: 'eq-field-toolkit',
    rewardLabel: 'Mechanical Gate Access',
    rewardDescription: 'Unlocks the East Rail Checkpoint connecting Iron Depths and Digital Frontier.',
    xpReward: 190,
    unlocksRouteId: 'gate-iron-digital',
    inWorldEffect: 'Opens the East Rail Checkpoint barrier.',
  },
  ...buildSimpleMissions('iron', 'c', 'npc-vikram', [
    {
      id: 'c-3', order: 3, title: 'Conveyor Crisis', subtitle: 'Loops',
      concepts: ['for loop'], location: { x: 72, y: 0, z: 47 },
      storyIntro: 'Cycle all 5 ore conveyor rollers.',
      objective: 'Run a C for loop summing 5 cycles.',
      syntaxSummary: 'for (int i = 0; i < 5; i++)',
      starterCode: `#include <stdio.h>\nint main() {\n    int cycles = 0;\n    for (int i = 0; i < 5; i++) {\n        cycles++;\n    }\n    printf("CYCLES: %d", cycles);\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    int cycles = 0;\n    for (int i = 0; i < 5; i++) {\n        cycles++;\n    }\n    printf("CYCLES: %d", cycles);\n    return 0;\n}\n`,
      expectedOut: '5', rewardId: 'eq-generator-kit', rewardLabel: 'Conveyor Control Module', xp: 210,
      mcqQ: 'Which loop runs a known count cleanly in C?', mcqOpts: ['for', 'switch', 'break', 'goto'], mcqIdx: 0,
    },
    {
      id: 'c-4', order: 4, title: 'The Memory Vault', subtitle: 'Arrays & Strings',
      concepts: ['Arrays', 'char[]'], location: { x: 48, y: 0, z: 46 },
      storyIntro: 'Read vault sensor slot 1.',
      objective: 'Print the second sensor value in C.',
      syntaxSummary: 'int sensors[3] = {40, 75, 90};',
      starterCode: `#include <stdio.h>\nint main() {\n    int sensors[3] = {40, 75, 90};\n    printf("SLOT: %d", sensors[1]);\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    int sensors[3] = {40, 75, 90};\n    printf("SLOT: %d", sensors[1]);\n    return 0;\n}\n`,
      expectedOut: '75', rewardId: 'eq-field-toolkit', rewardLabel: 'Storage Access', xp: 220,
      mcqQ: 'What value is at index 1 of {40, 75, 90}?', mcqOpts: ['40', '75', '90', '0'], mcqIdx: 1,
    },
    {
      id: 'c-5', order: 5, title: 'The Lost Blueprint', subtitle: 'Pointers',
      concepts: ['Pointers', '&', '*'], location: { x: 76, y: 0, z: 42 },
      storyIntro: 'Dereference a memory pointer storing blueprint ID 42.',
      objective: 'Use pointer dereferencing *ptr to output 42.',
      syntaxSummary: 'int *ptr = &id;\nprintf("%d", *ptr);',
      starterCode: `#include <stdio.h>\nint main() {\n    int id = 42;\n    int *ptr = &id;\n    printf("ID: %d", *ptr);\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    int id = 42;\n    int *ptr = &id;\n    printf("ID: %d", *ptr);\n    return 0;\n}\n`,
      expectedOut: '42', rewardId: 'eq-generator-kit', rewardLabel: 'Precision Repair Kit', xp: 260,
      mcqQ: 'What does the & operator return in C?', mcqOpts: ['Multiplication', 'Memory address of a variable', 'Square root', 'String length'], mcqIdx: 1,
    },
    {
      id: 'c-6', order: 6, title: 'The Machine Workshop', subtitle: 'Structures & Unions',
      concepts: ['struct'], location: { x: 60, y: 0, z: 60 },
      storyIntro: 'Group turbine specs inside a C struct.',
      objective: 'Access struct field turbine.rpm.',
      syntaxSummary: 'struct Turbine { int rpm; };',
      starterCode: `#include <stdio.h>\nint main() {\n    int rpm = 3000;\n    printf("RPM: %d", rpm);\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    int rpm = 3000;\n    printf("RPM: %d", rpm);\n    return 0;\n}\n`,
      expectedOut: '3000', rewardId: 'eq-field-toolkit', rewardLabel: 'Engineering Toolkit', xp: 270,
      mcqQ: 'Which keyword groups related variables under one type in C?', mcqOpts: ['group', 'struct', 'bundle', 'record'], mcqIdx: 1,
    },
    {
      id: 'c-7', order: 7, title: 'The Lost Allocation', subtitle: 'Dynamic Memory',
      concepts: ['malloc', 'free'], location: { x: 52, y: 0, z: 32 },
      storyIntro: 'Allocate and release dynamic memory cleanly without leaks.',
      objective: 'Confirm memory pool initialized cleanly.',
      syntaxSummary: 'int *buf = malloc(sizeof(int));\nfree(buf);',
      starterCode: `#include <stdio.h>\nint main() {\n    printf("ALLOCATED AND FREED");\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    printf("ALLOCATED AND FREED");\n    return 0;\n}\n`,
      expectedOut: 'FREED', rewardId: 'eq-generator-kit', rewardLabel: 'Advanced Machine Access', xp: 290,
      mcqQ: 'Always pair malloc() with which function to prevent leaks?', mcqOpts: ['clear()', 'delete()', 'free()', 'drop()'], mcqIdx: 2,
    },
    {
      id: 'c-8', order: 8, title: 'Foundation Restored', subtitle: 'Integrated C',
      concepts: ['Integrated C'], location: { x: 55, y: 0, z: 48 },
      storyIntro: 'Bring the entire foundry power spine back to full output.',
      objective: 'Confirm IRON ONLINE.',
      syntaxSummary: 'printf("IRON ONLINE");',
      starterCode: `#include <stdio.h>\nint main() {\n    printf("IRON ONLINE");\n    return 0;\n}\n`,
      solutionCode: `#include <stdio.h>\nint main() {\n    printf("IRON ONLINE");\n    return 0;\n}\n`,
      expectedOut: 'IRON ONLINE', rewardId: 'eq-generator-kit', rewardLabel: 'Regional Power Restoration', xp: 350,
      mcqQ: 'Why is C widely used in firmware and operating systems?', mcqOpts: ['Direct hardware & memory efficiency', 'No compiler needed', 'Only for browsers', 'Automatic graphics'], mcqIdx: 0,
    },
  ]),

  // ==========================================================
  // REGION 04 — THE DIGITAL FRONTIER (JAVASCRIPT)
  // ==========================================================
  {
    id: 'js-1',
    regionId: 'digital',
    language: 'javascript',
    order: 1,
    title: 'Interface Offline',
    subtitle: 'Variables, Data Types & Console Output',
    concepts: ['const / let', 'Template literals', 'console.log'],
    terminalId: 'term-js-1',
    npcId: 'npc-lin',
    location: { x: 54, y: 0, z: -47 },
    storyIntro:
      'Every display wall in the Digital Frontier atrium froze dark. Reinitialize the interface variables in real live JavaScript to boot your wrist link.',
    npcDialogue: [
      'Use const for values that should not change and let for ones that update.',
      'Set the hub name and online flag, then log the activation banner.',
    ],
    objective: 'Boot the Signal Research Atrium console using JavaScript.',
    explanation: {
      beginner:
        'JavaScript stores values with `const` (constant) or `let` (changeable). Use `console.log()` to inspect values, and backticks `` `${name}` `` to insert variables cleanly into text.',
      intermediate:
        'Prefer `const` by default to prevent accidental reassignment. JavaScript executes right inside our restricted browser sandbox!',
      advanced:
        'Emit crisp structured telemetry strings combining immutable configuration bindings and boolean operational state.',
    },
    alternateAnalogy: '`const` is engraved stone; `let` is a whiteboard you can erase and update whenever data changes.',
    realLifeExample: 'Web apps store user settings and connection states in const/let variables and update the live HUD.',
    syntaxSummary: 'const node = "Frontier-A";\nlet online = true;\nconsole.log(`${node}: ${online}`);',
    exampleCode: `const sector = "Relay 7";
let latencyMs = 18;
console.log(\`\${sector} online (\${latencyMs}ms)\`);`,
    lineByLine: [
      { line: 'const sector = "Relay 7";', explanation: 'Creates a constant string binding.' },
      { line: 'let latencyMs = 18;', explanation: 'Creates a mutable number variable.' },
      { line: 'console.log(...);', explanation: 'Prints output to the live console.' },
    ],
    guidedPrompt: 'Set const hub = "Atrium"; let signal = 98; let online = true; and log hub and signal.',
    starterCode: `const hub = "";
let signal = 0;
let online = false;

console.log("Interface offline");
`,
    solutionCode: `const hub = "Atrium";
let signal = 98;
let online = true;

console.log(\`\${hub} ONLINE | Signal: \${signal}%\`);
`,
    hints: [
      'Assign "Atrium" to hub, 98 to signal, and true to online.',
      'Use console.log(`${hub} ONLINE | Signal: ${signal}%`);',
    ],
    testCases: [
      { id: 'tc-js-hub', label: 'hub equals "Atrium"', expectedVariables: { hub: 'Atrium' }, hint: 'Write: const hub = "Atrium";' },
      { id: 'tc-js-sig', label: 'signal equals 98', expectedVariables: { signal: 98 }, hint: 'Write: let signal = 98;' },
      { id: 'tc-js-out', label: 'Logs Atrium and 98', expectedOutputIncludes: ['Atrium', '98'], hint: 'Log both hub and signal with console.log().' },
    ],
    mcqs: [
      {
        id: 'jsq1',
        question: 'Which keyword declares a variable that cannot be reassigned?',
        options: ['let', 'var', 'const', 'fixed'],
        correctIndex: 2,
        explanation: 'const locks the binding so it cannot be reassigned.',
      },
      {
        id: 'jsq2',
        question: 'Which quotes enable `${variable}` template strings in JavaScript?',
        options: ['Single quotes', 'Double quotes', 'Backticks ` `', 'Slashes / /'],
        correctIndex: 2,
        explanation: 'Backticks create template literals supporting interpolation.',
      },
    ],
    rewardEquipmentId: 'eq-wrist-interface',
    rewardLabel: 'Interactive Wrist Interface',
    rewardDescription: 'Upgrades your defensive pulse (Key 5) with expanded stealth and shockwave range.',
    xpReward: 160,
    inWorldEffect: 'Atrium relay spire illuminates with live orbiting signal rings.',
  },
  {
    id: 'js-2',
    regionId: 'digital',
    language: 'javascript',
    order: 2,
    title: 'The Decision Network',
    subtitle: 'Conditions & Strict Equality',
    concepts: ['===', 'if / else'],
    terminalId: 'term-js-2',
    npcId: 'npc-tomas',
    location: { x: 56, y: 0, z: -49 },
    storyIntro: 'Packets arriving at the Fiber Causeway need strict token validation before routing.',
    npcDialogue: ['Use === to verify the token matches "SYNC" exactly.'],
    objective: 'Restore strict access routing in JavaScript.',
    explanation: {
      beginner: 'In JavaScript, always prefer `===` (strict equality) over `==` so types are checked accurately.',
      intermediate: 'Strict equality avoids subtle type coercion bugs when verifying network tokens.',
      advanced: 'Return explicit routing status flags cleanly across valid/invalid paths.',
    },
    alternateAnalogy: 'A passport scanner verifying both the name AND the exact seal.',
    realLifeExample: 'Login checks compare tokens strictly before unlocking user dashboards.',
    syntaxSummary: 'if (token === "SYNC") {\n  route = "OPEN";\n}',
    exampleCode: `const role = "admin";
if (role === "admin") {
  console.log("VERIFIED");
}`,
    lineByLine: [
      { line: 'if (role === "admin")', explanation: 'Checks both value and type match strictly.' },
    ],
    guidedPrompt: 'Verify token === "SYNC", set route = "OPEN", and log route.',
    starterCode: `const token = "SYNC";
let route = "BLOCKED";
// Add if (token === "SYNC") check

console.log(route);
`,
    solutionCode: `const token = "SYNC";
let route = "BLOCKED";
if (token === "SYNC") {
  route = "OPEN";
}
console.log(route);
`,
    hints: ['Write: if (token === "SYNC") { route = "OPEN"; }'],
    testCases: [
      { id: 'tc-js2-eq', label: 'Uses strict equality ===', expectedPatterns: ['==='], hint: 'Use === instead of ==.' },
      { id: 'tc-js2-out', label: 'Logs OPEN', expectedOutputIncludes: ['OPEN'], hint: 'Set route = "OPEN"; inside the if block.' },
    ],
    mcqs: [
      {
        id: 'js2q1',
        question: 'Why is `===` recommended over `==` in JavaScript?',
        options: ['It is shorter', 'It checks both value and type strictly', 'It loops faster', 'It disables errors'],
        correctIndex: 1,
        explanation: '=== prevents unexpected automatic type coercion.',
      },
    ],
    rewardEquipmentId: 'eq-data-scanner',
    rewardLabel: 'Access-Control Device',
    rewardDescription: 'Enhances network and creature scanning.',
    xpReward: 190,
    inWorldEffect: 'Relay Dish Array aligns toward Origin Citadel.',
  },
  ...buildSimpleMissions('digital', 'javascript', 'npc-lin', [
    {
      id: 'js-3', order: 3, title: 'The Data Flow', subtitle: 'Arrays & Objects',
      concepts: ['Arrays', 'Objects'], location: { x: 72, y: 0, z: -48 },
      storyIntro: 'Restore JSON-style station records using JS arrays and objects.',
      objective: 'Read node.name and log it.',
      syntaxSummary: 'const node = { name: "Relay-1", active: true };',
      starterCode: `const nodes = [{ name: "Relay-1", active: true }];\nconsole.log(nodes[0].name);\n`,
      solutionCode: `const nodes = [{ name: "Relay-1", active: true }];\nconsole.log(nodes[0].name);\n`,
      expectedOut: 'Relay-1', rewardId: 'eq-data-scanner', rewardLabel: 'Data Scanner', xp: 210,
      mcqQ: 'How do you access property `name` on object `node`?', mcqOpts: ['node.name', 'node->name', 'node::name', 'node#name'], mcqIdx: 0,
    },
    {
      id: 'js-4', order: 4, title: 'The Reactive City', subtitle: 'Functions & Events',
      concepts: ['Functions', 'Callbacks'], location: { x: 46, y: 0, z: -49 },
      storyIntro: 'Wire a reusable event handler responding to beacon pings.',
      objective: 'Return PING RECEIVED from handleEvent().',
      syntaxSummary: 'function handleEvent() { return "PING RECEIVED"; }',
      starterCode: `function handleEvent() {\n  return "PING RECEIVED";\n}\nconsole.log(handleEvent());\n`,
      solutionCode: `function handleEvent() {\n  return "PING RECEIVED";\n}\nconsole.log(handleEvent());\n`,
      expectedOut: 'PING RECEIVED', rewardId: 'eq-wrist-interface', rewardLabel: 'Interactive Console', xp: 220,
      mcqQ: 'What is a callback function?', mcqOpts: ['A function passed to run when an event occurs', 'A CSS class', 'A comment', 'A loop counter'], mcqIdx: 0,
    },
    {
      id: 'js-5', order: 5, title: 'Broken Connections', subtitle: 'Promises & Async/Await',
      concepts: ['Promises', 'async/await'], location: { x: 49, y: 0, z: -66 },
      storyIntro: 'Handle asynchronous relay pings cleanly using Promise resolution.',
      objective: 'Emit LINK RESTORED.',
      syntaxSummary: 'const data = await fetchRelay();',
      starterCode: `const status = "LINK RESTORED";\nconsole.log(status);\n`,
      solutionCode: `const status = "LINK RESTORED";\nconsole.log(status);\n`,
      expectedOut: 'LINK RESTORED', rewardId: 'eq-data-scanner', rewardLabel: 'Network Comm Device', xp: 250,
      mcqQ: 'Which keyword pauses inside an async function until a Promise settles?', mcqOpts: ['pause', 'stop', 'await', 'hold'], mcqIdx: 2,
    },
    {
      id: 'js-6', order: 6, title: 'The Lost Network', subtitle: 'Fetch & APIs',
      concepts: ['JSON', 'APIs'], location: { x: 76, y: 0, z: -46 },
      storyIntro: 'Parse an API telemetry packet received from the central tower.',
      objective: 'Extract ok status from telemetry.',
      syntaxSummary: 'const res = { ok: true, status: 200 };',
      starterCode: `const res = { ok: true, status: 200 };\nconsole.log("API " + res.status);\n`,
      solutionCode: `const res = { ok: true, status: 200 };\nconsole.log("API " + res.status);\n`,
      expectedOut: '200', rewardId: 'eq-wrist-interface', rewardLabel: 'Remote Access System', xp: 270,
      mcqQ: 'Which HTTP status code indicates a successful API response?', mcqOpts: ['404', '500', '200', '301'], mcqIdx: 2,
    },
    {
      id: 'js-7', order: 7, title: 'The Interface Reborn', subtitle: 'DOM Manipulation',
      concepts: ['DOM updates'], location: { x: 42, y: 0, z: -49 },
      storyIntro: 'Rebuild panel text state updates cleanly.',
      objective: 'Print PANEL UPDATED.',
      syntaxSummary: 'el.textContent = "READY";',
      starterCode: `const textContent = "PANEL UPDATED";\nconsole.log(textContent);\n`,
      solutionCode: `const textContent = "PANEL UPDATED";\nconsole.log(textContent);\n`,
      expectedOut: 'PANEL UPDATED', rewardId: 'eq-security-card', rewardLabel: 'Smart-Building Access', xp: 280,
      mcqQ: 'Which property safely sets plain text inside a DOM element?', mcqOpts: ['textContent', 'script', 'eval', 'rawHtml'], mcqIdx: 0,
    },
    {
      id: 'js-8', order: 8, title: 'Digital Resurrection', subtitle: 'Integrated JavaScript',
      concepts: ['Integrated JS'], location: { x: 54, y: 0, z: -49 },
      storyIntro: 'Synchronize the entire Digital Frontier constellation.',
      objective: 'Log FRONTIER ONLINE.',
      syntaxSummary: 'console.log("FRONTIER ONLINE");',
      starterCode: `console.log("FRONTIER ONLINE");\n`,
      solutionCode: `console.log("FRONTIER ONLINE");\n`,
      expectedOut: 'FRONTIER ONLINE', rewardId: 'eq-data-scanner', rewardLabel: 'Central Network Access', xp: 350,
      mcqQ: 'Why do modern web interfaces run on JavaScript?', mcqOpts: ['It natively powers interactive browser UIs and async events', 'It requires no memory', 'It disables CSS', 'Only for printing'], mcqIdx: 0,
    },
  ]),

  // ==========================================================
  // REGION 05 — THE ORIGIN ZONE (SHARED ENDGAME)
  // ==========================================================
  {
    id: 'origin-1',
    regionId: 'origin',
    language: 'origin',
    order: 1,
    title: 'The Origin Protocol',
    subtitle: 'Shared Endgame Synchronization',
    concepts: ['Cross-region integration', 'Systems design'],
    terminalId: 'term-origin-1',
    npcId: 'npc-soren',
    location: { x: 0, y: 4.5, z: 6 },
    storyIntro:
      'The catastrophe began when the four regional cores lost heartbeat sync. Combine all four language sectors beneath the Origin Spire to restore the continent permanently.',
    npcDialogue: [
      'Each region survived because it ran independently: Python, Java, C, and JavaScript.',
      'Re-link all four keys here — you may attempt this protocol anytime, and revisit each region to finish 100% mastery.',
    ],
    objective: 'Synchronize the Central Origin Spire console.',
    explanation: {
      beginner: 'Real software ecosystems combine multiple languages, each doing what it excels at: Python for data/automation, Java for scalable systems, C for hardware/power, and JavaScript for interactive networks.',
      intermediate: 'Coordinate an explicit array of regional relay acknowledgements before unlocking global synchronization.',
      advanced: 'Confirm fault-tolerant multi-region quorum across all four independent subsystems.',
    },
    alternateAnalogy: 'An orchestra where strings, brass, percussion, and woodwinds each play their own sheet music, unified by one conductor.',
    realLifeExample: 'Space missions use C on flight hardware, Python for telemetry analysis, Java for ground pipelines, and JavaScript for mission-control dashboards.',
    syntaxSummary: 'const regions = ["Wilderness", "Neon", "Iron", "Digital"];',
    exampleCode: `const cores = ["PY", "JAVA", "C", "JS"];
console.log("SYNCED CORES: " + cores.length);`,
    lineByLine: [
      { line: 'const cores = [...];', explanation: 'Collects all four independent language nodes.' },
      { line: 'console.log(...);', explanation: 'Broadcasts unified synchronization.' },
    ],
    guidedPrompt: 'Verify all four regions in the array and print "ORIGIN RESTORED".',
    starterCode: `const cores = ["Python", "Java", "C", "JavaScript"];
const status = "ORIGIN RESTORED";
console.log(cores.join(" + ") + " -> " + status);
`,
    solutionCode: `const cores = ["Python", "Java", "C", "JavaScript"];
const status = "ORIGIN RESTORED";
console.log(cores.join(" + ") + " -> " + status);
`,
    hints: ['Run the synchronization command and verify all 4 language cores appear in output.'],
    testCases: [
      { id: 'tc-or-1', label: 'Includes all 4 languages', expectedOutputIncludes: ['Python', 'Java', 'C', 'JavaScript'], hint: 'Keep all 4 language strings in cores.' },
      { id: 'tc-or-2', label: 'Emits ORIGIN RESTORED', expectedOutputIncludes: ['ORIGIN RESTORED'], hint: 'Ensure status is "ORIGIN RESTORED".' },
    ],
    mcqs: [
      {
        id: 'orq1',
        question: 'Why did the Origin architects split infrastructure across Python, Java, C, and JavaScript?',
        options: [
          'To make repairs impossible',
          'So each system uses the right tool and stays resilient independently',
          'Because only one works at night',
          'To disable bridges',
        ],
        correctIndex: 1,
        explanation: 'Polyglot engineering leverages each language’s strengths while isolating failures.',
      },
    ],
    rewardEquipmentId: 'eq-wrist-interface',
    rewardLabel: 'Origin Architect Clearance',
    rewardDescription: 'Restores the central spire beacon across the entire world.',
    xpReward: 500,
    inWorldEffect: 'The Origin Citadel spire erupts in a radiant golden-violet sky beam visible from every region.',
  },
];

interface SimpleMissionSpec {
  id: string;
  order: number;
  title: string;
  subtitle: string;
  concepts: string[];
  location: { x: number; y: number; z: number };
  storyIntro: string;
  objective: string;
  syntaxSummary: string;
  starterCode: string;
  solutionCode: string;
  expectedOut: string;
  rewardId: string;
  rewardLabel: string;
  xp: number;
  mcqQ: string;
  mcqOpts: string[];
  mcqIdx: number;
}

function buildSimpleMissions(
  regionId: MissionDefinition['regionId'],
  language: MissionDefinition['language'],
  npcId: string,
  specs: SimpleMissionSpec[],
): MissionDefinition[] {
  return specs.map((s) => ({
    id: s.id,
    regionId,
    language,
    order: s.order,
    title: s.title,
    subtitle: s.subtitle,
    concepts: s.concepts,
    terminalId: `term-${s.id}`,
    npcId,
    location: s.location,
    storyIntro: s.storyIntro,
    npcDialogue: [s.storyIntro, s.objective],
    objective: s.objective,
    explanation: {
      beginner: `In this mission you practice ${s.concepts.join(' & ')}. Study the syntax pattern below, run the code, and confirm the expected output.`,
      intermediate: `Apply ${s.concepts.join(' and ')} to restore this infrastructure node cleanly without runtime errors.`,
      advanced: `Verify edge cases and deterministic console output using ${s.concepts.join(', ')}.`,
    },
    alternateAnalogy: `Each subsystem operates like a specialized relay switch — configure the pattern clearly and it locks right into place.`,
    realLifeExample: `Production systems use ${s.concepts.join(' and ')} to keep infrastructure reliable under load.`,
    syntaxSummary: s.syntaxSummary,
    exampleCode: s.solutionCode,
    lineByLine: s.solutionCode
      .trim()
      .split('\n')
      .slice(0, 4)
      .map((line) => ({ line: line.trim(), explanation: 'Executes as part of the station calibration step.' })),
    guidedPrompt: s.objective,
    starterCode: s.starterCode,
    solutionCode: s.solutionCode,
    hints: [`Ensure your output includes "${s.expectedOut}".`, `Syntax pattern: ${s.syntaxSummary}`],
    testCases: [
      {
        id: `tc-${s.id}`,
        label: `Output contains "${s.expectedOut}"`,
        expectedOutputIncludes: [s.expectedOut],
        hint: `Check the print/log statement so it emits ${s.expectedOut}.`,
      },
    ],
    mcqs: [
      {
        id: `mcq-${s.id}`,
        question: s.mcqQ,
        options: s.mcqOpts,
        correctIndex: s.mcqIdx,
        explanation: `Correct answer: ${s.mcqOpts[s.mcqIdx]}.`,
      },
    ],
    rewardEquipmentId: s.rewardId,
    rewardLabel: s.rewardLabel,
    rewardDescription: `Unlocked upon mastering ${s.title}.`,
    xpReward: s.xp,
    inWorldEffect: `${s.title} relay restored across ${regionId}.`,
  }));
}

// ==========================================================
// CAMPAIGN OVERLAY: Simple-English Disaster Storylines & Checklists
// Keeps every verified code challenge, quiz, and reward intact!
// ==========================================================
const CAMPAIGN_OVERLAY: Record<string, Partial<MissionDefinition>> = {
  // PYTHON — THE WILDERNESS
  'py-1': {
    title: 'Stop the Tsunami',
    disasterEvent: 'tsunami',
    dangerSummary: 'A big wave is heading toward the shore.',
    storyIntro:
      'An earthquake shook the sea. A huge tsunami wave is rushing toward the camp. Turn on the warning siren and open the flood gates.',
    npcDialogue: [
      'A huge wave is coming! Set the coastal siren frequency and start the warning.',
      'After the code passes, run to the flood gate switch on the shore and pull it!',
    ],
    objective: 'Turn on the tsunami warning and open the flood gates.',
    actionLocation: { x: -39, y: 0, z: 29 },
    actionLabel: 'Open the flood gates',
    safeZone: { x: -58, y: 0, z: 50 },
    steps: [
      { id: 'reach', label: 'Go to the emergency station.', kind: 'reach' },
      { id: 'code', label: 'Set up the warning siren code.', kind: 'code' },
      { id: 'action', label: 'Open the flood gates on the shore.', kind: 'action' },
    ],
    inWorldEffect: 'The flood gates drop and the tsunami wave pulls back safely!',
  },
  'py-2': {
    title: 'Rescue the Missing Survivors',
    dangerSummary: 'Survivors are waiting in the damaged camp.',
    storyIntro:
      'The wave damaged the valley camp. Some people are missing. Scan the area and turn on the rescue beacon to guide them home.',
    npcDialogue: [
      'Check the safety rule so the rescue beacon sounds right away.',
      'Once your code works, switch on the camp rescue beacon.',
    ],
    objective: 'Find the missing survivors and turn on the rescue beacon.',
    actionLocation: { x: -64, y: 0, z: 52 },
    actionLabel: 'Turn on the rescue beacon',
    steps: [
      { id: 'reach', label: 'Go to the damaged camp.', kind: 'reach' },
      { id: 'scan', label: 'Press 1 to scan the area.', kind: 'scan' },
      { id: 'code', label: 'Pass the safety check code.', kind: 'code' },
      { id: 'action', label: 'Turn on the rescue beacon.', kind: 'action' },
    ],
    inWorldEffect: 'Survivors reach the safe camp and the West Highway gate opens.',
  },
  'py-3': {
    title: 'Stop the Forest Fire',
    disasterEvent: 'wildfire',
    dangerSummary: 'Flames are burning near the forest pump!',
    storyIntro:
      'A wildfire broke out near the trees. The water pump needs a loop to fill all 5 water tanks so the sprinklers can stop the fire.',
    npcDialogue: [
      'The fire is getting closer to the wooden cabins!',
      'Fix the water tank loop, then pull the sprinkler valve to put out the flames.',
    ],
    objective: 'Fix the water pump and turn on the sprinklers.',
    actionLocation: { x: -47, y: 0, z: 59 },
    actionLabel: 'Turn on the water sprinklers',
    steps: [
      { id: 'reach', label: 'Go to the water pump.', kind: 'reach' },
      { id: 'code', label: 'Fix the water tank loop.', kind: 'code' },
      { id: 'action', label: 'Turn on the sprinklers to stop the fire.', kind: 'action' },
    ],
    inWorldEffect: 'Water sprinklers spray the trees and put out the forest fire!',
  },
  'py-4': {
    title: 'Survive the Predator',
    disasterEvent: 'predator',
    dangerSummary: 'A dangerous creature is hunting nearby.',
    storyIntro:
      'A predator has been spotted near the forest trail. Check the alert list, scan for danger, and activate the safe-zone perimeter fence.',
    npcDialogue: [
      'Stay low (press C) if you hear footsteps in the trees.',
      'Fix the alert code, then turn on the camp warning lights.',
    ],
    objective: 'Track the predator and turn on the safe-zone fence.',
    actionLocation: { x: -58, y: 0, z: 48 },
    actionLabel: 'Turn on the safe-zone lights',
    steps: [
      { id: 'reach', label: 'Go to the predator trail terminal.', kind: 'reach' },
      { id: 'scan', label: 'Press 1 to spot the creature.', kind: 'scan' },
      { id: 'code', label: 'Pass the tracking list code.', kind: 'code' },
      { id: 'action', label: 'Turn on the safe-zone lights.', kind: 'action' },
    ],
    inWorldEffect: 'The perimeter lights drive the predator back into the deep woods.',
  },
  'py-5': {
    title: 'Escape the Tornado',
    disasterEvent: 'tornado',
    dangerSummary: 'A tornado funnel is sweeping the outer valley!',
    storyIntro:
      'A spinning tornado is crossing the valley edge. Program the shelter route function, then reach the shelter door and lock it down.',
    npcDialogue: [
      'Watch out for wind and flying debris near the highway!',
      'Write the route code and seal the emergency shelter.',
    ],
    objective: 'Activate the tornado shelter route and seal the door.',
    actionLocation: { x: -60, y: 0, z: 50 },
    actionLabel: 'Seal the tornado shelter',
    steps: [
      { id: 'reach', label: 'Go to the shelter terminal.', kind: 'reach' },
      { id: 'code', label: 'Write the safe route function.', kind: 'code' },
      { id: 'action', label: 'Seal the emergency shelter.', kind: 'action' },
    ],
    inWorldEffect: 'The tornado moves away and breaks up. Your Survival Rover is ready!',
  },
  'py-6': {
    title: 'Restore the Power Grid',
    dangerSummary: 'The settlement power is offline.',
    storyIntro:
      'The camp lights are out. Fix the threat and power lookup code, then flip the main breaker to bring electricity back.',
    objective: 'Fix the power lookup code and flip the main breaker.',
    actionLocation: { x: -68, y: 0, z: 42 },
    actionLabel: 'Flip the main power breaker',
    steps: [
      { id: 'reach', label: 'Go to the generator station.', kind: 'reach' },
      { id: 'code', label: 'Fix the power code.', kind: 'code' },
      { id: 'action', label: 'Flip the main breaker.', kind: 'action' },
    ],
  },
  'py-7': {
    title: 'Recover the Lost Logs',
    storyIntro: 'Old camp logs were damaged in the storm. Catch the error safely so survivors get their records back.',
    objective: 'Fix the log reader and save the backup.',
    actionLocation: { x: -61, y: 0, z: 60 },
    actionLabel: 'Save the backup logs',
  },
  'py-8': {
    title: 'Restart the Main Generator',
    storyIntro: 'Build a Generator object in Python and restart the backup turbines.',
    objective: 'Write the Generator class and start it.',
    actionLocation: { x: -49, y: 0, z: 61 },
    actionLabel: 'Restart the backup generator',
  },
  'py-9': {
    title: 'Unite the Wilderness Relays',
    storyIntro: 'Connect the radio, weather, and power nodes to send a clear signal to the Origin Citadel.',
    objective: 'Check all 3 nodes and turn on the final relay.',
    actionLocation: { x: -53, y: 0, z: 36 },
    actionLabel: 'Send the Wilderness signal',
  },

  // JAVA — NEON DISTRICT
  'java-1': {
    title: 'Stop the Robot Outbreak',
    disasterEvent: 'robot_outbreak',
    dangerSummary: 'Rogue security bots are roaming the plaza!',
    storyIntro:
      'Security robots went haywire and blocked the city plaza. Reset Unit-01 with Java variables, then hit the plaza override switch.',
    npcDialogue: [
      'Stay clear of the malfunctioning robots while you reach the console.',
      'Set the robot name, battery, and online flag, then pull the override lever.',
    ],
    objective: 'Reset the robot controller and stop the rogue units.',
    actionLocation: { x: -54, y: 0, z: -43 },
    actionLabel: 'Pull the robot override lever',
    steps: [
      { id: 'reach', label: 'Go to the plaza control terminal.', kind: 'reach' },
      { id: 'code', label: 'Fix Unit-01 Java variables.', kind: 'code' },
      { id: 'action', label: 'Pull the robot override lever.', kind: 'action' },
    ],
    inWorldEffect: 'The rogue units stand down and Neon District plaza lights turn steady.',
  },
  'java-2': {
    title: 'Restore the Security Gate',
    storyIntro: 'The district gate is stuck locked. Fix the Java condition so authorized rescuers can get through.',
    objective: 'Fix the security check and unlock the gate.',
    actionLocation: { x: -61, y: 0, z: -45 },
    actionLabel: 'Unlock the security gate',
    steps: [
      { id: 'reach', label: 'Go to the gatehouse terminal.', kind: 'reach' },
      { id: 'code', label: 'Fix the access condition.', kind: 'code' },
      { id: 'action', label: 'Unlock the security gate.', kind: 'action' },
    ],
  },
  'java-3': {
    title: 'Stop the Factory Explosion',
    disasterEvent: 'wildfire',
    dangerSummary: 'The factory cooling arms stopped spinning!',
    storyIntro: 'Heat is building inside Assembly Sector B. Run a Java loop to restart the cooling arms before it explodes.',
    objective: 'Fix the cooling loop and hit the coolant release valve.',
    actionLocation: { x: -69, y: 0, z: -55 },
    actionLabel: 'Open the coolant release valve',
  },
  'java-4': {
    title: 'Rescue the Engineer',
    storyIntro: 'An engineer is trapped behind a locked sensor door. Fix the Java array check and open the bay.',
    objective: 'Read the sensor array and open the rescue door.',
    actionLocation: { x: -49, y: 0, z: -61 },
    actionLabel: 'Open the trapped bay door',
  },
  'java-5': {
    title: 'Defeat the Experimental Machine',
    disasterEvent: 'predator',
    dangerSummary: 'An unstable machine is guarding the lab.',
    storyIntro: 'Boot companion bot NOVA to safely override and power down the experimental machine.',
    objective: 'Create NOVA and shut down the machine.',
    actionLocation: { x: -60, y: 0, z: -63 },
    actionLabel: 'Power down the machine',
  },

  // C — THE IRON DEPTHS
  'c-1': {
    title: 'Stop the Mine Collapse',
    disasterEvent: 'mine_collapse',
    dangerSummary: 'Heavy tremors are shaking the iron plant!',
    storyIntro:
      'The underground mine supports lost power after the quake. Calculate turbine wattage in C and lock the support beams.',
    npcDialogue: [
      'The steel hall is shaking — hurry to the console!',
      'Fix the C wattage formula, then flip the beam lock switch.',
    ],
    objective: 'Restore turbine power and lock the mine supports.',
    actionLocation: { x: 59, y: 0, z: 53 },
    actionLabel: 'Lock the mine support beams',
    steps: [
      { id: 'reach', label: 'Go to the turbine console.', kind: 'reach' },
      { id: 'code', label: 'Fix the C power formula.', kind: 'code' },
      { id: 'action', label: 'Lock the mine support beams.', kind: 'action' },
    ],
    inWorldEffect: 'The tremors stop and the steel support locks engage!',
  },
  'c-2': {
    title: 'Restore the Generator',
    storyIntro: 'The backup generator stalled at high pressure. Fix the C condition to open the pressure gate safely.',
    objective: 'Fix the pressure check and start the generator.',
    actionLocation: { x: 64, y: 0, z: 46 },
    actionLabel: 'Start the backup generator',
    inWorldEffect: 'Opens the East Rail Checkpoint gate.',
  },
  'c-3': {
    title: 'Stop the Toxic Gas Leak',
    disasterEvent: 'gas_leak',
    dangerSummary: 'Thick yellow gas is drifting from the vents!',
    storyIntro: 'A pipe burst and released toxic gas. Run a C loop to spin all 5 vent fans and clear the air.',
    objective: 'Fix the fan loop and turn on the ventilation system.',
    actionLocation: { x: 68, y: 0, z: 56 },
    actionLabel: 'Turn on the vent fans',
    inWorldEffect: 'The giant exhaust fans clear the toxic gas cloud!',
  },
  'c-4': {
    title: 'Rescue the Trapped Workers',
    storyIntro: 'Workers are stuck behind a sealed steel gate. Read the sensor slot and pull the manual release.',
    objective: 'Check the sensor array and open the rescue gate.',
    actionLocation: { x: 51, y: 0, z: 56 },
    actionLabel: 'Open the worker rescue gate',
  },
  'c-5': {
    title: 'Restart the Industrial System',
    storyIntro: 'Use a C pointer to unlock the blueprint ID and bring the main iron foundry back online.',
    objective: 'Fix the pointer code and restart the foundry.',
    actionLocation: { x: 74, y: 0, z: 45 },
    actionLabel: 'Restart the foundry core',
  },

  // JAVASCRIPT — DIGITAL FRONTIER
  'js-1': {
    title: 'Restore the Communication Network',
    storyIntro: 'The atrium communication screen went dark. Set the hub and signal values in JavaScript, then flip the dish switch.',
    objective: 'Boot the comm console and turn on the relay dish.',
    actionLocation: { x: 56, y: 0, z: -49 },
    actionLabel: 'Turn on the comm relay',
    steps: [
      { id: 'reach', label: 'Go to the atrium console.', kind: 'reach' },
      { id: 'code', label: 'Fix the JavaScript variables.', kind: 'code' },
      { id: 'action', label: 'Turn on the communication relay.', kind: 'action' },
    ],
  },
  'js-2': {
    title: 'Stop the Security Breach',
    disasterEvent: 'breach',
    dangerSummary: 'Unauthorized packets are hitting the network!',
    storyIntro: 'A security breach opened the fiber link. Enforce strict === token checks and lock down the firewall.',
    objective: 'Fix the token check and lock the firewall.',
    actionLocation: { x: 62, y: 0, z: -53 },
    actionLabel: 'Lock down the firewall',
  },
  'js-3': {
    title: 'Rescue the Trapped Citizens',
    storyIntro: 'Citizens are locked inside a smart building. Restore the relay record array and unlock the front doors.',
    objective: 'Read the relay array and unlock the smart doors.',
    actionLocation: { x: 69, y: 0, z: -58 },
    actionLabel: 'Unlock the smart building',
  },
  'js-4': {
    title: 'Restore the Network Connection',
    storyIntro: 'The research stations lost sync. Fix the event handler function and press the sync switch.',
    objective: 'Fix the event handler and sync the stations.',
    actionLocation: { x: 48, y: 0, z: -60 },
    actionLabel: 'Sync the research stations',
  },
  'js-5': {
    title: 'Shut Down the Unstable Experiment',
    disasterEvent: 'storm',
    dangerSummary: 'An energy storm is surging around the atrium!',
    storyIntro: 'A failed experiment is causing lightning surges. Repair the async link and pull the kill switch.',
    objective: 'Restore the link and shut down the experiment.',
    actionLocation: { x: 59, y: 0, z: -64 },
    actionLabel: 'Pull the kill switch',
    inWorldEffect: 'The lightning storm stops and the atrium calms down.',
  },

  // ORIGIN ZONE
  'origin-1': {
    title: 'The Origin Protocol',
    storyIntro: 'All four regions feed the central spire. Sync Python, Java, C, and JavaScript, then activate the Origin Core!',
    objective: 'Sync all 4 regions and activate the Origin Core.',
    actionLocation: { x: 0, y: 4.5, z: -9.2 },
    actionLabel: 'Activate the Origin Core',
    steps: [
      { id: 'reach', label: 'Go to the Origin Spire console.', kind: 'reach' },
      { id: 'code', label: 'Run the 4-region sync code.', kind: 'code' },
      { id: 'action', label: 'Activate the Origin Core gate.', kind: 'action' },
    ],
  },
};

for (let i = 0; i < MISSIONS.length; i += 1) {
  const m = MISSIONS[i];
  const ov = CAMPAIGN_OVERLAY[m.id];
  if (ov) {
    MISSIONS[i] = { ...m, ...ov };
  }
}

export function getMissionById(id: string | null | undefined): MissionDefinition | undefined {
  if (!id) return undefined;
  return MISSIONS.find((m) => m.id === id);
}

export function getMissionsByRegion(regionId: string): MissionDefinition[] {
  return MISSIONS.filter((m) => m.regionId === regionId).sort((a, b) => a.order - b.order);
}
