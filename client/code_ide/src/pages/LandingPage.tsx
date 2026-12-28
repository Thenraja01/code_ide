import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Code2,
  LogIn,
  Play,
  Repeat,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/Provider/Theme/toggletheme';
import BrandLogo from '@/components/BrandLogo';
import AuthMenu from '@/components/AuthMenu';
import { useAuthStore } from '@/store/useAuthStore';
import { PATTERNS } from '@/data/patterns';
import { PROBLEMS } from '@/data/problems';

const DEMO_BARS = [14, 29, 8, 42, 23, 35, 19, 48, 12, 31];

function HeroMiniVisualizer() {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setStep((s) => (s + 1) % DEMO_BARS.length), 700);
    return () => window.clearInterval(id);
  }, []);

  const sorted = [...DEMO_BARS].sort((a, b) => a - b);
  const targetIdx = 6;
  const active = step % DEMO_BARS.length;

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xl">
      <div className="mb-4 flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 font-semibold text-foreground">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Binary Search · Live Preview
        </span>
        <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
          O(log n)
        </span>
      </div>
      <div className="flex h-36 items-end justify-between gap-2">
        {sorted.map((val, i) => {
          const isMatch = i === active && i === targetIdx;
          const isActive = i === active;
          return (
            <motion.div
              key={i}
              layout
              className="flex flex-1 flex-col items-center gap-1.5"
            >
              <div
                className="w-full rounded-t-md transition-all duration-300"
                style={{
                  height: `${(val / 50) * 110}px`,
                  backgroundColor: isMatch
                    ? '#10b981'
                    : isActive
                      ? '#6366f1'
                      : 'color-mix(in srgb, var(--primary) 22%, var(--muted))',
                }}
              />
              <span className="font-mono text-[10px] text-muted-foreground">{val}</span>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-4 flex items-center justify-between border-t border-border pt-3 font-mono text-[11px] text-muted-foreground">
        <span>mid = {active} → arr[mid] = {sorted[active]}</span>
        <span className={active === targetIdx ? 'font-semibold text-emerald-500' : ''}>
          {active === targetIdx ? 'target found!' : 'scanning...'}
        </span>
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: Code2,
    title: 'In-Browser Code Runner',
    desc: 'Write JavaScript in Monaco and run real test cases inside a sandboxed Web Worker — zero setup, instant feedback, timeout protection.',
  },
  {
    icon: Play,
    title: 'Step-by-Step Visualizers',
    desc: 'Replay Binary Search, Two Pointers, Sliding Window, Sorting, and Grid BFS/DFS with live pseudocode line highlighting.',
  },
  {
    icon: Sparkles,
    title: 'AI DSA Tutor',
    desc: 'Context-aware Socratic tutor that gives hints, debugs errors, reviews time/space complexity, and suggests edge cases.',
  },
  {
    icon: Repeat,
    title: 'Spaced-Repetition Queue',
    desc: 'Rate your confidence after solving (Again / Hard / Good / Easy) to resurface tricky problems at the right interval.',
  },
  {
    icon: BookOpen,
    title: 'Pattern Cheatsheets',
    desc: 'Reusable templates, recognition cues, and common pitfalls linked directly to practice problems.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Google & GitHub OAuth',
    desc: 'Sign in quickly with OAuth 2.0 + PKCE (S256) and CSRF state validation — no passwords to manage.',
  },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <button
            onClick={() => navigate('/')}
            className="flex items-center"
            aria-label="Code Space Home"
          >
            <BrandLogo size="lg" />
          </button>
          <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
            <button onClick={() => navigate('/problems')} className="hover:text-foreground">Problems</button>
            <button onClick={() => navigate('/visualizer')} className="hover:text-foreground">Visualizer</button>
            <button onClick={() => navigate('/patterns')} className="hover:text-foreground">Patterns</button>
          </nav>
          <div className="flex items-center gap-2">
            <ModeToggle />
            <AuthMenu />
            {user && (
              <Button onClick={() => navigate('/dashboard')} size="sm">
                Open Studio
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              {PROBLEMS.length} curated problems · {PATTERNS.length} core patterns · 100% browser-based
            </div>
            <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
              Learn Data Structures by{' '}
              <span className="text-primary">seeing</span> and{' '}
              <span className="text-primary">solving</span>.
            </h1>
            <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground">
              Code Space strips away messy project trees so you can focus on algorithms.
              Sign in with Google or GitHub to visualize patterns, solve curated problems
              in your browser, and retain them with spaced repetition.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <>
                  <Button size="lg" onClick={() => navigate('/dashboard')}>
                    Continue as {user.name?.split(' ')[0] || user.githubUsername || 'Developer'}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  <Button size="lg" variant="outline" onClick={() => navigate('/problems/two-sum')}>
                    <Play className="h-4 w-4" />
                    Solve a Problem
                  </Button>
                </>
              ) : (
                <>
                  <Button size="lg" onClick={() => navigate('/login')}>
                    <LogIn className="h-4 w-4" />
                    Sign In to Start Learning
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                  >
                    <Play className="h-4 w-4" />
                    Explore Features
                  </Button>
                </>
              )}
            </div>
            {user && (
              <div className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-700 dark:text-emerald-300">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || user.email}
                    className="h-5 w-5 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <ShieldCheck className="h-3.5 w-3.5" />
                )}
                <span>Signed in as <strong>{user.name || user.email}</strong></span>
              </div>
            )}
          </div>
          <HeroMiniVisualizer />
        </div>
      </section>

      {/* Features */}
      <section id="features" className="border-y border-border bg-muted/30 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Everything you need to build real algorithmic intuition
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Built around the Learn → Visualize → Practice → Review loop.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">{f.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roadmap preview */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              7-Pattern Learning Roadmap
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Master repeatable templates instead of memorizing hundreds of isolated tricks.
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate('/patterns')}>
            <BookOpen className="h-4 w-4" />
            Explore Cheatsheets
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PATTERNS.map((p) => {
            const count = PROBLEMS.filter((pr) => pr.pattern === p.id).length;
            return (
              <button
                key={p.id}
                onClick={() => navigate(`/problems?pattern=${p.id}`)}
                className="group rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-primary/40 hover:shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                  <span className="font-mono text-[11px] text-muted-foreground">
                    {count} problems
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-foreground group-hover:text-primary">
                  {p.order}. {p.name}
                </p>
                <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{p.tagline}</p>
              </button>
            );
          })}
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        Code Space — Interactive DSA Learning Studio · Secured with Google &amp; GitHub OAuth
      </footer>
    </div>
  );
}
