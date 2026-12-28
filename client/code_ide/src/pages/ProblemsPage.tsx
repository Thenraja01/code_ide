import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Circle,
  Clock,
  LayoutGrid,
  List,
  Search,
  Shuffle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PROBLEMS } from '@/data/problems';
import { PATTERNS, PATTERN_MAP } from '@/data/patterns';
import { useProgressStore } from '@/store/useProgressStore';
import type { Difficulty, PatternId } from '@/types/dsa';
import { cn } from '@/lib/utils';

const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  Easy: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  Medium: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  Hard: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
};

type StatusFilter = 'all' | 'todo' | 'attempted' | 'solved' | 'bookmarked';

export default function ProblemsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPattern = (searchParams.get('pattern') as PatternId | 'all') || 'all';

  const [query, setQuery] = useState('');
  const [patternFilter, setPatternFilter] = useState<PatternId | 'all'>(initialPattern);
  const [diffFilter, setDiffFilter] = useState<Difficulty | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');

  const solvedIds = useProgressStore((s) => s.solvedIds);
  const attemptedIds = useProgressStore((s) => s.attemptedIds);
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);

  const getStatus = (id: string) =>
    solvedIds.includes(id) ? 'solved' : attemptedIds.includes(id) ? 'attempted' : 'todo';

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROBLEMS.filter((p) => {
      if (patternFilter !== 'all' && p.pattern !== patternFilter) return false;
      if (diffFilter !== 'all' && p.difficulty !== diffFilter) return false;
      const status = getStatus(p.id);
      if (statusFilter === 'bookmarked' && !bookmarks.includes(p.id)) return false;
      if (statusFilter !== 'all' && statusFilter !== 'bookmarked' && status !== statusFilter) return false;
      if (q) {
        return (
          p.title.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q)) ||
          PATTERN_MAP[p.pattern].name.toLowerCase().includes(q) ||
          String(p.number) === q
        );
      }
      return true;
    });
  }, [query, patternFilter, diffFilter, statusFilter, solvedIds, attemptedIds, bookmarks]);

  const setPattern = (pat: PatternId | 'all') => {
    setPatternFilter(pat);
    if (pat === 'all') searchParams.delete('pattern');
    else searchParams.set('pattern', pat);
    setSearchParams(searchParams, { replace: true });
  };

  const pickRandom = () => {
    const pool = filtered.length ? filtered : PROBLEMS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    navigate(`/problems/${pick.id}`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Problems</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {solvedIds.length} of {PROBLEMS.length} solved · Curated around {PATTERNS.length} repeatable patterns
          </p>
        </div>
        <Button variant="outline" onClick={pickRandom}>
          <Shuffle className="h-4 w-4" />
          Pick Random
        </Button>
      </div>

      {/* Pattern Chips */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setPattern('all')}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            patternFilter === 'all'
              ? 'border-primary bg-primary text-primary-foreground'
              : 'border-border bg-card text-muted-foreground hover:text-foreground'
          )}
        >
          All Patterns ({PROBLEMS.length})
        </button>
        {PATTERNS.map((pt) => {
          const count = PROBLEMS.filter((p) => p.pattern === pt.id).length;
          const active = patternFilter === pt.id;
          return (
            <button
              key={pt.id}
              onClick={() => setPattern(pt.id)}
              className={cn(
                'flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                active
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground'
              )}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: active ? '#fff' : pt.color }}
              />
              {pt.shortName} ({count})
            </button>
          );
        })}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, #, tag, or pattern..."
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value as Difficulty | 'all')}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
            className="h-9 rounded-md border border-input bg-background px-2.5 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="all">All Status</option>
            <option value="todo">Todo</option>
            <option value="attempted">Attempted</option>
            <option value="solved">Solved</option>
            <option value="bookmarked">Bookmarked</option>
          </select>
          <div className="flex rounded-md border border-border p-0.5">
            <button
              onClick={() => setViewMode('table')}
              className={cn(
                'rounded p-1.5',
                viewMode === 'table' ? 'bg-muted text-foreground' : 'text-muted-foreground'
              )}
              title="List view"
            >
              <List className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={cn(
                'rounded p-1.5',
                viewMode === 'grid' ? 'bg-muted text-foreground' : 'text-muted-foreground'
              )}
              title="Grid view"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
          <p className="text-sm font-medium text-foreground">No matching problems</p>
          <p className="mt-1 text-xs text-muted-foreground">Try clearing a filter or changing your search.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setQuery('');
              setPattern('all');
              setDiffFilter('all');
              setStatusFilter('all');
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="w-12 px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Problem</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Pattern</th>
                  <th className="px-4 py-3 font-medium">Difficulty</th>
                  <th className="hidden px-4 py-3 font-medium sm:table-cell">Complexity</th>
                  <th className="w-12 px-4 py-3 text-right font-medium">Save</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((p) => {
                  const status = getStatus(p.id);
                  const saved = bookmarks.includes(p.id);
                  const pt = PATTERN_MAP[p.pattern];
                  return (
                    <tr
                      key={p.id}
                      onClick={() => navigate(`/problems/${p.id}`)}
                      className="cursor-pointer transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-3">
                        {status === 'solved' ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                        ) : status === 'attempted' ? (
                          <Clock className="h-4 w-4 text-amber-500" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground/40" />
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span className="mr-2 font-mono text-xs text-muted-foreground">{p.number}.</span>
                        <span className="font-medium text-foreground">{p.title}</span>
                      </td>
                      <td className="hidden px-4 py-3 md:table-cell">
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pt.color }} />
                          {pt.shortName}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', DIFFICULTY_STYLES[p.difficulty])}>
                          {p.difficulty}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">
                        {p.timeComplexity}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleBookmark(p.id);
                          }}
                          className="rounded p-1 hover:bg-muted"
                          aria-label={saved ? 'Remove bookmark' : 'Bookmark problem'}
                        >
                          <Bookmark
                            className={cn(
                              'h-4 w-4',
                              saved ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground'
                            )}
                          />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p) => {
            const status = getStatus(p.id);
            const saved = bookmarks.includes(p.id);
            const pt = PATTERN_MAP[p.pattern];
            return (
              <div
                key={p.id}
                onClick={() => navigate(`/problems/${p.id}`)}
                className="flex cursor-pointer flex-col rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', DIFFICULTY_STYLES[p.difficulty])}>
                    {p.difficulty}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {status === 'solved' && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                    {status === 'attempted' && <Clock className="h-4 w-4 text-amber-500" />}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleBookmark(p.id);
                      }}
                      className="rounded p-1 hover:bg-muted"
                    >
                      <Bookmark
                        className={cn('h-4 w-4', saved ? 'fill-amber-500 text-amber-500' : 'text-muted-foreground')}
                      />
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground">
                  <span className="mr-1.5 font-mono text-xs text-muted-foreground">{p.number}.</span>
                  {p.title}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: pt.color }} />
                    {pt.shortName}
                  </span>
                  <span className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {p.timeComplexity}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
