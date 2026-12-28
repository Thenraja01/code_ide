import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Code2,
  Flame,
  LayoutDashboard,
  Menu,
  Play,
  Repeat,
  Search,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/Provider/Theme/toggletheme';
import CommandPalette from '@/components/CommandPalette';
import BrandLogo from '@/components/BrandLogo';
import AuthMenu from '@/components/AuthMenu';
import NotificationBell from '@/components/NotificationBell';
import { useAuthStore } from '@/store/useAuthStore';
import { computeStreak, useProgressStore } from '@/store/useProgressStore';
import { PROBLEMS } from '@/data/problems';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/problems', label: 'Problems', icon: Code2 },
  { to: '/visualizer', label: 'Visualizer', icon: Play },
  { to: '/ai-tutor', label: 'AI Tutor', icon: Sparkles },
  { to: '/patterns', label: 'Patterns', icon: BookOpen },
  { to: '/review', label: 'Review Queue', icon: Repeat },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const activityLog = useProgressStore((s) => s.activityLog);
  const solvedIds = useProgressStore((s) => s.solvedIds);
  const reviewQueue = useProgressStore((s) => s.reviewQueue);
  const user = useAuthStore((s) => s.user);

  const streak = useMemo(() => computeStreak(activityLog), [activityLog]);
  const dueCount = useMemo(() => {
    const now = Date.now();
    return Object.values(reviewQueue).filter((r) => new Date(r.nextReviewAt).getTime() <= now).length;
  }, [reviewQueue]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const isSolverRoute = /^\/problems\/[^/]+$/.test(location.pathname);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-background text-foreground">
      {/* Backdrop — also covers desktop on solver route when drawer is open */}
      {mobileOpen && (
        <div
          className={cn(
            'fixed inset-0 z-40 bg-black/50 backdrop-blur-xs',
            !isSolverRoute && 'lg:hidden'
          )}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-60 shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-transform duration-200',
          isSolverRoute ? '' : 'lg:static lg:translate-x-0',
          mobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-sidebar-border px-4">
          <button
            onClick={() => navigate('/')}
            className="flex flex-col items-start text-left"
            aria-label="Code Space Home"
          >
            <BrandLogo size="md" />
            <span className="-mt-1 text-[10px] font-medium tracking-wide text-muted-foreground">
              DSA Learning Studio
            </span>
          </button>
          <Button
            variant="ghost"
            size="icon"
            className={cn('h-8 w-8', !isSolverRoute && 'lg:hidden')}
            onClick={() => setMobileOpen(false)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.to === '/review' && dueCount > 0 && (
                <span className="rounded-full bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                  {dueCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Mini local progress card */}
        <div className="m-3 rounded-xl border border-sidebar-border bg-card p-3">
          <div className="flex items-center justify-between text-xs font-medium">
            <span className="text-muted-foreground">Mastery</span>
            <span className="tabular-nums text-foreground">
              {solvedIds.length}/{PROBLEMS.length}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-500"
              style={{ width: `${Math.round((solvedIds.length / PROBLEMS.length) * 100)}%` }}
            />
          </div>
          <p className="mt-2 truncate text-[11px] text-muted-foreground">
            {user ? `Signed in as ${user.name || user.email}` : 'Authenticated session'}
          </p>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card/80 px-4 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className={cn('h-8 w-8', isSolverRoute ? '' : 'lg:hidden')}
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            {!isSolverRoute && (
              <button
                onClick={() => setPaletteOpen(true)}
                className="flex h-8 w-44 items-center gap-2 rounded-lg border border-border bg-muted/50 px-2.5 text-xs text-muted-foreground transition-colors hover:bg-muted sm:w-64"
              >
                <Search className="h-3.5 w-3.5 shrink-0" />
                <span className="flex-1 truncate text-left">Search problems...</span>
                <kbd className="hidden rounded border border-border bg-background px-1.5 py-0.5 text-[10px] font-medium sm:inline">
                  Ctrl K
                </kbd>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div
              className="hidden items-center gap-1.5 rounded-full border border-border bg-muted/60 px-2.5 py-1 text-xs font-medium sm:flex"
              title="Current daily streak"
            >
              <Flame
                className={cn(
                  'h-3.5 w-3.5',
                  streak.current > 0 ? 'text-amber-500' : 'text-muted-foreground'
                )}
              />
              <span className="tabular-nums">{streak.current}d streak</span>
            </div>
            <NotificationBell />
            <ModeToggle />
            <AuthMenu />
          </div>
        </header>

        {/* Page Content */}
        <main className={cn('flex-1 min-h-0', isSolverRoute ? 'overflow-hidden' : 'overflow-y-auto')}>
          <Outlet />
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
