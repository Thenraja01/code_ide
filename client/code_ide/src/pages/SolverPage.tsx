import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Editor, { type OnMount } from '@monaco-editor/react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import ReactMarkdown from 'react-markdown';
import { toast } from 'sonner';
import {
  Activity,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FileText,
  History,
  Lightbulb,
  List,
  Loader2,
  Lock,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  StickyNote,
  Terminal,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PROBLEMS, PROBLEM_MAP } from '@/data/problems';
import { PATTERN_MAP } from '@/data/patterns';
import { PATTERN_DEFAULT_VISUALIZER } from '@/data/visualizers';
import { useProgressStore } from '@/store/useProgressStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useTheme } from '@/components/Provider/themeprovider';
import { formatValue, runJsInWorker } from '@/services/runner/jsWorkerRunner';
import InlineVisualizerCard from '@/components/InlineVisualizerCard';
import type { ConfidenceRating, RunnerResult, TestCase } from '@/types/dsa';
import { cn } from '@/lib/utils';

type LeftTab = 'description' | 'visualize' | 'hints' | 'editorial' | 'notes' | 'history';
type ConsoleTab = 'cases' | 'trace';

interface TraceStep {
  title: string;
  detail: string;
  kind: 'info' | 'log' | 'success' | 'error' | 'warning';
  codeSnippet?: string;
  line?: number;
}

function explainError(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('is not defined')) return 'A variable or function name is misspelled or declared outside this scope.';
  if (m.includes('cannot read propert')) return 'You accessed a property/index on undefined or null — check bounds and base cases.';
  if (m.includes('is not a function')) return 'You tried to call something that is not a function (check variable shadowing or typos).';
  if (m.includes('maximum call stack')) return 'Infinite recursion detected — verify your base case is reachable.';
  if (m.includes('timed out')) return 'Loop or recursion did not finish in time — check loop exit conditions.';
  if (m.includes('unexpected token') || m.includes('syntax')) return 'Check for missing braces, parentheses, commas, or quotes.';
  return 'Inspect the input values and step through the highlighted line to catch the root cause.';
}

function buildExecutionTrace(
  res: RunnerResult,
  functionName: string,
  sourceCode: string,
  caseIndex: number
): TraceStep[] {
  const lines = sourceCode.split('\n');
  const steps: TraceStep[] = [];

  if (res.status === 'syntax_error') {
    const ln = res.fatalErrorLine;
    steps.push({
      title: '1. Parse & Compile Code',
      detail: `Loading function \`${functionName}\` inside sandboxed Web Worker...`,
      kind: 'info',
    });
    steps.push({
      title: '2. Compilation Failed',
      detail: res.fatalError || 'Syntax error prevented execution.',
      kind: 'error',
      line: ln,
      codeSnippet: ln && lines[ln - 1] !== undefined ? lines[ln - 1] : undefined,
    });
    steps.push({
      title: '3. Suggested Fix',
      detail: explainError(res.fatalError || ''),
      kind: 'warning',
    });
    return steps;
  }

  const tc = res.results[caseIndex] ?? res.results[0];
  if (!tc) return steps;

  steps.push({
    title: `1. Load ${tc.hidden ? 'Hidden Test Case' : tc.label}`,
    detail: tc.hidden
      ? 'Hidden edge-case inputs prepared inside worker.'
      : `Arguments passed: ${tc.args.map(formatValue).join(', ')}`,
    kind: 'info',
  });

  steps.push({
    title: `2. Invoke ${functionName}(...)`,
    detail: `Started execution in isolated Web Worker (timeout guard: 2500ms).`,
    kind: 'info',
  });

  if (tc.logs.length > 0) {
    steps.push({
      title: `3. Console Output (${tc.logs.length} line${tc.logs.length > 1 ? 's' : ''})`,
      detail: tc.logs.join('\n'),
      kind: 'log',
    });
  }

  if (tc.error) {
    const ln = tc.errorLine;
    steps.push({
      title: `${steps.length + 1}. Runtime Error Caught`,
      detail: tc.error,
      kind: 'error',
      line: ln,
      codeSnippet: ln && lines[ln - 1] !== undefined ? lines[ln - 1] : undefined,
    });
    steps.push({
      title: `${steps.length + 1}. Why This Happened`,
      detail: explainError(tc.error),
      kind: 'warning',
    });
    return steps;
  }

  steps.push({
    title: `${steps.length + 1}. Returned Output (${tc.runtimeMs} ms)`,
    detail: tc.hidden
      ? 'Function returned a value cleanly.'
      : `Actual return: ${formatValue(tc.actual)}`,
    kind: 'info',
  });

  steps.push({
    title: `${steps.length + 1}. Compare With Expected`,
    detail: tc.passed
      ? tc.hidden
        ? 'Matched expected hidden output!'
        : `Exact match: ${formatValue(tc.actual)} === ${formatValue(tc.expected)}`
      : tc.hidden
        ? 'Output did not match the hidden edge case.'
        : `Mismatch — Expected ${formatValue(tc.expected)}, but got ${formatValue(tc.actual)}.`,
    kind: tc.passed ? 'success' : 'error',
  });

  return steps;
}

