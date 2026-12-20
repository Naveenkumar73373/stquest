import { CodeTestCase, LanguageId, MissionDefinition } from '../game/core/types';

export interface ExecutionResult {
  outputLines: string[];
  variables: Record<string, string | number | boolean>;
  error: string | null;
  engineLabel: string;
  testResults: Array<{
    id: string;
    label: string;
    passed: boolean;
    hint: string;
  }>;
  allPassed: boolean;
}

export function runMissionCode(
  mission: MissionDefinition,
  code: string,
): ExecutionResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return {
      outputLines: [],
      variables: {},
      error: 'Editor is empty. Write code or click "Load Example" to begin.',
      engineLabel: getEngineLabel(mission.language),
      testResults: mission.testCases.map((tc) => ({
        id: tc.id,
        label: tc.label,
        passed: false,
        hint: tc.hint,
      })),
      allPassed: false,
    };
  }

  let outputLines: string[] = [];
  let variables: Record<string, string | number | boolean> = {};
  let error: string | null = null;

  if (mission.language === 'javascript' || mission.language === 'origin') {
    const res = executeSandboxedJS(code);
    outputLines = res.outputLines;
    variables = res.variables;
    error = res.error;
  } else if (mission.language === 'python') {
    const res = simulatePython(code);
    outputLines = res.outputLines;
    variables = res.variables;
    error = res.error;
  } else if (mission.language === 'java') {
    const res = simulateJava(code);
    outputLines = res.outputLines;
    variables = res.variables;
    error = res.error;
  } else {
    const res = simulateC(code);
    outputLines = res.outputLines;
    variables = res.variables;
    error = res.error;
  }

  const joinedOutput = outputLines.join('\n');
  const testResults = mission.testCases.map((tc) => ({
    id: tc.id,
    label: tc.label,
    passed: !error && evaluateTestCase(tc, code, joinedOutput, variables),
    hint: tc.hint,
  }));

  return {
    outputLines,
    variables,
    error,
    engineLabel: getEngineLabel(mission.language),
    testResults,
    allPassed: !error && testResults.every((t) => t.passed),
  };
}

function getEngineLabel(lang: LanguageId): string {
  if (lang === 'javascript' || lang === 'origin') {
    return 'Sandboxed JS Runtime (Client-side)';
  }
  if (lang === 'python') {
    return 'In-Browser Python Simulator';
  }
  if (lang === 'java') {
    return 'In-Browser Java Simulator';
  }
  return 'In-Browser C Simulator';
}

function evaluateTestCase(
  tc: CodeTestCase,
  code: string,
  output: string,
  variables: Record<string, string | number | boolean>,
): boolean {
  if (tc.expectedVariables) {
    for (const [k, expectedVal] of Object.entries(tc.expectedVariables)) {
      if (!(k in variables)) return false;
      const actual = variables[k];
      if (typeof expectedVal === 'number') {
        if (Math.abs(Number(actual) - expectedVal) > 0.001) return false;
      } else if (actual !== expectedVal) {
        return false;
      }
    }
  }
  if (tc.expectedOutputIncludes) {
    const lower = output.toLowerCase();
    for (const needle of tc.expectedOutputIncludes) {
      if (!lower.includes(needle.toLowerCase())) return false;
    }
  }
  if (tc.expectedPatterns) {
    for (const pattern of tc.expectedPatterns) {
      const re = new RegExp(pattern, 'm');
      if (!re.test(code)) return false;
    }
  }
  return true;
}

