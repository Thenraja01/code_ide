import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  Eye,
  Flame,
  Github,
  Mail,
  Pencil,
  Repeat,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PROBLEMS, PROBLEM_MAP } from '@/data/problems';
import { PATTERNS, PATTERN_MAP } from '@/data/patterns';
import { computeStreak, useProgressStore } from '@/store/useProgressStore';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useAuthStore } from '@/store/useAuthStore';
import type { Difficulty } from '@/types/dsa';
import { cn } from '@/lib/utils';

type TableTab = 'problems' | 'bookmarks' | 'review' | 'patterns';
type RangeDays = 14 | 30 | 84;

const DIFF_PILL: Record<Difficulty, string> = {
  Easy: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/25',
  Medium: 'bg-amber-500/15 text-amber-500 border-amber-500/25',
  Hard: 'bg-rose-500/15 text-rose-500 border-rose-500/25',
};

function dateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

interface HexBadgeItem {
  id: string;
  label: string;
  requirement: string;
  unlocked: boolean;
  icon: React.ElementType;
}

function HexBadge({
  item,
  featured,
}: {
  item: HexBadgeItem;
  featured: boolean;
}) {
  const size = featured ? 'h-[104px] w-[92px]' : 'h-[78px] w-[68px]';
  const Icon = item.icon;
  return (
    <div
      className={cn(
        'relative flex flex-col items-center justify-center transition-all duration-300',
        featured ? 'scale-100 opacity-100' : 'scale-95 opacity-60'
      )}
      title={`${item.label} — ${item.requirement}`}
    >
      <div className={cn('relative flex items-center justify-center', size)}>
        <svg viewBox="0 0 100 112" className="h-full w-full drop-shadow-lg">
          <defs>
            <linearGradient id={`rim-${item.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={item.unlocked ? '#e2e8f0' : '#3f3f46'} />
              <stop offset="50%" stopColor={item.unlocked ? '#8b5cf6' : '#27272a'} />
              <stop offset="100%" stopColor={item.unlocked ? '#6366f1' : '#3f3f46'} />
            </linearGradient>
            <linearGradient id={`fill-${item.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={item.unlocked ? '#5b21b6' : '#1f1f26'} />
              <stop offset="100%" stopColor={item.unlocked ? '#7c3aed' : '#141418'} />
            </linearGradient>
          </defs>
          <polygon
            points="50,3 95,28 95,84 50,109 5,84 5,28"
            fill={`url(#rim-${item.id})`}
            stroke={item.unlocked ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.08)'}
            strokeWidth="2"
          />
          <polygon
            points="50,12 87,33 87,79 50,100 13,79 13,33"
            fill={`url(#fill-${item.id})`}
          />
        </svg>
        <Icon
          className={cn(
            'absolute',
            featured ? 'h-9 w-9' : 'h-6 w-6',
            item.unlocked ? 'text-white' : 'text-muted-foreground/50'
          )}
        />
      </div>
    </div>
  );
}

function buildMonthGrid(monthOffset: number, activityLog: Record<string, number>) {
  const ref = new Date();
  ref.setDate(1);
  ref.setMonth(ref.getMonth() - monthOffset);
  const year = ref.getFullYear();
  const month = ref.getMonth();
  const label = ref.toLocaleDateString(undefined, { month: 'short' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: { key: string; count: number; title: string }[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d);
    const key = dateKey(dt);
    cells.push({
      key,
      count: activityLog[key] ?? 0,
      title: `${dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}: ${activityLog[key] ?? 0} action(s)`,
    });
  }
  return { label, cells };
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const solvedIds = useProgressStore((s) => s.solvedIds);
  const attemptedIds = useProgressStore((s) => s.attemptedIds);
  const bookmarks = useProgressStore((s) => s.bookmarks);
  const reviewQueue = useProgressStore((s) => s.reviewQueue);
  const activityLog = useProgressStore((s) => s.activityLog);
  const dailyGoal = useSettingsStore((s) => s.dailyGoal);

  const [rangeDays, setRangeDays] = useState<RangeDays>(30);
  const [badgeIdx, setBadgeIdx] = useState(0);
  const [monthPage, setMonthPage] = useState(0);
  const [tableTab, setTableTab] = useState<TableTab>('problems');
  const [sortAsc, setSortAsc] = useState(true);

  const streak = useMemo(() => computeStreak(activityLog), [activityLog]);

  const dueEntries = useMemo(() => {
    const now = Date.now();
    return Object.entries(reviewQueue)
      .filter(([, entry]) => new Date(entry.nextReviewAt).getTime() <= now)
      .map(([id]) => PROBLEM_MAP[id])
      .filter(Boolean);
  }, [reviewQueue]);

  const masteryPct = Math.round((solvedIds.length / PROBLEMS.length) * 100);

  // Activity / Progress trend line data
  const trendData = useMemo(() => {
    const pts: { date: string; actions: number; total: number }[] = [];
    const today = new Date();
    let running = 0;
    const step = rangeDays === 84 ? 4 : rangeDays === 30 ? 2 : 1;

    for (let i = rangeDays - 1; i >= 0; i -= step) {
      let bucket = 0;
      for (let j = 0; j < step && i - j >= 0; j++) {
        const d = new Date(today);
        d.setDate(today.getDate() - (i - j));
        bucket += activityLog[dateKey(d)] ?? 0;
      }
      running += bucket;
      const labelDate = new Date(today);
      labelDate.setDate(today.getDate() - i);
      pts.push({
        date: labelDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        actions: bucket,
        total: running,
      });
    }
    return pts;
  }, [activityLog, rangeDays]);

  // Achievements hexagon badges
  const badges: HexBadgeItem[] = useMemo(
    () => [
      { id: 'first', label: 'First Solve', requirement: 'Solve 1 problem', unlocked: solvedIds.length >= 1, icon: Code2 },
      { id: 'streak3', label: 'Momentum', requirement: 'Reach a 3-day streak', unlocked: streak.longest >= 3, icon: Flame },
      { id: 'five', label: 'Problem Solver', requirement: 'Solve 5 problems', unlocked: solvedIds.length >= 5, icon: Award },
      { id: 'streak7', label: 'Consistent', requirement: 'Reach a 7-day streak', unlocked: streak.longest >= 7, icon: Eye },
      { id: 'half', label: 'Halfway Hero', requirement: 'Solve 12 problems', unlocked: solvedIds.length >= 12, icon: Zap },
      { id: 'master', label: 'DSA Master', requirement: `Solve all ${PROBLEMS.length} problems`, unlocked: solvedIds.length >= PROBLEMS.length, icon: Trophy },
    ],
    [solvedIds.length, streak.longest]
  );

  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const visibleBadges = useMemo(() => {
    const prev = (badgeIdx - 1 + badges.length) % badges.length;
    const next = (badgeIdx + 1) % badges.length;
    return [badges[prev], badges[badgeIdx], badges[next]];
  }, [badges, badgeIdx]);

  // 3-month streak heatmap
  const months = useMemo(
    () => [
      buildMonthGrid(monthPage, activityLog),
      buildMonthGrid(monthPage + 1, activityLog),
      buildMonthGrid(monthPage + 2, activityLog),
    ],
    [monthPage, activityLog]
  );

  // Difficulty counts
  const diffStats = useMemo(() => {
    return (['Easy', 'Medium', 'Hard'] as Difficulty[]).map((diff) => ({
      diff,
      solved: PROBLEMS.filter((p) => p.difficulty === diff && solvedIds.includes(p.id)).length,
      total: PROBLEMS.filter((p) => p.difficulty === diff).length,
    }));
  }, [solvedIds]);

  const tableRows = useMemo(() => {
    const list =
      tableTab === 'bookmarks'
        ? bookmarks.map((id) => PROBLEM_MAP[id]).filter(Boolean)
        : tableTab === 'review'
          ? dueEntries
          : PROBLEMS;
    return [...list].sort((a, b) => (sortAsc ? a.number - b.number : b.number - a.number));
  }, [tableTab, bookmarks, dueEntries, sortAsc]);

  const providerLabel = user?.linkedProviders.some((p) => p.includes('github'))
    ? 'GitHub'
    : user?.linkedProviders.some((p) => p.includes('google'))
      ? 'Google'
      : user?.linkedProviders.includes('demo')
        ? 'Demo'
        : 'OAuth';

  const initials = (user?.name || user?.email || 'D')
    .split(/\s+/)
    .map((s) => s[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto max-w-[1380px] p-5 md:p-6">
      <div className="grid gap-5 lg:grid-cols-[300px_1fr] xl:grid-cols-[320px_1fr]">
        {/* ─── LEFT: Developer Profile Card ────────────────────────────────── */}
        <aside className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
          {/* Abstract cover banner */}
          <div className="relative h-24 overflow-hidden bg-gradient-to-br from-zinc-900 via-[#1f1635] to-zinc-950">
            <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-primary/25 blur-2xl" />
            <div className="absolute -left-6 bottom-0 h-20 w-44 rounded-full bg-violet-400/15 blur-xl" />
            <div
              className="absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(125deg, transparent 0px, transparent 10px, rgba(255,255,255,0.08) 10px, rgba(255,255,255,0.08) 11px)',
              }}
            />
          </div>

          <div className="px-5 pb-6">
            {/* Avatar + Identity */}
            <div className="-mt-8 flex items-end gap-3.5">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-4 border-card bg-primary/20 text-lg font-bold text-primary shadow-md">
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || user.email}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0 pb-1">
                <h1 className="truncate text-base font-bold text-foreground">
                  {user?.name || 'Developer'}
                </h1>
                <p className="truncate text-xs text-muted-foreground">
                  {user?.email || 'developer@codespace.local'}
                </p>
              </div>
            </div>

            {/* Bio */}
            <p className="mt-4 whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
              {user?.bio ||
                'My code doesn’t work — I have no idea why.\nMy code works — I have no idea why.'}
            </p>

            {/* Edit Profile CTA */}
            <Button
              variant="secondary"
              size="sm"
              className="mt-4 h-9 w-full gap-2 text-xs font-semibold"
              onClick={() => navigate('/settings')}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Profile
            </Button>

            {/* Two compact stat boxes */}
            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground">
                  <Code2 className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Solved</p>
                  <p className="text-sm font-bold tabular-nums">{solvedIds.length}</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-card text-muted-foreground">
                  <Award className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Badges</p>
                  <p className="text-sm font-bold tabular-nums">{unlockedCount}</p>
                </div>
              </div>
            </div>

            {/* Basic Information */}
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Basic Information
              </p>
              <div className="mt-3 space-y-2.5 text-xs">
                <div className="flex items-center gap-2.5 text-foreground/90">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                  <span>Signed in via {providerLabel}</span>
                </div>
                <div className="flex items-center gap-2.5 text-foreground/90">
                  <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{user?.email}</span>
                </div>
                {user?.githubUsername && (
                  <div className="flex items-center gap-2.5 text-foreground/90">
                    <Github className="h-4 w-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">github.com/{user.githubUsername}</span>
                  </div>
                )}
                <div className="flex items-center gap-2.5 text-foreground/90">
                  <Target className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <span>Daily goal: {dailyGoal} submission(s)</span>
                </div>
              </div>
            </div>

            {/* Language */}
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Runtime
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {['JavaScript', 'ES2022', 'Web Worker'].map((lang) => (
                  <span
                    key={lang}
                    className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-foreground/90"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>

            {/* Skills / Patterns */}
            <div className="mt-6 border-t border-border pt-5">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Skills
                </p>
                <button
                  onClick={() => navigate('/patterns')}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  See all
                </button>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {PATTERNS.map((pt) => (
                  <button
                    key={pt.id}
                    onClick={() => navigate(`/problems?pattern=${pt.id}`)}
                    className="rounded-lg border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-medium text-foreground/85 transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {pt.shortName}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>

        {/* ─── RIGHT: Bento Analytics & Activity ───────────────────────────── */}
        <div className="min-w-0 space-y-5">
          {/* Top Card: Progress / Ranking style */}
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-base font-semibold text-foreground">Progress</h2>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-muted/60 text-primary">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Problems Solved</p>
                    <p className="text-base font-bold tabular-nums">
                      {solvedIds.length} / {PROBLEMS.length}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-muted/60 text-amber-500">
                    <Flame className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Daily Streak</p>
                    <p className="text-base font-bold tabular-nums">{streak.current} days</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-muted/60 text-emerald-500">
                    <Target className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Mastery</p>
                    <p className="text-base font-bold tabular-nums">{masteryPct}%</p>
                  </div>
                </div>
              </div>

              <select
                value={rangeDays}
                onChange={(e) => setRangeDays(Number(e.target.value) as RangeDays)}
                className="h-8 rounded-lg border border-border bg-muted/50 px-3 text-xs font-medium outline-none focus:ring-2 focus:ring-ring"
              >
                <option value={14}>14 Days</option>
                <option value={30}>30 Days</option>
                <option value={84}>84 Days</option>
              </select>
            </div>

            <div className="mt-5 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={32}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--popover)',
                      border: '1px solid var(--border)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: 'var(--popover-foreground)',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="total"
                    name="Cumulative actions"
                    stroke="#8b5cf6"
                    strokeWidth={2.5}
                    dot={false}
                    activeDot={{ r: 4, fill: '#8b5cf6' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Middle Row: Achievements + Streak */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* Achievements Hex Badges */}
            <section className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Achievement</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setBadgeIdx((i) => (i - 1 + badges.length) % badges.length)}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                    aria-label="Previous badge"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setBadgeIdx((i) => (i + 1) % badges.length)}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                    aria-label="Next badge"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="my-4 flex items-center justify-around gap-2">
                {visibleBadges.map((b, i) => (
                  <HexBadge key={b.id} item={b} featured={i === 1} />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Badges Achieved:{' '}
                  <strong className="text-foreground">
                    {unlockedCount}/{badges.length}
                  </strong>
                </span>
                <span className="truncate font-medium text-primary">
                  {badges[badgeIdx].label}
                </span>
              </div>
            </section>

            {/* Streak Month Grid */}
            <section className="flex flex-col justify-between rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-foreground">Streak</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setMonthPage((p) => p + 1)}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground hover:text-foreground"
                    aria-label="Older months"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setMonthPage((p) => Math.max(0, p - 1))}
                    disabled={monthPage === 0}
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-border bg-muted/50 text-muted-foreground hover:text-foreground disabled:opacity-40"
                    aria-label="Newer months"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="my-4 grid grid-cols-3 gap-3">
                {months.map((m) => (
                  <div key={m.label}>
                    <div className="grid grid-cols-7 gap-1">
                      {m.cells.map((cell) => {
                        const cls =
                          cell.count === 0
                            ? 'bg-muted/80'
                            : cell.count === 1
                              ? 'bg-violet-500/45'
                              : cell.count <= 3
                                ? 'bg-violet-500/75'
                                : 'bg-violet-500';
                        return (
                          <div
                            key={cell.key}
                            title={cell.title}
                            className={cn('aspect-square rounded-[3px]', cls)}
                          />
                        );
                      })}
                    </div>
                    <p className="mt-2 text-[11px] text-muted-foreground">{m.label}</p>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Longest Streak:{' '}
                  <strong className="text-foreground">{streak.longest} days</strong>
                </span>
                <span className="text-muted-foreground">
                  Today: <strong className="text-foreground">{streak.todayCount}/{dailyGoal}</strong>
                </span>
              </div>
            </section>
          </div>

          {/* Bottom Tabbed Section */}
          <section className="space-y-3">
            {/* Tabs */}
            <div className="flex flex-wrap items-center gap-6 border-b border-border px-1 text-sm">
              {(
                [
                  { id: 'problems', label: 'Problems' },
                  { id: 'bookmarks', label: `Bookmarks (${bookmarks.length})` },
                  { id: 'review', label: `Review Queue (${dueEntries.length})` },
                  { id: 'patterns', label: 'Patterns' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTableTab(tab.id)}
                  className={cn(
                    'border-b-2 pb-2.5 text-sm font-medium transition-colors',
                    tableTab === tab.id
                      ? 'border-primary text-foreground'
                      : 'border-transparent text-muted-foreground hover:text-foreground'
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Difficulty Summary Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs">
              <span className="font-medium text-muted-foreground">
                Total Questions Solved:{' '}
                <strong className="text-foreground">
                  {solvedIds.length}/{PROBLEMS.length}
                </strong>
              </span>
              <div className="flex flex-wrap gap-2">
                {diffStats.map((d) => (
                  <span
                    key={d.diff}
                    className={cn('rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold', DIFF_PILL[d.diff])}
                  >
                    {d.diff} {d.solved}/{d.total}
                  </span>
                ))}
              </div>
            </div>

            {/* Table or Patterns grid */}
            {tableTab === 'patterns' ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {PATTERNS.map((pt) => {
                  const items = PROBLEMS.filter((p) => p.pattern === pt.id);
                  const done = items.filter((p) => solvedIds.includes(p.id)).length;
                  const pct = items.length ? Math.round((done / items.length) * 100) : 0;
                  return (
                    <button
                      key={pt.id}
                      onClick={() => navigate(`/problems?pattern=${pt.id}`)}
                      className="rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">{pt.name}</span>
                        <span className="font-mono text-muted-foreground">{done}/{items.length}</span>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-muted">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border bg-muted/40 text-xs text-muted-foreground">
                      <tr>
                        <th className="w-16 px-4 py-3 font-medium">Status</th>
                        <th className="px-4 py-3 font-medium">
                          <button
                            onClick={() => setSortAsc((v) => !v)}
                            className="inline-flex items-center gap-1 hover:text-foreground"
                          >
                            Title ↕
                          </button>
                        </th>
                        <th className="hidden px-4 py-3 font-medium sm:table-cell">Topic</th>
                        <th className="px-4 py-3 text-right font-medium">Difficulty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {tableRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-10 text-center text-xs text-muted-foreground">
                            {tableTab === 'bookmarks'
                              ? 'No bookmarked problems yet.'
                              : 'Nothing due for review right now!'}
                          </td>
                        </tr>
                      ) : (
                        tableRows.slice(0, 8).map((p) => {
                          const solved = solvedIds.includes(p.id);
                          const attempted = attemptedIds.includes(p.id);
                          return (
                            <tr
                              key={p.id}
                              onClick={() => navigate(`/problems/${p.id}`)}
                              className="cursor-pointer transition-colors hover:bg-muted/40"
                            >
                              <td className="px-4 py-3">
                                {solved ? (
                                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                ) : attempted ? (
                                  <Clock className="h-4 w-4 text-amber-500" />
                                ) : (
                                  <Circle className="h-4 w-4 text-muted-foreground/40" />
                                )}
                              </td>
                              <td className="px-4 py-3 font-medium text-foreground">
                                <span className="mr-2 font-mono text-xs text-muted-foreground">{p.number}.</span>
                                {p.title}
                              </td>
                              <td className="hidden px-4 py-3 text-xs text-muted-foreground sm:table-cell">
                                {PATTERN_MAP[p.pattern].shortName}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <span
                                  className={cn(
                                    'rounded-md border px-2 py-0.5 text-[11px] font-semibold',
                                    DIFF_PILL[p.difficulty]
                                  )}
                                >
                                  {p.difficulty}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
                {tableRows.length > 8 && (
                  <div className="flex items-center justify-between border-t border-border bg-muted/20 px-4 py-2.5 text-xs">
                    <span className="text-muted-foreground">
                      Showing 8 of {tableRows.length} items
                    </span>
                    <button
                      onClick={() => navigate(tableTab === 'review' ? '/review' : '/problems')}
                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                    >
                      View all <Repeat className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
