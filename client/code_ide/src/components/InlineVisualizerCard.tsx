import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import {
  PATTERN_DEFAULT_VISUALIZER,
  VISUALIZER_CATALOG,
  generateBinarySearchSteps,
  generateBubbleSortSteps,
  generateInsertionSortSteps,
  generateSlidingWindowSteps,
  generateTwoPointerSteps,
  type ArrayStep,
} from '@/data/visualizers';
import { formatValue } from '@/services/runner/jsWorkerRunner';
import type { Problem, RunnerResult } from '@/types/dsa';
import { cn } from '@/lib/utils';

interface InlineVisualizerCardProps {
  problem: Problem;
  runResult: RunnerResult | null;
  selectedCaseIdx: number;
}

function deriveNumericInput(
  problem: Problem,
  runResult: RunnerResult | null,
  caseIndex: number
): { array: number[]; param?: number } | null {
  const tc = runResult?.results[caseIndex] ?? problem.testCases[0];
  if (!tc || tc.hidden) return null;
  const first = tc.args[0];
  if (Array.isArray(first) && first.length >= 2 && first.every((x) => typeof x === 'number')) {
    const second = typeof tc.args[1] === 'number' ? tc.args[1] : undefined;
    return { array: first.slice(0, 12), param: second };
  }
  return null;
}

function buildGenericFallbackSteps(
  problem: Problem,
  runResult: RunnerResult | null,
  caseIndex: number
): { label: string; value: number; display: string; active?: boolean; found?: boolean; error?: boolean }[][] {
  const tc = runResult?.results[caseIndex] ?? problem.testCases[0];
  const raw = tc?.args[0];
  const items: string[] = Array.isArray(raw)
    ? raw.slice(0, 10).map((x) => (typeof x === 'object' ? JSON.stringify(x) : String(x)))
    : typeof raw === 'string'
      ? raw.slice(0, 10).split('')
      : raw !== undefined
        ? [String(raw)]
        : ['input'];

  const resCase = runResult?.results[caseIndex];
  const hasError = !!resCase?.error || runResult?.status === 'syntax_error';
  const passed = resCase?.passed ?? false;

  return items.map((_, step) =>
    items.map((txt, idx) => ({
      label: `[${idx}]`,
      value: Math.max(20, ((idx + 2) / (items.length + 2)) * 90),
      display: txt.length > 5 ? `${txt.slice(0, 4)}…` : txt,
      active: idx === step && !hasError,
      found: step === items.length - 1 && passed && idx === step,
      error: step === items.length - 1 && hasError && idx === step,
    }))
  );
}