// ==========================================================
// RESTRICTED SANDBOXED JAVASCRIPT EVALUATOR
// ==========================================================
function executeSandboxedJS(code: string): {
  outputLines: string[];
  variables: Record<string, string | number | boolean>;
  error: string | null;
} {
  const outputLines: string[] = [];
  const variables: Record<string, string | number | boolean> = {};

  // Reject unsafe globals
  const forbidden = /\b(window|document|fetch|XMLHttpRequest|localStorage|sessionStorage|eval|Function|import|require|process)\b/;
  if (forbidden.test(code)) {
    return {
      outputLines,
      variables,
      error: 'Restricted sandbox: external browser or system globals are disabled in mission terminals.',
    };
  }

  // Capture declared const/let/var identifiers safely for test-case inspection
  const declaredNames = new Set<string>();
  const declRe = /\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(code)) !== null) {
    declaredNames.add(m[1]);
  }

  const fakeConsole = {
    log: (...args: unknown[]) => {
      outputLines.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
    },
    warn: (...args: unknown[]) => outputLines.push(args.map(String).join(' ')),
    error: (...args: unknown[]) => outputLines.push(args.map(String).join(' ')),
  };

  try {
    const inspectSnippet = Array.from(declaredNames)
      .map((name) => `try { __vars[${JSON.stringify(name)}] = typeof ${name} !== "undefined" ? ${name} : undefined; } catch {}`)
      .join('\n');

    const wrapped = `"use strict";\nconst __vars = {};\n${code}\n${inspectSnippet}\nreturn __vars;`;
    const fn = new Function('console', wrapped);
    const resultVars = fn(fakeConsole) as Record<string, unknown>;
    if (resultVars && typeof resultVars === 'object') {
      for (const [k, v] of Object.entries(resultVars)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          variables[k] = v;
        }
      }
    }
    return { outputLines, variables, error: null };
  } catch (err) {
    return {
      outputLines,
      variables,
      error: err instanceof Error ? `JavaScript Error: ${err.message}` : 'Syntax error in script.',
    };
  }
}

// ==========================================================
// LIGHTWEIGHT IN-BROWSER PYTHON SIMULATOR
// ==========================================================
function simulatePython(code: string): {
  outputLines: string[];
  variables: Record<string, string | number | boolean>;
  error: string | null;
} {
  const outputLines: string[] = [];
  const env: Record<string, unknown> = {};
  const funcs: Record<string, { params: string[]; body: string[] }> = {};
  const lines = code.replace(/\r\n/g, '\n').split('\n');

  try {
    execPyBlock(lines, 0, lines.length, 0, env, funcs, outputLines);
    const variables: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(env)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        variables[k] = v;
      }
    }
    return { outputLines, variables, error: null };
  } catch (err) {
    return {
      outputLines,
      variables: {},
      error: err instanceof Error ? err.message : 'Python simulation error.',
    };
  }
}

function getIndent(line: string): number {
  let count = 0;
  for (const ch of line) {
    if (ch === ' ') count += 1;
    else if (ch === '\t') count += 4;
    else break;
  }
  return count;
}

