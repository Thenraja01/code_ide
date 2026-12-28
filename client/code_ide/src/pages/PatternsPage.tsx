import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { AlertTriangle, ArrowRight, CheckCircle2, Copy, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PATTERNS } from '@/data/patterns';
import { PROBLEMS } from '@/data/problems';
import { PATTERN_DEFAULT_VISUALIZER } from '@/data/visualizers';
import { useProgressStore } from '@/store/useProgressStore';
import { cn } from '@/lib/utils';

export default function PatternsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialId = searchParams.get('id') || PATTERNS[0].id;
  const [selectedId, setSelectedId] = useState(initialId);
  const solvedIds = useProgressStore((s) => s.solvedIds);

  const pattern = PATTERNS.find((p) => p.id === selectedId) ?? PATTERNS[0];
  const linkedProblems = PROBLEMS.filter((p) => p.pattern === pattern.id);

  const select = (id: string) => {
    setSelectedId(id);
    setSearchParams({ id }, { replace: true });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Pattern Cheatsheets</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Learn reusable templates, when to apply them, and the pitfalls to watch out for.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        {/* Selector */}
        <div className="space-y-1.5">
          {PATTERNS.map((pt) => {
            const count = PROBLEMS.filter((p) => p.pattern === pt.id).length;
            const done = PROBLEMS.filter((p) => p.pattern === pt.id && solvedIds.includes(p.id)).length;
            const active = pt.id === pattern.id;
            return (
              <button
                key={pt.id}
                onClick={() => select(pt.id)}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition-all',
                  active
                    ? 'border-primary bg-primary/10 font-semibold text-foreground'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: pt.color }} />
                  <span className="truncate">{pt.name}</span>
                </span>
                <span className="font-mono text-[11px] tabular-nums opacity-75">
                  {done}/{count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Detail */}
        <div className="space-y-5 lg:col-span-3">
          <div className="rounded-2xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="h-3 w-3 rounded-full" style={{ backgroundColor: pattern.color }} />
                <h2 className="text-xl font-bold">{pattern.name}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-muted px-2.5 py-1 font-mono text-xs text-muted-foreground">
                  {pattern.typicalComplexity}
                </span>
                {PATTERN_DEFAULT_VISUALIZER[pattern.id] && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 gap-1.5 text-xs"
                    onClick={() => navigate(`/visualizer?algo=${PATTERN_DEFAULT_VISUALIZER[pattern.id]}`)}
                  >
                    <Play className="h-3 w-3" /> Visualize
                  </Button>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm font-medium text-foreground/90">{pattern.tagline}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{pattern.description}</p>

            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-muted/25 p-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  When to Recognize It
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed text-foreground/85">
                  {pattern.whenToUse.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-muted/25 p-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  Common Pitfalls
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed text-foreground/85">
                  {pattern.pitfalls.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Template */}
            <div className="mt-6 overflow-hidden rounded-xl border border-border">
              <div className="flex items-center justify-between border-b border-border bg-muted/40 px-4 py-2.5">
                <span className="font-mono text-xs font-medium text-foreground">
                  {pattern.templateTitle}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1.5 text-xs"
                  onClick={() => {
                    navigator.clipboard.writeText(pattern.templateCode);
                    toast.success('Template copied');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <pre className="overflow-x-auto bg-background p-4 font-mono text-xs leading-relaxed">
                <code>{pattern.templateCode}</code>
              </pre>
            </div>
          </div>

          {/* Linked Problems */}
          <div className="rounded-2xl border border-border bg-card p-5">
            <h3 className="mb-3 text-sm font-semibold">Practice {pattern.name}</h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {linkedProblems.map((p) => {
                const done = solvedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => navigate(`/problems/${p.id}`)}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3.5 py-2.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-muted/50"
                  >
                    <span className="flex items-center gap-2 truncate">
                      <CheckCircle2
                        className={cn('h-4 w-4 shrink-0', done ? 'text-emerald-500' : 'text-muted-foreground/30')}
                      />
                      <span className="truncate font-medium">
                        {p.number}. {p.title}
                      </span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