const DIFF_CLASS = {
  Easy: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  Medium: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  Hard: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
};

const CONFIDENCE_OPTIONS: { id: ConfidenceRating; label: string; sub: string; cls: string }[] = [
  { id: 'again', label: 'Again', sub: '1d', cls: 'border-rose-500/30 hover:bg-rose-500/10 text-rose-500' },
  { id: 'hard', label: 'Hard', sub: '3d', cls: 'border-amber-500/30 hover:bg-amber-500/10 text-amber-500' },
  { id: 'good', label: 'Good', sub: '7d', cls: 'border-emerald-500/30 hover:bg-emerald-500/10 text-emerald-500' },
  { id: 'easy', label: 'Easy', sub: '14d', cls: 'border-sky-500/30 hover:bg-sky-500/10 text-sky-500' },
];

export default function SolverPage() {
  const { problemId = '' } = useParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const problem = PROBLEM_MAP[problemId];
  const problemIndex = PROBLEMS.findIndex((p) => p.id === problemId);

  const drafts = useProgressStore((s) => s.drafts);
  const notes = useProgressStore((s) => s.notes);
  const customCasesMap = useProgressStore((s) => s.customCases);
  const solvedIds = useProgressStore((s) => s.solvedIds);
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const submissions = useProgressStore((s) => s.submissions);
  const saveDraft = useProgressStore((s) => s.saveDraft);
  const resetDraft = useProgressStore((s) => s.resetDraft);
  const saveNote = useProgressStore((s) => s.saveNote);
  const saveCustomCases = useProgressStore((s) => s.saveCustomCases);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);
  const recordRun = useProgressStore((s) => s.recordRun);
  const rateConfidence = useProgressStore((s) => s.rateConfidence);
  const setLastOpened = useProgressStore((s) => s.setLastOpened);

  const fontSize = useSettingsStore((s) => s.fontSize);
  const tabSize = useSettingsStore((s) => s.tabSize);
  const wordWrap = useSettingsStore((s) => s.wordWrap);
  const minimap = useSettingsStore((s) => s.minimap);

  const [leftTab, setLeftTab] = useState<LeftTab>('description');
  const [revealedHints, setRevealedHints] = useState(0);
  const [code, setCode] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<RunnerResult | null>(null);
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [showNotePreview, setShowNotePreview] = useState(false);
  const [showAddCase, setShowAddCase] = useState(false);
  const customCases = problem ? customCasesMap[problem.id] ?? [] : [];
  const [customArgsRaw, setCustomArgsRaw] = useState('');
  const [customExpectedRaw, setCustomExpectedRaw] = useState('');
  const [justAccepted, setJustAccepted] = useState(false);
  const [showProblemList, setShowProblemList] = useState(false);
  const [listQuery, setListQuery] = useState('');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('cases');
  const [traceStepIdx, setTraceStepIdx] = useState(0);
  const [isPlayingTrace, setIsPlayingTrace] = useState(false);

  // Sync state when problem changes
  useEffect(() => {
    if (!problem) return;
    setLastOpened(problem.id);
    setCode(drafts[problem.id] ?? problem.starterCode);
    setRunResult(null);
    setSelectedCaseIdx(0);
    setRevealedHints(0);
    setLeftTab('description');
    setShowAddCase(false);
    setJustAccepted(false);
    setConsoleTab('cases');
    setTraceStepIdx(0);
    setIsPlayingTrace(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [problem?.id]);

  // Debounced auto-save draft to localStorage
  useEffect(() => {
    if (!problem) return;
    const t = window.setTimeout(() => {
      saveDraft(problem.id, code);
    }, 300);
    return () => window.clearTimeout(t);
  }, [code, problem, saveDraft]);

  const effectiveTheme = useMemo(() => {
    if (theme === 'system') {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'vs-dark' : 'light';
    }
    return theme === 'dark' ? 'vs-dark' : 'light';
  }, [theme]);

  const visibleCases = useMemo(() => {
    if (!problem) return [];
    return [...problem.testCases.filter((tc) => !tc.hidden), ...customCases];
  }, [problem, customCases]);

  const execute = useCallback(
    async (isSubmit: boolean, openTrace = false) => {
      if (!problem || isRunning) return;
      const cases = isSubmit ? [...problem.testCases, ...customCases] : visibleCases;
      setIsRunning(true);
      setJustAccepted(false);
      setIsPlayingTrace(false);

      const res = await runJsInWorker(code, problem.functionName, cases);
      setRunResult(res);
      const firstFailIdx = res.results.findIndex((r) => !r.passed);
      setSelectedCaseIdx(openTrace && firstFailIdx >= 0 ? firstFailIdx : 0);
      setIsRunning(false);

      if (openTrace) {
        setLeftTab('visualize');
        setConsoleTab('trace');
        setTraceStepIdx(0);
        setIsPlayingTrace(true);
      } else {
        setConsoleTab('cases');
      }

      const subStatus =
        res.status === 'accepted'
          ? 'accepted'
          : res.status === 'timeout'
            ? 'timeout'
            : res.status === 'wrong_answer'
              ? 'wrong_answer'
              : 'runtime_error';

      recordRun(problem.id, {
        code,
        passed: res.passedCount,
        total: res.totalCount,
        runtimeMs: res.totalRuntimeMs,
        status: subStatus,
        errorLine: res.fatalErrorLine ?? res.results.find((r) => r.errorLine)?.errorLine ?? null,
        isSubmit,
      });

      if (res.status === 'accepted') {
        if (isSubmit) {
          setJustAccepted(true);
          toast.success(`Accepted! ${res.passedCount}/${res.totalCount} test cases passed.`);
        } else {
          toast.success(`Sample tests passed (${res.passedCount}/${res.totalCount})`);
        }
      } else if (res.status === 'syntax_error') {
        toast.error('Syntax or function error');
      } else if (res.status === 'timeout') {
        toast.error('Time Limit Exceeded');
      } else {
        toast.warning(`${res.passedCount}/${res.totalCount} test cases passed`);
      }
    },
    [problem, isRunning, code, customCases, visibleCases, recordRun]
  );

  // Keyboard shortcuts: Ctrl+Enter = Run, Ctrl+Shift+Enter = Submit
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        execute(e.shiftKey);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [execute]);

  const traceSteps = useMemo(() => {
    if (!runResult || !problem) return [];
    return buildExecutionTrace(runResult, problem.functionName, code, selectedCaseIdx);
  }, [runResult, problem, code, selectedCaseIdx]);

  useEffect(() => {
    if (!isPlayingTrace || traceSteps.length === 0) return;
    if (traceStepIdx >= traceSteps.length - 1) {
      setIsPlayingTrace(false);
      return;
    }
    const timer = window.setTimeout(() => setTraceStepIdx((i) => i + 1), 700);
    return () => window.clearTimeout(timer);
  }, [isPlayingTrace, traceStepIdx, traceSteps.length]);

  const handleAddCustomCase = () => {
    if (!problem) return;
    try {
      const parsedArgs = JSON.parse(customArgsRaw);
      const args = Array.isArray(parsedArgs) ? parsedArgs : [parsedArgs];
      const expected = JSON.parse(customExpectedRaw);
      const next: TestCase[] = [
        ...customCases,
        {
          id: `custom-${crypto.randomUUID()}`,
          label: `Custom ${customCases.length + 1}`,
          args,
          expected,
        },
      ];
      saveCustomCases(problem.id, next);
      setCustomArgsRaw('');
      setCustomExpectedRaw('');
      setShowAddCase(false);
      toast.success('Custom test case added');
    } catch {
      toast.error('Invalid JSON. Enter args as a JSON array, e.g. [[1,2,3], 5]');
    }
  };

  if (!problem) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 p-6">
        <p className="text-lg font-semibold">Problem not found</p>
        <Button onClick={() => navigate('/problems')}>Back to Problems</Button>
      </div>
    );
  }

  const pattern = PATTERN_MAP[problem.pattern];
  const isSolved = solvedIds.includes(problem.id);
  const isSaved = bookmarks.includes(problem.id);
  const historyList = submissions[problem.id] ?? [];
  const activeResult = runResult?.results[selectedCaseIdx];
  const activeSample = visibleCases[selectedCaseIdx];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-background">
      {/* Compact Solver Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-border bg-card px-3">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setShowProblemList(true)}
              title="Open Problem Queue"
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Queue</span>
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={problemIndex <= 0}
              onClick={() => navigate(`/problems/${PROBLEMS[problemIndex - 1].id}`)}
              title="Previous problem"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={problemIndex >= PROBLEMS.length - 1}
              onClick={() => navigate(`/problems/${PROBLEMS[problemIndex + 1].id}`)}
              title="Next problem"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
          <span className="truncate text-sm font-semibold">
            {problem.number}. {problem.title}
          </span>
          <span className={cn('hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline', DIFF_CLASS[problem.difficulty])}>
            {problem.difficulty}
          </span>
          {isSolved && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            className="hidden h-7 gap-1 px-2 text-xs text-primary hover:text-primary md:flex"
            onClick={() => navigate(`/ai-tutor?problem=${problem.id}&mode=${runResult?.status === 'wrong_answer' || runResult?.status === 'runtime_error' || runResult?.status === 'syntax_error' ? 'debug' : 'hint'}`)}
            title="Ask AI Tutor about this problem"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Tutor
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => toggleBookmark(problem.id)}
            title="Bookmark problem"
          >
            <Bookmark className={cn('h-4 w-4', isSaved && 'fill-amber-500 text-amber-500')} />
          </Button>
          <div className="flex items-center">
            <Button
              variant="outline"
              size="sm"
              disabled={isRunning}
              onClick={() => execute(false, false)}
              className="h-7 gap-1.5 rounded-r-none border-r-0 px-2.5 text-xs"
              title="Run sample tests (Ctrl+Enter)"
            >
              {isRunning ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Run
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isRunning}
                  className="h-7 rounded-l-none px-1.5"
                  aria-label="Run options"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => execute(false, false)}>
                  <Play className="h-3.5 w-3.5" />
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">Run Tests</span>
                    <span className="text-[10px] text-muted-foreground">Fast sample check (Ctrl+Enter)</span>
                  </div>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => execute(false, true)}>
                  <Activity className="h-3.5 w-3.5 text-primary" />
                  <div className="flex flex-col">
                    <span className="text-xs font-medium">Run &amp; Visualize</span>
                    <span className="text-[10px] text-muted-foreground">Step through errors &amp; output</span>
                  </div>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <Button
            size="sm"
            disabled={isRunning}
            onClick={() => execute(true, false)}
            className="h-7 gap-1.5 bg-emerald-600 px-3 text-xs text-white hover:bg-emerald-500"
            title="Submit all tests (Ctrl+Shift+Enter)"
          >
            <Send className="h-3 w-3" />
            Submit
          </Button>
        </div>
      </div>

      {/* Main Split Panels */}
      <div className="min-h-0 flex-1">
        <PanelGroup direction="horizontal">
          {/* LEFT: Problem / Hints / Editorial / Notes / History */}
          <Panel defaultSize={42} minSize={28}>
            <div className="flex h-full flex-col border-r border-border bg-card">
              <div className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-b border-border px-2 pt-1.5">
                {(
                  [
                    { id: 'description', label: 'Description', icon: FileText },
                    { id: 'visualize', label: 'Visualize', icon: Activity },
                    { id: 'hints', label: 'Hints', icon: Lightbulb },
                    { id: 'editorial', label: 'Editorial', icon: BookOpen },
                    { id: 'notes', label: 'Notes', icon: StickyNote },
                    { id: 'history', label: 'History', icon: History },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setLeftTab(t.id)}
                    className={cn(
                      'flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition-colors',
                      leftTab === t.id
                        ? 'border-primary text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <t.icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed">
                {leftTab === 'description' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-semibold', DIFF_CLASS[problem.difficulty])}>
                        {problem.difficulty}
                      </span>
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pattern.color }} />
                        {pattern.name}
                      </span>
                      {problem.tags.map((tag) => (
                        <span key={tag} className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="prose prose-sm max-w-none dark:prose-invert">
                      <ReactMarkdown>{problem.description}</ReactMarkdown>
                    </div>

                    <div className="space-y-3">
                      {problem.examples.map((ex, i) => (
                        <div key={i} className="rounded-lg border border-border bg-muted/40 p-3.5 font-mono text-xs">
                          <p className="mb-1.5 font-sans text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Example {i + 1}
                          </p>
                          <p><span className="text-muted-foreground">Input: </span>{ex.input}</p>
                          <p className="mt-0.5"><span className="text-muted-foreground">Output: </span>{ex.output}</p>
                          {ex.explanation && (
                            <p className="mt-1.5 font-sans text-xs text-muted-foreground">{ex.explanation}</p>
                          )}
                        </div>
                      ))}
                    </div>

                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        Constraints
                      </h3>
                      <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                        {problem.constraints.map((c, i) => (
                          <li key={i} className="font-mono">{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {leftTab === 'visualize' && (
                  <InlineVisualizerCard
                    problem={problem}
                    runResult={runResult}
                    selectedCaseIdx={selectedCaseIdx}
                  />
                )}

                {leftTab === 'hints' && (
                  <div className="space-y-4">
                    <div className="rounded-lg border border-primary/20 bg-primary/5 p-3.5 text-xs text-muted-foreground">
                      <p className="font-semibold text-foreground">Socratic Hint Mode</p>
                      <p className="mt-1">Reveal one layer at a time so your brain builds the intuition instead of skipping straight to the answer.</p>
                    </div>
                    {problem.hints.map((hint, i) => {
                      const unlocked = i < revealedHints;
                      const titles = ['Hint 1 · Intuition', 'Hint 2 · Pattern & Data Structure', 'Hint 3 · Pseudocode Step'];
                      return (
                        <div key={i} className="rounded-xl border border-border bg-muted/30 p-4">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-foreground">{titles[i]}</span>
                            {!unlocked && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs"
                                disabled={i > revealedHints}
                                onClick={() => setRevealedHints(i + 1)}
                              >
                                <Eye className="h-3 w-3" />
                                Reveal
                              </Button>
                            )}
                          </div>
                          {unlocked ? (
                            <p className="mt-2.5 text-sm leading-relaxed text-foreground/90">{hint}</p>
                          ) : (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                              <Lock className="h-3 w-3" />
                              {i > revealedHints ? 'Reveal the previous hint first.' : 'Hidden until you are ready.'}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {leftTab === 'editorial' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs">
                        Time: {problem.timeComplexity}
                      </span>
                      <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs">
                        Space: {problem.spaceComplexity}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-foreground/90">{problem.editorial.summary}</p>
                    <ol className="list-decimal space-y-1.5 pl-5 text-sm text-muted-foreground">
                      {problem.editorial.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                    <div className="overflow-hidden rounded-xl border border-border">
                      <div className="flex items-center justify-between border-b border-border bg-muted/50 px-3 py-2">
                        <span className="font-mono text-xs text-muted-foreground">Optimal Solution (JS)</span>
                        <div className="flex gap-1.5">
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-6 px-2 text-xs"
                            onClick={() => {
                              navigator.clipboard.writeText(problem.editorial.code);
                              toast.success('Solution copied');
                            }}
                          >
                            <Copy className="h-3 w-3" /> Copy
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-6 px-2 text-xs"
                            onClick={() => {
                              setCode(problem.editorial.code);
                              toast.info('Solution loaded into editor');
                            }}
                          >
                            Load
                          </Button>
                        </div>
                      </div>
                      <pre className="overflow-x-auto bg-background p-4 font-mono text-xs leading-relaxed">
                        <code>{problem.editorial.code}</code>
                      </pre>
                    </div>
                  </div>
                )}

                {leftTab === 'notes' && (
                  <div className="flex h-full flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-muted-foreground">Markdown notes saved automatically per problem.</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() => setShowNotePreview((v) => !v)}
                      >
                        {showNotePreview ? 'Edit' : 'Preview'}
                      </Button>
                    </div>
                    {showNotePreview ? (
                      <div className="prose prose-sm min-h-[240px] max-w-none rounded-lg border border-border bg-muted/20 p-4 dark:prose-invert">
                        <ReactMarkdown>{notes[problem.id] || '*No notes yet.*'}</ReactMarkdown>
                      </div>
                    ) : (
                      <textarea
                        value={notes[problem.id] ?? ''}
                        onChange={(e) => saveNote(problem.id, e.target.value)}
                        placeholder={'Write your key takeaway, edge cases, or complexity notes...\n\nExample:\n- Pattern: Hash Map complement lookup\n- Gotcha: cannot reuse the same index'}
                        className="min-h-[280px] flex-1 resize-none rounded-lg border border-input bg-background p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                      />
                    )}
                  </div>
                )}

                {leftTab === 'history' && (
                  <div className="space-y-2.5">
                    {historyList.length === 0 ? (
                      <p className="py-10 text-center text-xs text-muted-foreground">
                        No submissions yet. Press <strong>Submit</strong> to record an attempt.
                      </p>
                    ) : (
                      historyList.map((sub) => (
                        <div
                          key={sub.id}
                          className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            {sub.status === 'accepted' ? (
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <XCircle className="h-4 w-4 text-rose-500" />
                            )}
                            <div>
                              <p className="font-semibold capitalize text-foreground">
                                {sub.status.replace('_', ' ')} ({sub.passed}/{sub.total})
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {new Date(sub.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-muted-foreground">{sub.runtimeMs} ms</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          </Panel>

          <PanelResizeHandle className="w-1 bg-border" />

          {/* RIGHT: Code Editor + Test Console */}
          <Panel defaultSize={58} minSize={35}>
            <PanelGroup direction="vertical">
              {/* Editor */}
              <Panel defaultSize={64} minSize={30}>
                <div className="flex h-full flex-col bg-background">
                  <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-muted/30 px-3">
                    <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      JavaScript (Web Worker)
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        onClick={() => editorRef.current?.getAction('editor.action.formatDocument')?.run()}
                      >
                        Format
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        onClick={() => {
                          resetDraft(problem.id, problem.starterCode);
                          setCode(problem.starterCode);
                          toast.info('Reset to starter template');
                        }}
                      >
                        <RotateCcw className="h-3 w-3" /> Reset
                      </Button>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1">
                    <Editor
                      theme={effectiveTheme}
                      language="javascript"
                      value={code}
                      onChange={(val) => setCode(val ?? '')}
                      onMount={(editor) => {
                        editorRef.current = editor;
                      }}
                      options={{
                        fontSize,
                        tabSize,
                        wordWrap: wordWrap ? 'on' : 'off',
                        minimap: { enabled: minimap },
                        fontFamily: "'JetBrains Mono', Menlo, Monaco, monospace",
                        fontLigatures: true,
                        scrollBeyondLastLine: false,
                        automaticLayout: true,
                        padding: { top: 12, bottom: 12 },
                        smoothScrolling: true,
                        bracketPairColorization: { enabled: true },
                      }}
                    />
                  </div>
                </div>
              </Panel>

              <PanelResizeHandle className="h-1 bg-border" />

              {/* Test Runner / Output */}
              <Panel defaultSize={36} minSize={18}>
                <div className="flex h-full flex-col bg-card">
                  {/* Console Header */}
                  <div className="flex h-9 shrink-0 items-center justify-between border-b border-border bg-muted/30 px-2">
                    <div className="flex items-center gap-1 text-xs font-medium">
                      <button
                        onClick={() => setConsoleTab('cases')}
                        className={cn(
                          'flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors',
                          consoleTab === 'cases' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Terminal className="h-3.5 w-3.5" />
                        Test Cases
                      </button>
                      <button
                        onClick={() => setConsoleTab('trace')}
                        className={cn(
                          'flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors',
                          consoleTab === 'trace' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                        )}
                      >
                        <Activity className="h-3.5 w-3.5 text-primary" />
                        Execution Trace
                      </button>
                      {runResult && (
                        <span
                          className={cn(
                            'ml-1 hidden rounded-full px-2 py-0.5 text-[10px] font-semibold sm:inline',
                            runResult.status === 'accepted'
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          )}
                        >
                          {runResult.status === 'accepted'
                            ? `Accepted · ${runResult.passedCount}/${runResult.totalCount}`
                            : `${runResult.passedCount}/${runResult.totalCount} Passed`}
                          {' · '}
                          {runResult.totalRuntimeMs}ms
                        </span>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 gap-1 px-2 text-[11px]"
                      onClick={() => {
                        setConsoleTab('cases');
                        setShowAddCase((v) => !v);
                      }}
                    >
                      <Plus className="h-3 w-3" /> Custom Case
                    </Button>
                  </div>

                  {/* Spaced repetition prompt on Accepted */}
                  {justAccepted && (
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-500/20 bg-emerald-500/8 px-3 py-2 text-xs">
                      <span className="font-medium text-emerald-600 dark:text-emerald-400">
                        How confident did this feel? Schedule next review:
                      </span>
                      <div className="flex gap-1.5">
                        {CONFIDENCE_OPTIONS.map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => {
                              rateConfidence(problem.id, opt.id);
                              setJustAccepted(false);
                              toast.success(`Scheduled review in ${opt.sub}`);
                            }}
                            className={cn('rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors', opt.cls)}
                          >
                            {opt.label} ({opt.sub})
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Body */}
                  <div className="flex-1 overflow-y-auto p-3 text-xs">
                    {consoleTab === 'trace' ? (
                      !runResult ? (
                        <div className="flex h-full flex-col items-center justify-center gap-2 py-6 text-center text-muted-foreground">
                          <Activity className="h-6 w-6 opacity-40" />
                          <p className="text-xs">
                            Click <strong>Run ▾ → Run &amp; Visualize</strong> to trace execution step-by-step for both errors and passing cases.
                          </p>
                          <Button size="sm" variant="outline" className="mt-1 h-7 text-xs" onClick={() => execute(false, true)}>
                            <Play className="h-3 w-3" /> Run &amp; Visualize
                          </Button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Trace Controls & Case Picker */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1">
                              {runResult.results.map((r, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    setSelectedCaseIdx(idx);
                                    setTraceStepIdx(0);
                                    setIsPlayingTrace(false);
                                  }}
                                  className={cn(
                                    'flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-medium',
                                    selectedCaseIdx === idx
                                      ? 'border-primary bg-primary/10 text-foreground'
                                      : 'border-border text-muted-foreground hover:text-foreground'
                                  )}
                                >
                                  <span className={cn('h-1.5 w-1.5 rounded-full', r.passed ? 'bg-emerald-500' : 'bg-rose-500')} />
                                  {r.hidden ? `Hidden ${idx + 1}` : r.label}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                size="icon-sm"
                                variant="outline"
                                className="h-6 w-6"
                                disabled={traceStepIdx <= 0}
                                onClick={() => {
                                  setIsPlayingTrace(false);
                                  setTraceStepIdx((i) => Math.max(0, i - 1));
                                }}
                              >
                                <ChevronLeft className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-6 gap-1 px-2 text-[10px]"
                                onClick={() => {
                                  if (traceStepIdx >= traceSteps.length - 1) setTraceStepIdx(0);
                                  setIsPlayingTrace((p) => !p);
                                }}
                              >
                                {isPlayingTrace ? <Pause className="h-2.5 w-2.5" /> : <Play className="h-2.5 w-2.5" />}
                                {traceStepIdx + 1}/{traceSteps.length}
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="outline"
                                className="h-6 w-6"
                                disabled={traceStepIdx >= traceSteps.length - 1}
                                onClick={() => {
                                  setIsPlayingTrace(false);
                                  setTraceStepIdx((i) => Math.min(traceSteps.length - 1, i + 1));
                                }}
                              >
                                <ChevronRight className="h-3 w-3" />
                              </Button>
                              {PATTERN_DEFAULT_VISUALIZER[problem.pattern] && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-6 px-2 text-[10px] text-primary"
                                  onClick={() => navigate(`/visualizer?algo=${PATTERN_DEFAULT_VISUALIZER[problem.pattern]}`)}
                                >
                                  Pattern Visualizer →
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* Step Timeline */}
                          <div className="space-y-1.5">
                            {traceSteps.map((step, i) => {
                              const visible = i <= traceStepIdx;
                              const active = i === traceStepIdx;
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  onClick={() => {
                                    setIsPlayingTrace(false);
                                    setTraceStepIdx(i);
                                  }}
                                  className={cn(
                                    'block w-full rounded-lg border p-2.5 text-left transition-all',
                                    !visible && 'opacity-35',
                                    active && 'ring-1 ring-primary/40',
                                    step.kind === 'error'
                                      ? 'border-rose-500/30 bg-rose-500/8'
                                      : step.kind === 'success'
                                        ? 'border-emerald-500/30 bg-emerald-500/8'
                                        : step.kind === 'warning'
                                          ? 'border-amber-500/30 bg-amber-500/8'
                                          : 'border-border bg-muted/30'
                                  )}
                                >
                                  <p className={cn(
                                    'font-semibold',
                                    step.kind === 'error' && 'text-rose-500',
                                    step.kind === 'success' && 'text-emerald-500',
                                    step.kind === 'warning' && 'text-amber-500'
                                  )}>
                                    {step.title}
                                    {step.line ? (
                                      <span className="ml-2 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                                        Line {step.line}
                                      </span>
                                    ) : null}
                                  </p>
                                  <pre className="mt-1 whitespace-pre-wrap break-all font-mono text-[11px] text-foreground/85">
                                    {step.detail}
                                  </pre>
                                  {step.codeSnippet && (
                                    <div className="mt-1.5 rounded border border-rose-500/25 bg-background px-2 py-1 font-mono text-[11px] text-rose-400">
                                      {step.line ? `${step.line} | ` : ''}{step.codeSnippet}
                                    </div>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )
                    ) : showAddCase ? (
                      <div className="space-y-2.5 rounded-lg border border-border bg-muted/20 p-3">
                        <p className="font-medium text-foreground">Add Custom Test Case (JSON)</p>
                        <input
                          value={customArgsRaw}
                          onChange={(e) => setCustomArgsRaw(e.target.value)}
                          placeholder='Args array, e.g. [[2, 7, 11, 15], 9]'
                          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                        />
                        <input
                          value={customExpectedRaw}
                          onChange={(e) => setCustomExpectedRaw(e.target.value)}
                          placeholder='Expected output, e.g. [0, 1]'
                          className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 font-mono text-xs outline-none focus:ring-2 focus:ring-ring"
                        />
                        <div className="flex gap-2">
                          <Button size="sm" className="h-7 text-xs" onClick={handleAddCustomCase}>Add</Button>
                          <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setShowAddCase(false)}>Cancel</Button>
                        </div>
                      </div>
                    ) : runResult?.fatalError && runResult.results.length === 0 ? (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 font-mono text-xs text-rose-500">
                        {runResult.fatalError}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* Case pills */}
                        <div className="flex flex-wrap gap-1.5">
                          {(runResult ? runResult.results : visibleCases).map((item, idx) => {
                            const hasRes = !!runResult;
                            const passed = hasRes && 'passed' in item ? item.passed : undefined;
                            const isHidden = 'hidden' in item && item.hidden;
                            const label = item.label || `Case ${idx + 1}`;
                            return (
                              <button
                                key={idx}
                                onClick={() => setSelectedCaseIdx(idx)}
                                className={cn(
                                  'flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors',
                                  selectedCaseIdx === idx
                                    ? 'border-primary bg-primary/10 text-foreground'
                                    : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                                )}
                              >
                                {passed === true && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                                {passed === false && <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />}
                                {isHidden ? 'Hidden' : label}
                              </button>
                            );
                          })}
                        </div>

                        {/* Selected case detail */}
                        {activeResult ? (
                          <div className="space-y-2 font-mono">
                            {activeResult.error && (
                              <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-500">
                                {activeResult.error}
                              </div>
                            )}
                            {!activeResult.hidden ? (
                              <>
                                <div className="rounded-lg bg-muted/50 p-2.5">
                                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Input</span>
                                  <p className="mt-0.5 break-all">{activeResult.args.map(formatValue).join(', ')}</p>
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                  <div className="rounded-lg bg-muted/50 p-2.5">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Expected</span>
                                    <p className="mt-0.5 break-all text-emerald-600 dark:text-emerald-400">
                                      {formatValue(activeResult.expected)}
                                    </p>
                                  </div>
                                  <div className="rounded-lg bg-muted/50 p-2.5">
                                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Actual</span>
                                    <p
                                      className={cn(
                                        'mt-0.5 break-all',
                                        activeResult.passed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                                      )}
                                    >
                                      {activeResult.error ? 'Error' : formatValue(activeResult.actual)}
                                    </p>
                                  </div>
                                </div>
                              </>
                            ) : (
                              <p className="rounded-lg bg-muted/40 p-3 font-sans text-xs text-muted-foreground">
                                Hidden edge-case test: {activeResult.passed ? 'Passed ✓' : 'Failed ✗'} ({activeResult.runtimeMs} ms)
                              </p>
                            )}
                            {activeResult.logs.length > 0 && (
                              <div className="rounded-lg border border-border bg-background p-2.5">
                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Console stdout</span>
                                <pre className="mt-1 whitespace-pre-wrap text-[11px] text-foreground/80">
                                  {activeResult.logs.join('\n')}
                                </pre>
                              </div>
                            )}
                          </div>
                        ) : activeSample ? (
                          <div className="space-y-2 font-mono">
                            <div className="flex items-start justify-between rounded-lg bg-muted/50 p-2.5">
                              <div>
                                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Input</span>
                                <p className="mt-0.5 break-all">{activeSample.args.map(formatValue).join(', ')}</p>
                              </div>
                              {activeSample.id.startsWith('custom-') && (
                                <button
                                  onClick={() => {
                                    saveCustomCases(
                                      problem.id,
                                      customCases.filter((c) => c.id !== activeSample.id)
                                    );
                                    setSelectedCaseIdx(0);
                                  }}
                                  className="rounded p-1 text-muted-foreground hover:text-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                            <div className="rounded-lg bg-muted/50 p-2.5">
                              <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Expected</span>
                              <p className="mt-0.5 break-all">{formatValue(activeSample.expected)}</p>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </Panel>
            </PanelGroup>
          </Panel>
        </PanelGroup>
      </div>
      {/* Slide-out Problem Queue Drawer */}
      {showProblemList && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setShowProblemList(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col border-r border-border bg-card shadow-2xl">
            <div className="flex h-12 items-center justify-between border-b border-border px-4">
              <div>
                <p className="text-sm font-semibold text-foreground">Problem Queue</p>
                <p className="text-[11px] text-muted-foreground">
                  {solvedIds.length}/{PROBLEMS.length} solved
                </p>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={() => setShowProblemList(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="border-b border-border p-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  autoFocus
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  placeholder="Filter problems..."
                  className="h-8 w-full rounded-md border border-input bg-background pl-8 pr-3 text-xs outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {PROBLEMS.filter((p) => {
                const q = listQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  p.title.toLowerCase().includes(q) ||
                  String(p.number) === q ||
                  PATTERN_MAP[p.pattern].name.toLowerCase().includes(q)
                );
              }).map((p) => {
                const done = solvedIds.includes(p.id);
                const active = p.id === problem.id;
                return (
                  <button
                    key={p.id}
                    onClick={() => {
                      navigate(`/problems/${p.id}`);
                      setShowProblemList(false);
                    }}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors',
                      active
                        ? 'bg-primary/15 font-semibold text-foreground'
                        : 'text-foreground/85 hover:bg-muted'
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CheckCircle2
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          done ? 'text-emerald-500' : 'text-muted-foreground/30'
                        )}
                      />
                      <span className="font-mono text-muted-foreground">{p.number}.</span>
                      <span className="truncate">{p.title}</span>
                    </span>
                    <span
                      className={cn(
                        'ml-2 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold',
                        DIFF_CLASS[p.difficulty]
                      )}
                    >
                      {p.difficulty}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between border-t border-border p-3 text-xs">
              <Button
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  setShowProblemList(false);
                  navigate('/dashboard');
                }}
              >
                Dashboard
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs"
                onClick={() => {
                  setShowProblemList(false);
                  navigate('/problems');
                }}
              >
                All Problems →
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
