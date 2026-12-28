import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Bookmark, Calendar, Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PROBLEM_MAP } from '@/data/problems';
import { PATTERN_MAP } from '@/data/patterns';
import { useProgressStore } from '@/store/useProgressStore';
import type { ConfidenceRating } from '@/types/dsa';
import { cn } from '@/lib/utils';

const RATING_BUTTONS: { id: ConfidenceRating; label: string; days: string }[] = [
  { id: 'again', label: 'Again', days: '1d' },
  { id: 'hard', label: 'Hard', days: '3d' },
  { id: 'good', label: 'Good', days: '7d' },
  { id: 'easy', label: 'Easy', days: '14d' },
];

export default function ReviewPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'review' | 'bookmarks'>('review');
  const reviewQueue = useProgressStore((s) => s.reviewQueue);
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const rateConfidence = useProgressStore((s) => s.rateConfidence);
  const toggleBookmark = useProgressStore((s) => s.toggleBookmark);

  const { due, upcoming } = useMemo(() => {
    const now = Date.now();
    const entries = Object.entries(reviewQueue)
      .map(([id, entry]) => ({ id, entry, problem: PROBLEM_MAP[id] }))
      .filter((x) => !!x.problem)
      .sort((a, b) => new Date(a.entry.nextReviewAt).getTime() - new Date(b.entry.nextReviewAt).getTime());

    return {
      due: entries.filter((x) => new Date(x.entry.nextReviewAt).getTime() <= now),
      upcoming: entries.filter((x) => new Date(x.entry.nextReviewAt).getTime() > now),
    };
  }, [reviewQueue]);

  const savedProblems = useMemo(
    () => bookmarks.map((id) => PROBLEM_MAP[id]).filter(Boolean),
    [bookmarks]
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Review Queue & Bookmarks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Reinforce problems using spaced repetition so patterns stick long-term.
        </p>
      </div>

      <div className="flex gap-2 border-b border-border pb-2">
        <button
          onClick={() => setTab('review')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
            tab === 'review' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Repeat className="h-4 w-4" />
          Spaced Repetition ({due.length} due)
        </button>
        <button
          onClick={() => setTab('bookmarks')}
          className={cn(
            'flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors',
            tab === 'bookmarks' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted'
          )}
        >
          <Bookmark className="h-4 w-4" />
          Bookmarks ({savedProblems.length})
        </button>
      </div>

      {tab === 'review' ? (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Due Today ({due.length})</h2>
            {due.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                You are all caught up! Solve a problem to add it to your spaced-repetition schedule.
              </div>
            ) : (
              due.map(({ id, entry, problem }) => (
                <div
                  key={id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-amber-500/30 bg-card p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <button
                      onClick={() => navigate(`/problems/${id}`)}
                      className="text-left font-semibold text-foreground hover:text-primary"
                    >
                      {problem.number}. {problem.title}
                    </button>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {PATTERN_MAP[problem.pattern].name} · {problem.difficulty} · Last confidence: {entry.confidence}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {RATING_BUTTONS.map((r) => (
                      <Button
                        key={r.id}
                        size="sm"
                        variant="outline"
                        className="h-7 px-2.5 text-xs"
                        onClick={() => {
                          rateConfidence(id, r.id);
                          toast.success(`Rescheduled in ${r.days}`);
                        }}
                      >
                        {r.label} ({r.days})
                      </Button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Upcoming ({upcoming.length})</h2>
            {upcoming.length === 0 ? (
              <p className="text-xs text-muted-foreground">No upcoming reviews scheduled yet.</p>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {upcoming.map(({ id, entry, problem }) => (
                  <button
                    key={id}
                    onClick={() => navigate(`/problems/${id}`)}
                    className="flex items-center justify-between rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40"
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {problem.number}. {problem.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        Next: {new Date(entry.nextReviewAt).toLocaleDateString()} ({entry.confidence})
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-3">
          {savedProblems.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
              <p className="text-sm font-medium">No bookmarked problems yet</p>
              <p className="mt-1 text-xs text-muted-foreground">Tap the bookmark icon on any problem to save it here.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/problems')}>
                Browse Problems
              </Button>
            </div>
          ) : (
            savedProblems.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3"
              >
                <button
                  onClick={() => navigate(`/problems/${p.id}`)}
                  className="flex-1 text-left"
                >
                  <p className="text-sm font-semibold text-foreground hover:text-primary">
                    {p.number}. {p.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {PATTERN_MAP[p.pattern].name} · {p.difficulty}
                  </p>
                </button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => toggleBookmark(p.id)}
                  title="Remove bookmark"
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground hover:text-rose-500" />
                </Button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