function execPyBlock(
  lines: string[],
  start: number,
  end: number,
  expectedIndent: number,
  env: Record<string, unknown>,
  funcs: Record<string, { params: string[]; body: string[] }>,
  out: string[],
): { returned: boolean; value?: unknown } {
  let i = start;
  while (i < end) {
    const raw = lines[i];
    const stripped = stripPyComment(raw).trim();
    if (!stripped) {
      i += 1;
      continue;
    }
    const indent = getIndent(raw);
    if (indent < expectedIndent) break;

    if (stripped.startsWith('def ')) {
      const match = stripped.match(/^def\s+([A-Za-z_]\w*)\s*\(([^)]*)\)\s*:/);
      if (!match) throw new Error(`Line ${i + 1}: Invalid def syntax.`);
      const bodyStart = i + 1;
      let j = bodyStart;
      while (j < end) {
        const s = stripPyComment(lines[j]).trim();
        if (s && getIndent(lines[j]) <= indent) break;
        j += 1;
      }
      funcs[match[1]] = {
        params: match[2].split(',').map((p) => p.trim()).filter(Boolean),
        body: lines.slice(bodyStart, j),
      };
      i = j;
      continue;
    }

    if (stripped.startsWith('class ')) {
      // Skip simple class definitions cleanly, instantiate minimal object
      const match = stripped.match(/^class\s+([A-Za-z_]\w*)/);
      let j = i + 1;
      while (j < end) {
        const s = stripPyComment(lines[j]).trim();
        if (s && getIndent(lines[j]) <= indent) break;
        j += 1;
      }
      if (match) {
        env[`__class_${match[1]}`] = true;
      }
      i = j;
      continue;
    }

    if (stripped.startsWith('try:')) {
      const tryStart = i + 1;
      let j = tryStart;
      while (j < end) {
        const s = stripPyComment(lines[j]).trim();
        if (s && getIndent(lines[j]) <= indent) break;
        j += 1;
      }
      let exceptStart = -1;
      let exceptEnd = j;
      if (j < end && stripPyComment(lines[j]).trim().startsWith('except')) {
        exceptStart = j + 1;
        let k = exceptStart;
        while (k < end) {
          const s = stripPyComment(lines[k]).trim();
          if (s && getIndent(lines[k]) <= indent) break;
          k += 1;
        }
        exceptEnd = k;
      }
      try {
        execPyBlock(lines, tryStart, j, indent + 1, env, funcs, out);
      } catch {
        if (exceptStart >= 0) {
          execPyBlock(lines, exceptStart, exceptEnd, indent + 1, env, funcs, out);
        }
      }
      i = exceptEnd;
      continue;
    }

    if (stripped.startsWith('if ') && stripped.endsWith(':')) {
      const branches: Array<{ cond: string | null; s: number; e: number }> = [];
      let cur = i;
      while (cur < end) {
        const st = stripPyComment(lines[cur]).trim();
        if (cur === i || st.startsWith('elif ') || st === 'else:') {
          const cond = st === 'else:' ? null : st.replace(/^(?:if|elif)\s+/, '').slice(0, -1).trim();
          let j = cur + 1;
          while (j < end) {
            const sj = stripPyComment(lines[j]).trim();
            if (sj && getIndent(lines[j]) <= indent) break;
            j += 1;
          }
          branches.push({ cond, s: cur + 1, e: j });
          cur = j;
          if (cond === null) break;
        } else {
          break;
        }
      }
      for (const br of branches) {
        if (br.cond === null || Boolean(evalPyExpr(br.cond, env, funcs, out))) {
          const r = execPyBlock(lines, br.s, br.e, indent + 1, env, funcs, out);
          if (r.returned) return r;
          break;
        }
      }
      i = cur;
      continue;
    }

    if (stripped.startsWith('for ') && stripped.endsWith(':')) {
      const match = stripped.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/);
      if (!match) throw new Error(`Line ${i + 1}: Invalid for loop syntax.`);
      const bodyStart = i + 1;
      let j = bodyStart;
      while (j < end) {
        const sj = stripPyComment(lines[j]).trim();
        if (sj && getIndent(lines[j]) <= indent) break;
        j += 1;
      }
      const iterVal = evalPyExpr(match[2], env, funcs, out);
      if (Array.isArray(iterVal)) {
        for (const item of iterVal) {
          env[match[1]] = item;
          const r = execPyBlock(lines, bodyStart, j, indent + 1, env, funcs, out);
          if (r.returned) return r;
        }
      }
      i = j;
      continue;
    }

    if (stripped.startsWith('return ')) {
      const val = evalPyExpr(stripped.slice(7).trim(), env, funcs, out);
      return { returned: true, value: val };
    }

    if (stripped.startsWith('print(') && stripped.endsWith(')')) {
      const inner = stripped.slice(6, -1).trim();
      const parts = splitTopLevelArgs(inner);
      const rendered = parts.map((p) => String(evalPyExpr(p, env, funcs, out))).join(' ');
      out.push(rendered);
      i += 1;
      continue;
    }

    // Object property print or simple assignment
    const assignMatch = stripped.match(/^([A-Za-z_]\w*)(?:\[([^\]]+)\])?\s*=\s*(.+)$/);
    if (assignMatch && !stripped.includes('==')) {
      const [, name, keyExpr, expr] = assignMatch;
      // Handle simple class instantiation like g = Generator(120)
      const ctorMatch = expr.trim().match(/^([A-Z][A-Za-z_]*)\(([^)]*)\)$/);
      if (ctorMatch && env[`__class_${ctorMatch[1]}`]) {
        const argVal = evalPyExpr(ctorMatch[2].trim(), env, funcs, out);
        env[name] = { kw: argVal, value: argVal };
      } else {
        const val = evalPyExpr(expr.trim(), env, funcs, out);
        if (keyExpr) {
          const target = env[name];
          const key = evalPyExpr(keyExpr, env, funcs, out);
          if (target && typeof target === 'object' && !Array.isArray(target)) {
            (target as Record<string, unknown>)[String(key)] = val;
          }
        } else {
          env[name] = val;
        }
      }
      i += 1;
      continue;
    }

    // Fallback expression evaluation
    evalPyExpr(stripped, env, funcs, out);
    i += 1;
  }
  return { returned: false };
}

function stripPyComment(line: string): string {
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === "'" && !inDouble) inSingle = !inSingle;
    else if (ch === '"' && !inSingle) inDouble = !inDouble;
    else if (ch === '#' && !inSingle && !inDouble) return line.slice(0, i);
  }
  return line;
}

