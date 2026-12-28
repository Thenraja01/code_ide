import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Code2,
  Compass,
  Flame,
  LayoutDashboard,
  LogIn,
  LogOut,
  Play,
  Repeat,
  Search,
  Settings,
  Shuffle,
  Sparkles,
  SunMoon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PROBLEMS } from '@/data/problems';
import { PATTERNS } from '@/data/patterns';
import { useProgressStore } from '@/store/useProgressStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/components/Provider/themeprovider';

interface PaletteItem {
  id: string;
  label: string;
  hint?: string;
  group: string;
  icon: React.ElementType;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const solvedIds = useProgressStore((s) => s.solvedIds);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => () => {
      navigate(path);
      onClose();
    };

    const nav: PaletteItem[] = [
      { id: 'nav-dashboard', label: 'Dashboard', hint: 'Overview & streak', group: 'Navigate', icon: LayoutDashboard, action: go('/dashboard') },
      { id: 'nav-problems', label: 'Problems Library', hint: `${PROBLEMS.length} curated`, group: 'Navigate', icon: Code2, action: go('/problems') },
      { id: 'nav-visualizer', label: 'Algorithm Visualizer', hint: 'Step-by-step playback', group: 'Navigate', icon: Play, action: go('/visualizer') },
      { id: 'nav-ai-tutor', label: 'AI DSA Tutor', hint: 'Hints, debug & Big-O', group: 'Navigate', icon: Sparkles, action: go('/ai-tutor') },
      { id: 'nav-patterns', label: 'Pattern Cheatsheets', hint: `${PATTERNS.length} guides`, group: 'Navigate', icon: BookOpen, action: go('/patterns') },
      { id: 'nav-review', label: 'Review Queue & Bookmarks', hint: 'Spaced repetition', group: 'Navigate', icon: Repeat, action: go('/review') },
      { id: 'nav-settings', label: 'Settings & Backup', hint: 'Export / import JSON', group: 'Navigate', icon: Settings, action: go('/settings') },
      {
        id: 'act-random',
        label: 'Pick Random Unsolved Problem',
        group: 'Actions',
        icon: Shuffle,
        action: () => {
          const pool = PROBLEMS.filter((p) => !solvedIds.includes(p.id));
          const list = pool.length ? pool : PROBLEMS;
          const pick = list[Math.floor(Math.random() * list.length)];
          navigate(`/problems/${pick.id}`);
          onClose();
        },
      },
      {
        id: 'act-theme',
        label: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`,
        group: 'Actions',
        icon: SunMoon,
        action: () => {
          setTheme(theme === 'dark' ? 'light' : 'dark');
          onClose();
        },
      },
      user
        ? {
            id: 'act-logout',
            label: 'Sign Out',
            hint: user.email,
            group: 'Account',
            icon: LogOut,
            action: () => {
              logout();
              onClose();
            },
          }
        : {
            id: 'act-login',
            label: 'Sign In (Google / GitHub OAuth)',
            group: 'Account',
            icon: LogIn,
            action: go('/login'),
          },
    ];

    const problemItems: PaletteItem[] = PROBLEMS.map((p) => ({
      id: `prob-${p.id}`,
      label: `${p.number}. ${p.title}`,
      hint: `${p.difficulty}${solvedIds.includes(p.id) ? ' · Solved' : ''}`,
      group: 'Problems',
      icon: solvedIds.includes(p.id) ? Flame : Compass,
      action: go(`/problems/${p.id}`),
    }));

    const patternItems: PaletteItem[] = PATTERNS.map((pt) => ({
      id: `pat-${pt.id}`,
      label: pt.name,
      hint: pt.typicalComplexity,
      group: 'Patterns',
      icon: BookOpen,
      action: go(`/patterns?id=${pt.id}`),
    }));

    return [...nav, ...problemItems, ...patternItems];
  }, [navigate, onClose, solvedIds, theme, setTheme, user, logout]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 18);
    return items
      .filter(
        (i) =>
          i.label.toLowerCase().includes(q) ||
          (i.hint && i.hint.toLowerCase().includes(q)) ||
          i.group.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [items, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (filtered.length === 0) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => (i + 1) % filtered.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => (i - 1 + filtered.length) % filtered.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        filtered[selectedIndex]?.action();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[14vh] px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.14 }}
            className="relative w-full max-w-xl overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to a problem, visualizer, pattern, or action..."
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                ESC
              </kbd>
            </div>
            <div className="max-h-[380px] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">
                  No results for &ldquo;{query}&rdquo;
                </p>
              ) : (
                filtered.map((item, idx) => (
                  <button
                    key={item.id}
                    onClick={item.action}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={cn(
                      'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors',
                      idx === selectedIndex
                        ? 'bg-primary text-primary-foreground'
                        : 'text-foreground hover:bg-muted'
                    )}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <item.icon className="h-4 w-4 shrink-0 opacity-80" />
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    <span
                      className={cn(
                        'ml-3 shrink-0 text-[11px]',
                        idx === selectedIndex ? 'text-primary-foreground/80' : 'text-muted-foreground'
                      )}
                    >
                      {item.hint || item.group}
                    </span>
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
