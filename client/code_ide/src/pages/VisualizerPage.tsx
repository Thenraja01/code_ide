import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eraser,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  VISUALIZER_CATALOG,
  VISUALIZER_CATEGORIES,
  generateBinarySearchSteps,
  generateBubbleSortSteps,
  generateInsertionSortSteps,
  generateSlidingWindowSteps,
  generateTwoPointerSteps,
  type ArrayStep,
  type VisualizerCategory,
  type VisualizerId,
  type VisualizerLevel,
  type VisualizerMeta,
} from '@/data/visualizers';
import { PROBLEMS } from '@/data/problems';
import { useProgressStore } from '@/store/useProgressStore';
import { cn } from '@/lib/utils';

// ─── Grid BFS/DFS Interactive Component ───────────────────────────────────────
const ROWS = 9;
const COLS = 15;
const START: [number, number] = [4, 2];
const END: [number, number] = [4, 12];

interface GridFrame {
  visited: Set<string>;
  frontier: Set<string>;
  frontierOrder: string[];
  path: Set<string>;
  message: string;
}

const cellKey = (r: number, c: number) => `${r},${c}`;

const GRID_PRESETS: Record<string, Set<string>> = {
  'Two Walls': new Set(['2,6', '3,6', '4,6', '5,6', '6,6', '2,9', '3,9', '4,9', '5,9']),
  'Open Grid': new Set(),
  Corridor: new Set([
    '1,5', '2,5', '3,5', '4,5', '5,5', '6,5', '7,5',
    '1,10', '2,10', '3,10', '4,10', '5,10', '6,10',
  ]),
  'Blocked': new Set([
    '0,7', '1,7', '2,7', '3,7', '4,7', '5,7', '6,7', '7,7', '8,7',
  ]),
};

function buildGridFrames(walls: Set<string>, mode: 'bfs' | 'dfs'): GridFrame[] {
  const frames: GridFrame[] = [];
  const visited = new Set<string>();
  const parent = new Map<string, string>();
  const startK = cellKey(START[0], START[1]);
  const endK = cellKey(END[0], END[1]);
  const list: [number, number][] = [START];
  visited.add(startK);
  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];

  frames.push({
    visited: new Set(visited),
    frontier: new Set([startK]),
    frontierOrder: [`(${START[0]},${START[1]})`],
    path: new Set(),
    message: `Start ${mode.toUpperCase()} at (${START[0]}, ${START[1]}). Goal: (${END[0]}, ${END[1]}).`,
  });

  let found = false;
  while (list.length > 0) {
    const [r, c] = mode === 'bfs' ? list.shift()! : list.pop()!;
    const curK = cellKey(r, c);
    if (curK === endK) {
      found = true;
      break;
    }

    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      const nk = cellKey(nr, nc);
      if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
      if (walls.has(nk) || visited.has(nk)) continue;
      visited.add(nk);
      parent.set(nk, curK);
      list.push([nr, nc]);
    }

    frames.push({
      visited: new Set(visited),
      frontier: new Set(list.map(([rr, cc]) => cellKey(rr, cc))),
      frontierOrder: list.slice(0, 10).map(([rr, cc]) => `(${rr},${cc})`),
      path: new Set(),
      message: `${mode.toUpperCase()} popped (${r}, ${c}) — visited: ${visited.size}, ${mode === 'bfs' ? 'queue' : 'stack'}: ${list.length}`,
    });
  }

  const path = new Set<string>();
  if (found) {
    let curr: string | undefined = endK;
    while (curr) {
      path.add(curr);
      curr = parent.get(curr);
    }
    frames.push({
      visited: new Set(visited),
      frontier: new Set(),
      frontierOrder: [],
      path,
      message: `Reached target! Path length: ${path.size - 1} steps (${mode === 'bfs' ? 'guaranteed shortest' : 'first path found'}).`,
    });
  } else {
    frames.push({
      visited: new Set(visited),
      frontier: new Set(),
      frontierOrder: [],
      path: new Set(),
      message: 'Target is unreachable — blocked by walls!',
    });
  }
  return frames;
}