function splitTopLevelArgs(s: string): string[] {
  const parts: string[] = [];
  let cur = '';
  let depth = 0;
  let inStr: string | null = null;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\') {
      if (inStr === ch) inStr = null;
      else if (!inStr) inStr = ch;
    } else if (!inStr) {
      if (ch === '(' || ch === '[' || ch === '{') depth += 1;
      else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;
      else if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
    }
    cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function evalPyExpr(
  rawExpr: string,
  env: Record<string, unknown>,
  funcs: Record<string, { params: string[]; body: string[] }>,
  out: string[],
): unknown {
  const expr = rawExpr.trim();
  if (!expr) return '';
  // f-string
  const fMatch = expr.match(/^f(["'])([\s\S]*)\1$/);
  if (fMatch) {
    return fMatch[2].replace(/\{([^}]+)\}/g, (_, inner) => {
      return String(evalPyExpr(inner, env, funcs, out));
    });
  }
  // String literal
  if ((expr.startsWith('"') && expr.endsWith('"')) || (expr.startsWith("'") && expr.endsWith("'"))) {
    return expr.slice(1, -1);
  }
  // Boolean / None
  if (expr === 'True') return true;
  if (expr === 'False') return false;
  if (expr === 'None') return null;
  // Number
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
  // List literal
  if (expr.startsWith('[') && expr.endsWith(']')) {
    const inner = expr.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevelArgs(inner).map((a) => evalPyExpr(a, env, funcs, out));
  }
  // Dict literal
  if (expr.startsWith('{') && expr.endsWith('}')) {
    const inner = expr.slice(1, -1).trim();
    const obj: Record<string, unknown> = {};
    if (inner) {
      for (const pair of splitTopLevelArgs(inner)) {
        const idx = pair.indexOf(':');
        if (idx > -1) {
          const k = String(evalPyExpr(pair.slice(0, idx), env, funcs, out));
          obj[k] = evalPyExpr(pair.slice(idx + 1), env, funcs, out);
        }
      }
    }
    return obj;
  }
  // range()
  const rangeMatch = expr.match(/^range\(([^)]+)\)$/);
  if (rangeMatch) {
    const args = splitTopLevelArgs(rangeMatch[1]).map((a) => Number(evalPyExpr(a, env, funcs, out)));
    const start = args.length >= 2 ? args[0] : 0;
    const stop = args.length >= 2 ? args[1] : args[0];
    const step = args.length >= 3 ? args[2] : 1;
    const arr: number[] = [];
    for (let v = start; v < stop; v += step) arr.push(v);
    return arr;
  }
  // int("bad") check for try/except missions
  const intMatch = expr.match(/^int\((.+)\)$/);
  if (intMatch) {
    const val = evalPyExpr(intMatch[1], env, funcs, out);
    const n = Number(val);
    if (Number.isNaN(n)) throw new Error(`ValueError: invalid literal for int(): '${val}'`);
    return Math.trunc(n);
  }
  // Function call
  const fnMatch = expr.match(/^([A-Za-z_]\w*)\(([^)]*)\)$/);
  if (fnMatch && funcs[fnMatch[1]]) {
    const def = funcs[fnMatch[1]];
    const args = fnMatch[2].trim() ? splitTopLevelArgs(fnMatch[2]).map((a) => evalPyExpr(a, env, funcs, out)) : [];
    const localEnv: Record<string, unknown> = { ...env };
    def.params.forEach((p, idx) => {
      localEnv[p] = args[idx];
    });
    const res = execPyBlock(def.body, 0, def.body.length, 0, localEnv, funcs, out);
    return res.value ?? null;
  }
  // Property access g.kw
  const propMatch = expr.match(/^([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/);
  if (propMatch && env[propMatch[1]] && typeof env[propMatch[1]] === 'object') {
    return (env[propMatch[1]] as Record<string, unknown>)[propMatch[2]];
  }
  // Indexing sectors[1] or dict["key"]
  const idxMatch = expr.match(/^([A-Za-z_]\w*)\[([^\]]+)\]$/);
  if (idxMatch && env[idxMatch[1]] !== undefined) {
    const container = env[idxMatch[1]];
    const key = evalPyExpr(idxMatch[2], env, funcs, out);
    if (Array.isArray(container)) return container[Number(key)];
    if (container && typeof container === 'object') return (container as Record<string, unknown>)[String(key)];
  }
  // Variable lookup
  if (/^[A-Za-z_]\w*$/.test(expr)) {
    if (expr in env) return env[expr];
    throw new Error(`NameError: name '${expr}' is not defined`);
  }
  // Comparison & arithmetic via safe token substitution into strict Function
  try {
    const jsExpr = expr
      .replace(/\bTrue\b/g, 'true')
      .replace(/\bFalse\b/g, 'false')
      .replace(/\band\b/g, '&&')
      .replace(/\bor\b/g, '||')
      .replace(/\bnot\s+/g, '!');
    const keys = Object.keys(env).filter((k) => /^[A-Za-z_]\w*$/.test(k));
    const vals = keys.map((k) => env[k]);
    return new Function(...keys, `"use strict"; return (${jsExpr});`)(...vals);
  } catch {
    throw new Error(`Syntax error near: ${expr}`);
  }
}

// ==========================================================
// IN-BROWSER JAVA SIMULATOR
// ==========================================================
function simulateJava(code: string): {
  outputLines: string[];
  variables: Record<string, string | number | boolean>;
  error: string | null;
} {
  const outputLines: string[] = [];
  const variables: Record<string, string | number | boolean> = {};

  if (!code.includes(';')) {
    return {
      outputLines,
      variables,
      error: 'Java Syntax Error: Missing semicolon (;) at end of statement.',
    };
  }

  // Strip class/main boilerplate wrappers for linear simulation
  const cleaned = code.replace(/\/\/.*$/gm, '');
  // Extract typed declarations
  const declRe = /\b(?:String|int|double|float|boolean)\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(cleaned)) !== null) {
    const name = m[1];
    const rhs = m[2].trim();
    if (rhs.startsWith('"') && rhs.endsWith('"')) {
      variables[name] = rhs.slice(1, -1);
    } else if (rhs === 'true' || rhs === 'false') {
      variables[name] = rhs === 'true';
    } else if (/^-?\d+(\.\d+)?$/.test(rhs)) {
      variables[name] = Number(rhs);
    }
  }

  // Extract array literals
  const arrays: Record<string, number[]> = {};
  const arrRe = /int\[\]\s+([A-Za-z_]\w*)\s*=\s*\{([^}]+)\};/g;
  while ((m = arrRe.exec(cleaned)) !== null) {
    arrays[m[1]] = m[2].split(',').map((s) => Number(s.trim()));
  }

  // Simple for-loop simulation for counters like `built++;`
  const forMatch = cleaned.match(/for\s*\(\s*int\s+\w+\s*=\s*(\d+)\s*;\s*\w+\s*([<=]+)\s*(\d+)\s*;\s*\w+\+\+\s*\)\s*\{\s*(\w+)\+\+;\s*\}/);
  if (forMatch) {
    const start = Number(forMatch[1]);
    const op = forMatch[2];
    const limit = Number(forMatch[3]);
    const counterVar = forMatch[4];
    const count = op === '<=' ? limit - start + 1 : limit - start;
    variables[counterVar] = Number(variables[counterVar] ?? 0) + Math.max(0, count);
  }

  // Simple if/else assignment check
  const ifRe = /if\s*\(([^)]+)\)\s*\{\s*([A-Za-z_]\w*)\s*=\s*"([^"]+)"\s*;\s*\}(?:\s*else\s*\{\s*\2\s*=\s*"([^"]+)"\s*;\s*\})?/g;
  while ((m = ifRe.exec(cleaned)) !== null) {
    const cond = m[1];
    const targetVar = m[2];
    const trueVal = m[3];
    const falseVal = m[4];
    const passed = evalSimpleCond(cond, variables);
    if (passed) variables[targetVar] = trueVal;
    else if (falseVal !== undefined) variables[targetVar] = falseVal;
  }

  // Print calls
  const printRe = /System\.out\.println\(([^;]+)\);/g;
  while ((m = printRe.exec(cleaned)) !== null) {
    const expr = m[1].trim();
    const parts = expr.split('+').map((p) => p.trim());
    const rendered = parts
      .map((p) => {
        if (p.startsWith('"') && p.endsWith('"')) return p.slice(1, -1);
        const arrIdx = p.match(/^([A-Za-z_]\w*)\[(\d+)\]$/);
        if (arrIdx && arrays[arrIdx[1]]) return String(arrays[arrIdx[1]][Number(arrIdx[2])]);
        if (p in variables) return String(variables[p]);
        return p;
      })
      .join('');
    outputLines.push(rendered);
  }

  return { outputLines, variables, error: null };
}