export default function InlineVisualizerCard({
  problem,
  runResult,
  selectedCaseIdx,
}: InlineVisualizerCardProps) {
  const navigate = useNavigate();
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speedMs, setSpeedMs] = useState(650);

  const vizId = PATTERN_DEFAULT_VISUALIZER[problem.pattern];
  const vizMeta = vizId ? VISUALIZER_CATALOG.find((v) => v.id === vizId) : undefined;
  const derived = useMemo(
    () => deriveNumericInput(problem, runResult, selectedCaseIdx),
    [problem, runResult, selectedCaseIdx]
  );

  const arraySteps: ArrayStep[] = useMemo(() => {
    if (!vizMeta || vizMeta.id === 'grid-search') return [];
    const arr = derived?.array ?? vizMeta.defaultArray ?? [2, 5, 9, 14, 18, 23];
    const p = derived?.param ?? vizMeta.defaultParam ?? 0;

    if (vizMeta.id === 'binary-search') return generateBinarySearchSteps(arr, p);
    if (vizMeta.id === 'two-pointers') return generateTwoPointerSteps(arr, p);
    if (vizMeta.id === 'sliding-window') return generateSlidingWindowSteps(arr, p);
    if (vizMeta.id === 'bubble-sort') return generateBubbleSortSteps(arr);
    return generateInsertionSortSteps(arr);
  }, [vizMeta, derived]);

  const useArrayStage = arraySteps.length > 0;
  const fallbackFrames = useMemo(
    () => (useArrayStage ? [] : buildGenericFallbackSteps(problem, runResult, selectedCaseIdx)),
    [useArrayStage, problem, runResult, selectedCaseIdx]
  );

  const totalSteps = useArrayStage ? arraySteps.length : Math.max(1, fallbackFrames.length);
  const safeIdx = Math.min(stepIdx, totalSteps - 1);

  useEffect(() => {
    setStepIdx(0);
    setPlaying(true);
  }, [problem.id, selectedCaseIdx, runResult]);

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= totalSteps - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStepIdx((i) => i + 1), speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, safeIdx, totalSteps, speedMs]);

  const tc = runResult?.results[selectedCaseIdx];
  const currentArrayStep = arraySteps[safeIdx];
  const maxVal = currentArrayStep
    ? Math.max(1, ...currentArrayStep.array.map((n) => Math.abs(n)))
    : 1;

  return (
    <div className="space-y-4">
      {/* Run Status Banner */}
      {runResult && (
        <div
          className={cn(
            'flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs',
            runResult.status === 'accepted'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
              : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          )}
        >
          {runResult.status === 'accepted' ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              {runResult.status === 'accepted'
                ? `Accepted (${runResult.passedCount}/${runResult.totalCount} passed) — watch how the pattern works`
                : runResult.status === 'syntax_error'
                  ? `Syntax Error${runResult.fatalErrorLine ? ` on Line ${runResult.fatalErrorLine}` : ''}`
                  : `${runResult.passedCount}/${runResult.totalCount} passed — ${tc?.error ? `Error on Line ${tc.errorLine ?? '?'}` : 'Output mismatch'}`}
            </p>
            {(runResult.fatalError || tc?.error) && (
              <p className="mt-0.5 truncate font-mono text-[11px] opacity-90">
                {runResult.fatalError || tc?.error}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Animated Stage Card (matches VisualizerPage bar design) */}
      <div className="rounded-2xl border border-border bg-background/70 p-4">
        {/* Top Row: Controls + Speed */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1">
            <Button
              size="icon-sm"
              variant="outline"
              className="h-7 w-7"
              disabled={safeIdx === 0}
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              title="Previous step"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="sm"
              className="h-7 gap-1 px-2.5 text-[11px]"
              onClick={() => {
                if (safeIdx >= totalSteps - 1) setStepIdx(0);
                setPlaying((p) => !p);
              }}
            >
              {playing ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {playing ? 'Pause' : 'Play'}
            </Button>
            <Button
              size="icon-sm"
              variant="outline"
              className="h-7 w-7"
              disabled={safeIdx >= totalSteps - 1}
              onClick={() => {
                setPlaying(false);
                setStepIdx((i) => Math.min(totalSteps - 1, i + 1));
              }}
              title="Next step"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              className="h-7 w-7"
              onClick={() => {
                setPlaying(false);
                setStepIdx(0);
              }}
              title="Reset"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          </div>

          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span>Speed</span>
            <input
              type="range"
              min={150}
              max={1200}
              step={50}
              value={1350 - speedMs}
              onChange={(e) => setSpeedMs(1350 - Number(e.target.value))}
              className="w-20 accent-primary"
            />
          </label>
        </div>

        {/* Bar Stage */}
        {useArrayStage && currentArrayStep ? (
          <div className="flex min-h-[210px] items-end justify-center gap-1.5 px-1 pb-2 pt-7">
            {currentArrayStep.array.map((val, idx) => {
              const isFound = currentArrayStep.found === idx;
              const isActive = currentArrayStep.active?.includes(idx);
              const isComparing = currentArrayStep.comparing?.includes(idx);
              const isSorted = currentArrayStep.sorted?.includes(idx);
              const inWindow =
                currentArrayStep.windowRange &&
                idx >= currentArrayStep.windowRange[0] &&
                idx <= currentArrayStep.windowRange[1];
              const pointerLabels = currentArrayStep.pointers
                ? Object.entries(currentArrayStep.pointers)
                    .filter(([, pIdx]) => pIdx === idx)
                    .map(([name]) => name)
                : [];
              const heightPct = Math.max(14, Math.round((Math.abs(val) / maxVal) * 100));

              return (
                <div
                  key={idx}
                  className={cn(
                    'relative flex h-40 max-w-14 flex-1 flex-col items-center justify-end rounded-lg px-0.5 pb-1 transition-colors',
                    inWindow && 'bg-primary/8 ring-1 ring-primary/30'
                  )}
                >
                  {pointerLabels.length > 0 && (
                    <span className="absolute -top-6 rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground shadow-sm">
                      {pointerLabels.join(',')}
                    </span>
                  )}
                  <span className="mb-1 font-mono text-[11px] font-semibold text-foreground">
                    {val}
                  </span>
                  <div
                    className={cn(
                      'w-full rounded-t-md transition-all duration-300',
                      isFound && 'bg-emerald-500',
                      !isFound && isActive && 'bg-primary',
                      !isFound && !isActive && isComparing && 'bg-amber-500',
                      !isFound && !isActive && !isComparing && isSorted && 'bg-emerald-500/70',
                      !isFound && !isActive && !isComparing && !isSorted && 'bg-muted-foreground/30'
                    )}
                    style={{ height: `${heightPct * 0.7}%` }}
                  />
                  <span className="mt-1 font-mono text-[10px] text-muted-foreground">[{idx}]</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-[190px] items-end justify-center gap-1.5 px-1 pb-2 pt-7">
            {(fallbackFrames[safeIdx] ?? []).map((cell, idx) => (
              <div
                key={idx}
                className={cn(
                  'relative flex h-36 max-w-14 flex-1 flex-col items-center justify-end rounded-lg px-0.5 pb-1 transition-colors',
                  cell.active && 'bg-primary/10 ring-1 ring-primary/35',
                  cell.error && 'bg-rose-500/10 ring-1 ring-rose-500/40',
                  cell.found && 'bg-emerald-500/10 ring-1 ring-emerald-500/40'
                )}
              >
                {cell.active && (
                  <span className="absolute -top-6 rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground">
                    i={idx}
                  </span>
                )}
                <span className="mb-1 truncate max-w-full font-mono text-[10px] font-semibold text-foreground">
                  {cell.display}
                </span>
                <div
                  className={cn(
                    'w-full rounded-t-md transition-all duration-300',
                    cell.error && 'bg-rose-500',
                    cell.found && 'bg-emerald-500',
                    !cell.error && !cell.found && cell.active && 'bg-primary',
                    !cell.error && !cell.found && !cell.active && 'bg-muted-foreground/30'
                  )}
                  style={{ height: `${cell.value * 0.65}%` }}
                />
                <span className="mt-1 font-mono text-[10px] text-muted-foreground">{cell.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Scrubber */}
        <div className="mt-3 flex items-center gap-3">
          <span className="font-mono text-[10px] text-muted-foreground">0</span>
          <input
            type="range"
            min={0}
            max={Math.max(0, totalSteps - 1)}
            value={safeIdx}
            onChange={(e) => {
              setPlaying(false);
              setStepIdx(Number(e.target.value));
            }}
            className="flex-1 accent-primary"
            aria-label="Visualizer timeline scrubber"
          />
          <span className="font-mono text-[10px] text-muted-foreground">
            {Math.max(0, totalSteps - 1)}
          </span>
        </div>

        {/* Step Message & Variable Badges */}
        <div className="mt-3 space-y-2 border-t border-border pt-3">
          <p className="text-xs font-semibold leading-relaxed text-foreground">
            {useArrayStage && currentArrayStep
              ? currentArrayStep.message
              : tc
                ? tc.error
                  ? `Error during execution: ${tc.error}`
                  : tc.passed
                    ? `Step ${safeIdx + 1}/${totalSteps}: Output matched expected ${formatValue(tc.expected)}.`
                    : `Step ${safeIdx + 1}/${totalSteps}: Got ${formatValue(tc.actual)}, expected ${formatValue(tc.expected)}.`
                : `Scanning ${problem.title} input step ${safeIdx + 1} of ${totalSteps}.`}
          </p>
          <div className="flex flex-wrap gap-1.5">
            {useArrayStage && currentArrayStep ? (
              Object.entries(currentArrayStep.vars).map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground"
                >
                  <span className="text-foreground">{k}</span> = {v}
                </span>
              ))
            ) : (
              <>
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  <span className="text-foreground">step</span> = {safeIdx + 1}/{totalSteps}
                </span>
                {tc && !tc.hidden && (
                  <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                    <span className="text-foreground">expected</span> = {formatValue(tc.expected)}
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info & Full Visualizer Link */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>
          {vizMeta
            ? `Pattern animation: ${vizMeta.name} (${vizMeta.timeComplexity})`
            : `Live step view for ${problem.title}`}
        </span>
        {vizMeta && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-primary"
            onClick={() => navigate(`/visualizer?algo=${vizMeta.id}`)}
          >
            Full Visualizer <ArrowRight className="h-3 w-3" />
          </Button>
        )}
      </div>
    </div>
  );
}
