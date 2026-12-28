import type { RunnerResult, TestCase, TestCaseResult } from '@/types/dsa';

const WORKER_SOURCE = `
function serialize(val) {
  if (typeof val === 'undefined') return 'undefined';
  if (typeof val === 'number' && Number.isNaN(val)) return 'NaN';
  if (typeof val === 'number' && !Number.isFinite(val)) return String(val);
  try {
    return JSON.stringify(val);
  } catch {
    return String(val);
  }
}

function deepEqual(a, b) {
  if (Object.is(a, b)) return true;
  if (a === 0 && b === 0) return true; // treat -0 and +0 equal
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  for (const k of keysA) {
    if (!Object.prototype.hasOwnProperty.call(b, k) || !deepEqual(a[k], b[k])) return false;
  }
  return true;
}

function cloneValue(v) {
  try {
    return structuredClone(v);
  } catch {
    return JSON.parse(JSON.stringify(v));
  }
}

function canonicalSort(val) {
  if (!Array.isArray(val)) return val;
  const normalized = val.map((item) =>
    Array.isArray(item) ? [...item].sort((x, y) => String(x).localeCompare(String(y))) : item
  );
  return [...normalized].sort((x, y) => serialize(x).localeCompare(serialize(y)));
}

function extractLine(stack, codeLineCount) {
  if (!stack) return undefined;
  const match = String(stack).match(/<anonymous>:(\d+):(\d+)/) || String(stack).match(/:(\d+):(\d+)/);
  if (!match) return undefined;
  const raw = Number(match[1]);
  // V8 wraps new Function body with 2 preamble lines
  const adjusted = raw > 2 ? raw - 2 : raw;
  return adjusted >= 1 && adjusted <= codeLineCount + 1 ? adjusted : undefined;
}

self.onmessage = function (ev) {
  const { code, functionName, testCases } = ev.data;
  const codeLineCount = String(code || '').split('\\n').length;
  let userFn;

  try {
    const factory = new Function(
      'console',
      code + '\\n;return typeof ' + functionName + ' === "function" ? ' + functionName + ' : null;'
    );
    const noopConsole = { log: () => {}, warn: () => {}, error: () => {}, info: () => {} };
    userFn = factory(noopConsole);
  } catch (err) {
    self.postMessage({
      status: 'syntax_error',
      fatalError: err && err.message ? err.message : String(err),
      fatalErrorLine: extractLine(err && err.stack, codeLineCount),
      fatalErrorStack: err && err.stack ? String(err.stack) : undefined,
      results: [],
      passedCount: 0,
      totalCount: testCases.length,
      totalRuntimeMs: 0,
    });
    return;
  }

  if (typeof userFn !== 'function') {
    self.postMessage({
      status: 'syntax_error',
      fatalError: 'Function "' + functionName + '" was not found. Make sure you keep its name.',
      results: [],
      passedCount: 0,
      totalCount: testCases.length,
      totalRuntimeMs: 0,
    });
    return;
  }

  const results = [];
  let passedCount = 0;
  let hasRuntimeError = false;
  let totalRuntimeMs = 0;

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const logs = [];
    const customConsole = {
      log: (...a) => logs.push(a.map(serialize).join(' ')),
      info: (...a) => logs.push(a.map(serialize).join(' ')),
      warn: (...a) => logs.push('[warn] ' + a.map(serialize).join(' ')),
      error: (...a) => logs.push('[error] ' + a.map(serialize).join(' ')),
    };

    let fnForCase;
    try {
      const factory = new Function(
        'console',
        code + '\\n;return ' + functionName + ';'
      );
      fnForCase = factory(customConsole);
    } catch (err) {
      hasRuntimeError = true;
      results.push({
        testCaseId: tc.id,
        label: tc.label || ('Case ' + (i + 1)),
        hidden: !!tc.hidden,
        args: tc.args,
        expected: tc.expected,
        actual: undefined,
        passed: false,
        error: err && err.message ? err.message : String(err),
        logs,
        runtimeMs: 0,
      });
      continue;
    }

    const argsCopy = cloneValue(tc.args);
    const t0 = performance.now();
    try {
      const actual = fnForCase.apply(null, argsCopy);
      const dt = Math.max(0.01, Number((performance.now() - t0).toFixed(2)));
      totalRuntimeMs += dt;
      const passed = tc.unordered
        ? deepEqual(canonicalSort(actual), canonicalSort(tc.expected))
        : deepEqual(actual, tc.expected);

      if (passed) passedCount++;
      results.push({
        testCaseId: tc.id,
        label: tc.label || ('Case ' + (i + 1)),
        hidden: !!tc.hidden,
        args: tc.args,
        expected: tc.expected,
        actual: actual === undefined ? 'undefined' : actual,
        passed,
        logs: logs.slice(0, 30),
        runtimeMs: dt,
      });
    } catch (err) {
      const dt = Math.max(0.01, Number((performance.now() - t0).toFixed(2)));
      totalRuntimeMs += dt;
      hasRuntimeError = true;
      results.push({
        testCaseId: tc.id,
        label: tc.label || ('Case ' + (i + 1)),
        hidden: !!tc.hidden,
        args: tc.args,
        expected: tc.expected,
        actual: undefined,
        passed: false,
        error: err && err.message ? err.message : String(err),
        errorLine: extractLine(err && err.stack, codeLineCount),
        errorStack: err && err.stack ? String(err.stack) : undefined,
        logs: logs.slice(0, 30),
        runtimeMs: dt,
      });
    }
  }

  const status =
    passedCount === testCases.length
      ? 'accepted'
      : hasRuntimeError
        ? 'runtime_error'
        : 'wrong_answer';

  self.postMessage({
    status,
    results,
    passedCount,
    totalCount: testCases.length,
    totalRuntimeMs: Number(totalRuntimeMs.toFixed(2)),
  });
};
`;

export function runJsInWorker(
  code: string,
  functionName: string,
  testCases: TestCase[],
  timeoutMs = 2500
): Promise<RunnerResult> {
  return new Promise((resolve) => {
    const blob = new Blob([WORKER_SOURCE], { type: 'application/javascript' });
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    let settled = false;
    const cleanup = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      const emptyResults: TestCaseResult[] = testCases.map((tc, i) => ({
        testCaseId: tc.id,
        label: tc.label ?? `Case ${i + 1}`,
        hidden: !!tc.hidden,
        args: tc.args,
        expected: tc.expected,
        actual: undefined,
        passed: false,
        error: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`,
        logs: [],
        runtimeMs: timeoutMs,
      }));
      resolve({
        status: 'timeout',
        results: emptyResults,
        passedCount: 0,
        totalCount: testCases.length,
        totalRuntimeMs: timeoutMs,
        fatalError: `Execution timed out after ${timeoutMs}ms. Check for infinite loops or very slow recursion.`,
      });
    }, timeoutMs);

    worker.onmessage = (ev: MessageEvent<RunnerResult>) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(ev.data);
    };

    worker.onerror = (err) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve({
        status: 'syntax_error',
        results: [],
        passedCount: 0,
        totalCount: testCases.length,
        totalRuntimeMs: 0,
        fatalError: err.message || 'Unknown execution error.',
      });
    };

    worker.postMessage({ code, functionName, testCases });
  });
}

export function formatValue(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (value === 'undefined') return 'undefined';
  if (typeof value === 'string') return JSON.stringify(value);
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