function GridVisualizer({ meta }: { meta: VisualizerMeta }) {
  const [walls, setWalls] = useState<Set<string>>(() => new Set(GRID_PRESETS['Two Walls']));
  const [mode, setMode] = useState<'bfs' | 'dfs'>('bfs');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(90);

  const frames = useMemo(() => buildGridFrames(walls, mode), [walls, mode]);
  const safeIdx = Math.min(stepIdx, frames.length - 1);
  const current = frames[safeIdx];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [walls, mode]);

  useEffect(() => {
    if (!playing) return;
    if (safeIdx >= frames.length - 1) {
      setPlaying(false);
      return;
    }
    const t = window.setTimeout(() => setStepIdx((i) => i + 1), speedMs);
    return () => window.clearTimeout(t);
  }, [playing, safeIdx, frames.length, speedMs]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (safeIdx >= frames.length - 1) setStepIdx(0);
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((i) => Math.min(frames.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'r') {
        setPlaying(false);
        setStepIdx(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [safeIdx, frames.length]);

  const toggleWall = (r: number, c: number) => {
    const k = cellKey(r, c);
    if (k === cellKey(START[0], START[1]) || k === cellKey(END[0], END[1])) return;
    setWalls((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      {/* Controls & Presets */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant={mode === 'bfs' ? 'default' : 'outline'} onClick={() => setMode('bfs')}>
            BFS (Queue)
          </Button>
          <Button size="sm" variant={mode === 'dfs' ? 'default' : 'outline'} onClick={() => setMode('dfs')}>
            DFS (Stack)
          </Button>
          <span className="mx-1 hidden h-5 w-px bg-border sm:inline-block" />
          {Object.keys(GRID_PRESETS).map((preset) => (
            <button
              key={preset}
              onClick={() => setWalls(new Set(GRID_PRESETS[preset]))}
              className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              {preset}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={() => { setPlaying(false); setStepIdx((i) => Math.max(0, i - 1)); }} disabled={safeIdx === 0}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button size="sm" onClick={() => {
            if (safeIdx >= frames.length - 1) setStepIdx(0);
            setPlaying((p) => !p);
          }}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button size="sm" variant="outline" onClick={() => { setPlaying(false); setStepIdx((i) => Math.min(frames.length - 1, i + 1)); }} disabled={safeIdx >= frames.length - 1}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => { setPlaying(false); setStepIdx(0); }} title="Reset (R)">
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setWalls(new Set())} title="Clear Walls">
            <Eraser className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Visited Cells', value: current.visited.size },
          { label: mode === 'bfs' ? 'In Queue' : 'In Stack', value: current.frontier.size },
          { label: 'Path Length', value: current.path.size ? current.path.size - 1 : '—' },
          { label: 'Step', value: `${safeIdx + 1}/${frames.length}` },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl border border-border bg-card px-4 py-2.5">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{stat.label}</p>
            <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Stage + Pseudocode */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Click any cell to toggle a wall · Keys: Space, ←, →, R</span>
            <label className="flex items-center gap-2">
              <span>Speed</span>
              <input
                type="range"
                min={25}
                max={300}
                step={25}
                value={325 - speedMs}
                onChange={(e) => setSpeedMs(325 - Number(e.target.value))}
                className="w-20 accent-primary"
              />
            </label>
          </div>

          <div className="mx-auto max-w-2xl space-y-1">
            {Array.from({ length: ROWS }).map((_, r) => (
              <div
                key={r}
                className="grid gap-1"
                style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: COLS }).map((__, c) => {
                  const k = cellKey(r, c);
                  const isStart = r === START[0] && c === START[1];
                  const isEnd = r === END[0] && c === END[1];
                  const isWall = walls.has(k);
                  const isPath = current.path.has(k);
                  const isFrontier = current.frontier.has(k);
                  const isVisited = current.visited.has(k);

                  return (
                    <button
                      key={k}
                      onClick={() => toggleWall(r, c)}
                      className={cn(
                        'aspect-square rounded-[4px] border border-border/60 transition-all duration-150',
                        isStart && 'border-emerald-600 bg-emerald-500 text-[9px] font-bold text-white',
                        isEnd && 'border-rose-600 bg-rose-500 text-[9px] font-bold text-white',
                        !isStart && !isEnd && isWall && 'border-foreground bg-foreground/80',
                        !isStart && !isEnd && !isWall && isPath && 'scale-105 border-amber-500 bg-amber-400',
                        !isStart && !isEnd && !isWall && !isPath && isFrontier && 'border-primary bg-primary/65',
                        !isStart && !isEnd && !isWall && !isPath && !isFrontier && isVisited && 'bg-primary/20',
                        !isStart && !isEnd && !isWall && !isPath && !isFrontier && !isVisited && 'bg-muted/40 hover:bg-muted'
                      )}
                      title={`(${r}, ${c})`}
                    >
                      {isStart ? 'S' : isEnd ? 'E' : ''}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Timeline Scrubber */}
          <div className="mt-5 flex items-center gap-3">
            <span className="font-mono text-[10px] text-muted-foreground">0</span>
            <input
              type="range"
              min={0}
              max={Math.max(0, frames.length - 1)}
              value={safeIdx}
              onChange={(e) => {
                setPlaying(false);
                setStepIdx(Number(e.target.value));
              }}
              className="flex-1 accent-primary"
              aria-label="Timeline scrubber"
            />
            <span className="font-mono text-[10px] text-muted-foreground">{frames.length - 1}</span>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
            <p className="font-medium text-foreground">{current.message}</p>
            <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" /> Start</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-rose-500" /> End</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-primary/65" /> Frontier</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-primary/20" /> Visited</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-[2px] bg-amber-400" /> Path</span>
            </div>
          </div>
        </div>

        {/* Pseudocode + Frontier Queue/Stack Preview */}
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Pseudocode
            </h3>
            <div className="space-y-1 font-mono text-xs">
              {meta.pseudocode.map((line, i) => (
                <div
                  key={i}
                  className={cn(
                    'whitespace-pre rounded px-2.5 py-1.5',
                    current.path.size > 0 && i === 3
                      ? 'bg-emerald-500/15 font-semibold text-emerald-500'
                      : i === 2
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground'
                  )}
                >
                  {line}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {mode === 'bfs' ? 'Queue (FIFO Front → Back)' : 'Stack (LIFO Top ← Bottom)'}
            </h3>
            {current.frontierOrder.length === 0 ? (
              <p className="text-xs text-muted-foreground">Empty</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {current.frontierOrder.map((cell, i) => (
                  <span
                    key={`${cell}-${i}`}
                    className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-foreground"
                  >
                    {cell}
                  </span>
                ))}
                {current.frontier.size > 10 && (
                  <span className="px-1 py-0.5 font-mono text-[11px] text-muted-foreground">
                    +{current.frontier.size - 10} more
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Visualizer Page ─────────────────────────────────────────────────────
export default function VisualizerPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const solvedIds = useProgressStore((s) => s.solvedIds);

  const algoParam = searchParams.get('algo') as VisualizerId | null;
  const activeMeta = algoParam ? VISUALIZER_CATALOG.find((v) => v.id === algoParam) : undefined;
  const [showBrowser, setShowBrowser] = useState(!activeMeta);

  // Concept selector filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<VisualizerCategory | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<VisualizerLevel | 'all'>('all');
  const [complexityFilter, setComplexityFilter] = useState<string>('all');

  // Playback state for array visualizers
  const selectedMeta = activeMeta ?? VISUALIZER_CATALOG[0];
  const [arrayInput, setArrayInput] = useState((selectedMeta.defaultArray ?? []).join(', '));
  const [param, setParam] = useState<number>(selectedMeta.defaultParam ?? 0);
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(600);

  useEffect(() => {
    if (activeMeta) {
      setShowBrowser(false);
      if (activeMeta.id !== 'grid-search') {
        setArrayInput((activeMeta.defaultArray ?? []).join(', '));
        setParam(activeMeta.defaultParam ?? 0);
        setStepIdx(0);
        setPlaying(false);
      }
    }
  }, [activeMeta?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const openConcept = (id: VisualizerId) => {
    setSearchParams({ algo: id });
    setShowBrowser(false);
  };

  const complexities = useMemo(
    () => Array.from(new Set(VISUALIZER_CATALOG.map((v) => v.timeComplexity))),
    []
  );

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return VISUALIZER_CATALOG.filter((v) => {
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (levelFilter !== 'all' && v.level !== levelFilter) return false;
      if (complexityFilter !== 'all' && v.timeComplexity !== complexityFilter) return false;
      if (q) {
        return (
          v.name.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.useWhen.some((tag) => tag.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [search, categoryFilter, levelFilter, complexityFilter]);

  const parsedArray = useMemo(() => {
    const fallback = selectedMeta.defaultArray ?? [1, 2, 3, 4, 5];
    const nums = arrayInput
      .split(',')
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n))
      .slice(0, 14);
    return nums.length >= 2 ? nums : fallback;
  }, [arrayInput, selectedMeta.defaultArray]);

  const steps: ArrayStep[] = useMemo(() => {
    if (selectedMeta.id === 'binary-search') return generateBinarySearchSteps(parsedArray, param);
    if (selectedMeta.id === 'two-pointers') return generateTwoPointerSteps(parsedArray, param);
    if (selectedMeta.id === 'sliding-window') return generateSlidingWindowSteps(parsedArray, param);
    if (selectedMeta.id === 'bubble-sort') return generateBubbleSortSteps(parsedArray);
    return generateInsertionSortSteps(parsedArray);
  }, [selectedMeta.id, parsedArray, param]);

  const safeIdx = Math.min(stepIdx, steps.length - 1);
  const current = steps[safeIdx] ?? steps[0];

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [parsedArray, param]);

  useEffect(() => {
    if (!playing || showBrowser || selectedMeta.id === 'grid-search') return;
    if (safeIdx >= steps.length - 1) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStepIdx((i) => i + 1), speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, showBrowser, safeIdx, steps.length, speedMs, selectedMeta.id]);

  // Keyboard shortcuts for array visualizers
  useEffect(() => {
    if (showBrowser || selectedMeta.id === 'grid-search') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (safeIdx >= steps.length - 1) setStepIdx(0);
        setPlaying((p) => !p);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((i) => Math.min(steps.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setPlaying(false);
        setStepIdx((i) => Math.max(0, i - 1));
      } else if (e.key.toLowerCase() === 'r') {
        setPlaying(false);
        setStepIdx(0);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showBrowser, selectedMeta.id, safeIdx, steps.length]);

  const maxVal = Math.max(1, ...current.array.map((n) => Math.abs(n)));
  const relatedProblems = useMemo(
    () => PROBLEMS.filter((p) => p.pattern === selectedMeta.patternId),
    [selectedMeta.patternId]
  );
  const nextMeta = selectedMeta.nextConceptId
    ? VISUALIZER_CATALOG.find((v) => v.id === selectedMeta.nextConceptId)
    : undefined;

  const randomize = () => {
    const len = selectedMeta.id === 'bubble-sort' || selectedMeta.id === 'insertion-sort' ? 8 : 9;
    const arr = Array.from({ length: len }, () => Math.floor(Math.random() * 48) + 4);
    setArrayInput(arr.join(', '));
    if (selectedMeta.id === 'binary-search') setParam(arr[Math.floor(Math.random() * arr.length)]);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 p-6">
      {/* Header / Focus Bar */}
      {showBrowser ? (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Algorithm Visualizer</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Filter by topic, level, or complexity and pick a concept to step through interactively.
            </p>
          </div>
          {activeMeta && (
            <Button variant="outline" size="sm" onClick={() => setShowBrowser(false)}>
              Back to {activeMeta.name}
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowBrowser(true)}>
              <ArrowLeft className="h-3.5 w-3.5" />
              All Concepts
            </Button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base font-bold tracking-tight">{selectedMeta.name}</h1>
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  {selectedMeta.timeComplexity}
                </span>
                <span className="rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  {selectedMeta.level}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{selectedMeta.description}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setShowBrowser(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> Switch / Filter
          </Button>
        </div>
      )}

      {/* Concept Browser & Multi-Filter View */}
      {showBrowser ? (
        <div className="space-y-4">
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search algorithm, pattern, or use case (e.g. shortest path, sorted)..."
                  className="pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as VisualizerLevel | 'all')}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                </select>
                <select
                  value={complexityFilter}
                  onChange={(e) => setComplexityFilter(e.target.value)}
                  className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="all">All Complexities</option>
                  {complexities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setCategoryFilter('all')}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                  categoryFilter === 'all'
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                )}
              >
                All ({VISUALIZER_CATALOG.length})
              </button>
              {VISUALIZER_CATEGORIES.map((cat) => {
                const count = VISUALIZER_CATALOG.filter((v) => v.category === cat).length;
                return (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={cn(
                      'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      categoryFilter === cat
                        ? 'border-primary bg-primary text-primary-foreground'
                        : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {filteredCatalog.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <p className="text-sm font-medium">No visualizers match your filters</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('all');
                  setLevelFilter('all');
                  setComplexityFilter('all');
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCatalog.map((v) => {
                const matchCount = PROBLEMS.filter((p) => p.pattern === v.patternId).length;
                const isSelected = activeMeta?.id === v.id;
                return (
                  <button
                    key={v.id}
                    onClick={() => openConcept(v.id)}
                    className={cn(
                      'group flex flex-col justify-between rounded-xl border bg-card p-5 text-left transition-all hover:border-primary/50 hover:shadow-sm',
                      isSelected ? 'border-primary ring-1 ring-primary/30' : 'border-border'
                    )}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          {v.category}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-primary">
                          {v.timeComplexity}
                        </span>
                      </div>
                      <h2 className="mt-3 text-base font-bold text-foreground group-hover:text-primary">
                        {v.name}
                      </h2>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        {v.description}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {v.useWhen.map((tag) => (
                          <span key={tag} className="rounded bg-muted/60 px-2 py-0.5 text-[10px] text-muted-foreground">
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted-foreground">
                      <span>{v.level} · {matchCount} linked problem(s)</span>
                      <span className="flex items-center gap-1 font-semibold text-primary">
                        Open <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      ) : selectedMeta.id === 'grid-search' ? (
        <GridVisualizer meta={selectedMeta} />
      ) : (
        <div className="space-y-4">
          {/* Controls & Presets */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
              <div className="flex-1 space-y-1">
                <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Input Array (comma-separated)
                </label>
                <Input
                  value={arrayInput}
                  onChange={(e) => setArrayInput(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>
              {selectedMeta.paramLabel && (
                <div className="w-full space-y-1 sm:w-28">
                  <label className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                    {selectedMeta.paramLabel}
                  </label>
                  <Input
                    type="number"
                    value={param}
                    onChange={(e) => setParam(Number(e.target.value))}
                    className="font-mono text-xs"
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={randomize} title="Randomize">
                  <Shuffle className="h-3.5 w-3.5" />
                </Button>
                <Button size="sm" variant="outline" disabled={safeIdx === 0} onClick={() => { setPlaying(false); setStepIdx((i) => Math.max(0, i - 1)); }} title="Previous step (←)">
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (safeIdx >= steps.length - 1) setStepIdx(0);
                    setPlaying((p) => !p);
                  }}
                  title="Play / Pause (Space)"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {playing ? 'Pause' : 'Play'}
                </Button>
                <Button size="sm" variant="outline" disabled={safeIdx >= steps.length - 1} onClick={() => { setPlaying(false); setStepIdx((i) => Math.min(steps.length - 1, i + 1)); }} title="Next step (→)">
                  <ChevronRight className="h-4 w-4" />
                </Button>
                <Button size="sm" variant="ghost" onClick={() => { setPlaying(false); setStepIdx(0); }} title="Reset (R)">
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            {selectedMeta.presets && (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-2.5">
                <span className="text-[11px] font-medium text-muted-foreground">Presets:</span>
                {selectedMeta.presets.map((pr) => (
                  <button
                    key={pr.label}
                    onClick={() => {
                      setArrayInput(pr.array.join(', '));
                      if (pr.param !== undefined) setParam(pr.param);
                    }}
                    className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Live Operation Metrics Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: 'Comparisons', value: current.metrics.comparisons },
              {
                label: selectedMeta.id === 'insertion-sort' ? 'Shifts' : 'Swaps',
                value: current.metrics.swaps,
              },
              { label: 'Array Reads', value: current.metrics.reads },
              { label: 'Step', value: `${safeIdx + 1}/${steps.length}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-border bg-card px-4 py-2.5">
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">{stat.label}</p>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Stage + Pseudocode */}
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="flex flex-col rounded-xl border border-border bg-card p-5 lg:col-span-2">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Keys: <kbd className="rounded bg-muted px-1">Space</kbd> Play · <kbd className="rounded bg-muted px-1">←</kbd>/<kbd className="rounded bg-muted px-1">→</kbd> Step · <kbd className="rounded bg-muted px-1">R</kbd> Reset</span>
                <label className="flex items-center gap-2">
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

              {/* Bars */}
              <div className="flex min-h-[240px] flex-1 items-end justify-center gap-2 px-2 pb-2 pt-8">
                {current.array.map((val, idx) => {
                  const isFound = current.found === idx;
                  const isActive = current.active?.includes(idx);
                  const isComparing = current.comparing?.includes(idx);
                  const isSorted = current.sorted?.includes(idx);
                  const inWindow =
                    current.windowRange &&
                    idx >= current.windowRange[0] &&
                    idx <= current.windowRange[1];

                  const pointerLabels = current.pointers
                    ? Object.entries(current.pointers)
                        .filter(([, pIdx]) => pIdx === idx)
                        .map(([name]) => name)
                    : [];

                  const heightPct = Math.max(14, Math.round((Math.abs(val) / maxVal) * 100));

                  return (
                    <div
                      key={idx}
                      className={cn(
                        'relative flex h-44 flex-1 max-w-16 flex-col items-center justify-end rounded-lg px-0.5 transition-colors',
                        inWindow && 'bg-primary/8 ring-1 ring-primary/25'
                      )}
                    >
                      {pointerLabels.length > 0 && (
                        <span className="absolute -top-6 rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-bold text-primary-foreground">
                          {pointerLabels.join(',')}
                        </span>
                      )}
                      <span className="mb-1 font-mono text-xs font-semibold text-foreground">
                        {val}
                      </span>
                      <div
                        className={cn(
                          'w-full rounded-t-md transition-all duration-300',
                          isFound && 'bg-emerald-500',
                          !isFound && isActive && 'bg-primary',
                          !isFound && !isActive && isComparing && 'bg-amber-500',
                          !isFound && !isActive && !isComparing && isSorted && 'bg-emerald-500/70',
                          !isFound && !isActive && !isComparing && !isSorted && 'bg-muted-foreground/25'
                        )}
                        style={{ height: `${heightPct * 0.72}%` }}
                      />
                      <span className="mt-1 font-mono text-[10px] text-muted-foreground">[{idx}]</span>
                    </div>
                  );
                })}
              </div>

              {/* Timeline Scrubber */}
              <div className="mt-4 flex items-center gap-3">
                <span className="font-mono text-[10px] text-muted-foreground">0</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, steps.length - 1)}
                  value={safeIdx}
                  onChange={(e) => {
                    setPlaying(false);
                    setStepIdx(Number(e.target.value));
                  }}
                  className="flex-1 accent-primary"
                  aria-label="Timeline scrubber"
                />
                <span className="font-mono text-[10px] text-muted-foreground">{steps.length - 1}</span>
              </div>

              {/* Message & vars */}
              <div className="mt-3 space-y-2 border-t border-border pt-3">
                <p className="text-sm font-medium text-foreground">{current.message}</p>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(current.vars).map(([k, v]) => (
                    <span key={k} className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                      <span className="text-foreground">{k}</span> = {v}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Pseudocode */}
            <div className="rounded-xl border border-border bg-card p-4">
              <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Pseudocode Sync
              </h3>
              <div className="space-y-1 font-mono text-xs">
                {selectedMeta.pseudocode.map((line, i) => (
                  <div
                    key={i}
                    className={cn(
                      'whitespace-pre rounded px-2.5 py-1.5 transition-colors',
                      current.line === i
                        ? 'bg-primary/15 font-semibold text-primary'
                        : 'text-muted-foreground'
                    )}
                  >
                    {line}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Related Problems & Next Concept */}
      {!showBrowser && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4 lg:col-span-2">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Practice Matching Problems
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {relatedProblems.slice(0, 4).map((p) => {
                const done = solvedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/problems/${p.id}`)}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3 py-2 text-left text-xs transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CheckCircle2 className={cn('h-3.5 w-3.5 shrink-0', done ? 'text-emerald-500' : 'text-muted-foreground/30')} />
                      <span className="truncate font-medium">{p.number}. {p.title}</span>
                    </span>
                    <ArrowRight className="h-3 w-3 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </div>

          {nextMeta && (
            <button
              onClick={() => openConcept(nextMeta.id)}
              className="flex flex-col justify-between rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/40"
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider text-primary">
                Next Concept
              </span>
              <div className="mt-2">
                <p className="text-sm font-bold text-foreground">{nextMeta.name}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{nextMeta.category} · {nextMeta.timeComplexity}</p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                Visualize next <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