// ==========================================================
// IN-BROWSER C SIMULATOR
// ==========================================================
function simulateC(code: string): {
  outputLines: string[];
  variables: Record<string, string | number | boolean>;
  error: string | null;
} {
  const outputLines: string[] = [];
  const variables: Record<string, string | number | boolean> = {};
  const arrays: Record<string, number[]> = {};
  const cleaned = code.replace(/\/\/.*$/gm, '');

  if (!cleaned.includes('printf')) {
    return {
      outputLines,
      variables,
      error: 'C Hint: Add a printf(...) call inside main() to emit output.',
    };
  }

  // Variable declarations & simple arithmetic
  const declRe = /\b(?:int|float|double)\s+([A-Za-z_]\w*)\s*=\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = declRe.exec(cleaned)) !== null) {
    const name = m[1];
    const rhs = m[2].trim();
    try {
      const keys = Object.keys(variables);
      const vals = keys.map((k) => variables[k]);
      const val = new Function(...keys, `return (${rhs});`)(...vals);
      if (typeof val === 'number' && !Number.isNaN(val)) {
        variables[name] = val;
      }
    } catch {
      // ignore non-numeric
    }
  }

  // Pointer dereference support: int *ptr = &id;
  const ptrMap: Record<string, string> = {};
  const ptrRe = /\bint\s*\*\s*([A-Za-z_]\w*)\s*=\s*&([A-Za-z_]\w*)\s*;/g;
  while ((m = ptrRe.exec(cleaned)) !== null) {
    ptrMap[m[1]] = m[2];
  }

  // Array literals
  const arrRe = /\bint\s+([A-Za-z_]\w*)\[\d*\]\s*=\s*\{([^}]+)\};/g;
  while ((m = arrRe.exec(cleaned)) !== null) {
    arrays[m[1]] = m[2].split(',').map((s) => Number(s.trim()));
  }

  // For-loop counter simulation
  const forMatch = cleaned.match(/for\s*\(\s*int\s+\w+\s*=\s*(\d+)\s*;\s*\w+\s*([<=]+)\s*(\d+)\s*;\s*\w+\+\+\s*\)\s*\{\s*(\w+)\+\+;\s*\}/);
  if (forMatch) {
    const start = Number(forMatch[1]);
    const op = forMatch[2];
    const limit = Number(forMatch[3]);
    const counter = forMatch[4];
    const count = op === '<=' ? limit - start + 1 : limit - start;
    variables[counter] = Number(variables[counter] ?? 0) + Math.max(0, count);
  }

  // Conditional printf detection
  const ifPrintf = cleaned.match(/if\s*\(([^)]+)\)\s*\{\s*printf\("([^"]*)"(?:,\s*([^)]+))?\);\s*\}/);
  if (ifPrintf) {
    if (evalSimpleCond(ifPrintf[1], variables)) {
      outputLines.push(formatCPrintf(ifPrintf[2], ifPrintf[3], variables, arrays, ptrMap));
      return { outputLines, variables, error: null };
    }
    const elseMatch = cleaned.match(/else\s*\{\s*printf\("([^"]*)"(?:,\s*([^)]+))?\);\s*\}/);
    if (elseMatch) {
      outputLines.push(formatCPrintf(elseMatch[1], elseMatch[2], variables, arrays, ptrMap));
      return { outputLines, variables, error: null };
    }
  }

  const pfRe = /printf\("([^"]*)"(?:,\s*([^)]+))?\);/g;
  while ((m = pfRe.exec(cleaned)) !== null) {
    outputLines.push(formatCPrintf(m[1], m[2], variables, arrays, ptrMap));
  }

  return { outputLines, variables, error: null };
}

function formatCPrintf(
  fmt: string,
  argRaw: string | undefined,
  variables: Record<string, string | number | boolean>,
  arrays: Record<string, number[]>,
  ptrMap: Record<string, string>,
): string {
  let out = fmt.replace(/\\n/g, '');
  if (!argRaw) return out;
  const arg = argRaw.trim();
  let val: unknown = arg;
  if (arg.startsWith('*') && ptrMap[arg.slice(1)]) {
    val = variables[ptrMap[arg.slice(1)]];
  } else if (arg in variables) {
    val = variables[arg];
  } else {
    const arrIdx = arg.match(/^([A-Za-z_]\w*)\[(\d+)\]$/);
    if (arrIdx && arrays[arrIdx[1]]) val = arrays[arrIdx[1]][Number(arrIdx[2])];
  }
  out = out.replace(/%[dfsp]/, String(val));
  return out;
}

function evalSimpleCond(
  cond: string,
  vars: Record<string, string | number | boolean>,
): boolean {
  try {
    const keys = Object.keys(vars);
    const vals = keys.map((k) => vars[k]);
    return Boolean(new Function(...keys, `return (${cond});`)(...vals));
  } catch {
    return false;
  }
}
