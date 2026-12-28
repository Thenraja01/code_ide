import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Download, Loader2, LogIn, LogOut, RotateCcw, Save, ShieldCheck, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useSettingsStore } from '@/store/useSettingsStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useAuthStore } from '@/store/useAuthStore';
import { useTheme } from '@/components/Provider/themeprovider';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const updateProfile = useAuthStore((s) => s.updateProfile);

  const [nameInput, setNameInput] = useState(user?.name || '');
  const [bioInput, setBioInput] = useState(user?.bio || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setNameInput(user?.name || '');
    setBioInput(user?.bio || '');
  }, [user?.name, user?.bio]);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfile({ name: nameInput.trim(), bio: bioInput.trim() });
      toast.success('Profile saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save profile');
    } finally {
      setSavingProfile(false);
    }
  };
  const fontSize = useSettingsStore((s) => s.fontSize);
  const tabSize = useSettingsStore((s) => s.tabSize);
  const wordWrap = useSettingsStore((s) => s.wordWrap);
  const minimap = useSettingsStore((s) => s.minimap);
  const dailyGoal = useSettingsStore((s) => s.dailyGoal);
  const setSetting = useSettingsStore((s) => s.setSetting);
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  const exportJson = useProgressStore((s) => s.exportJson);
  const importJson = useProgressStore((s) => s.importJson);
  const resetAll = useProgressStore((s) => s.resetAll);
  const solvedCount = useProgressStore((s) => s.solvedIds.length);
  const bookmarkCount = useProgressStore((s) => s.bookmarks.length);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `codespace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Progress exported as JSON');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    if (res.ok) toast.success('Progress restored from backup');
    else toast.error(res.error || 'Import failed');
    e.target.value = '';
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings & Backup</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Customize your editor and back up your local-first progress anytime.
        </p>
      </div>

      {/* Account / OAuth */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Account (OAuth)</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Connected via Google or GitHub OAuth 2.0 + PKCE.
            </p>
          </div>
          {user ? (
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                logout();
                toast.success('Signed out');
              }}
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </Button>
          ) : (
            <Button size="sm" className="gap-1.5" onClick={() => navigate('/login')}>
              <LogIn className="h-3.5 w-3.5" /> Sign In
            </Button>
          )}
        </div>

        {user && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
              {user.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name || user.email}
                  className="h-10 w-10 rounded-full border border-border object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                  {(user.name || user.email)[0].toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{user.name || 'Developer'}</p>
                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                {user.linkedProviders
                  .map((p) =>
                    p.includes('github')
                      ? 'GitHub'
                      : p.includes('google')
                        ? 'Google'
                        : p === 'demo'
                          ? 'Demo'
                          : p
                  )
                  .join(', ') || 'Connected'}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-muted-foreground">Display Name</label>
                <Input
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Your name"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-medium text-muted-foreground">Bio (shown on Dashboard)</label>
                <textarea
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  rows={2}
                  maxLength={300}
                  placeholder="Write a short learning goal or favorite quote..."
                  className="w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button size="sm" onClick={() => void handleSaveProfile()} disabled={savingProfile} className="gap-1.5">
                {savingProfile ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Profile
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Appearance */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <h2 className="text-sm font-semibold">Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTheme(t)}
              className={cn(
                'rounded-lg border px-4 py-2 text-xs font-medium capitalize transition-colors',
                theme === t
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {/* Editor Preferences */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Editor Preferences</h2>
          <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs" onClick={resetSettings}>
            <RotateCcw className="h-3 w-3" /> Reset Defaults
          </Button>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Font Size</p>
            <p className="text-xs text-muted-foreground">{fontSize}px in Monaco editor</p>
          </div>
          <input
            type="range"
            min={12}
            max={20}
            value={fontSize}
            onChange={(e) => setSetting('fontSize', Number(e.target.value))}
            className="w-32 accent-primary"
          />
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Tab Size</p>
            <p className="text-xs text-muted-foreground">Spaces per indentation level</p>
          </div>
          <div className="flex gap-1.5">
            {([2, 4] as const).map((sz) => (
              <Button
                key={sz}
                size="sm"
                variant={tabSize === sz ? 'default' : 'outline'}
                className="h-7 w-10 text-xs"
                onClick={() => setSetting('tabSize', sz)}
              >
                {sz}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Word Wrap</p>
            <p className="text-xs text-muted-foreground">Wrap long lines inside the solver editor</p>
          </div>
          <Switch checked={wordWrap} onCheckedChange={(v) => setSetting('wordWrap', v)} />
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Show Minimap</p>
            <p className="text-xs text-muted-foreground">Display code overview strip on the right</p>
          </div>
          <Switch checked={minimap} onCheckedChange={(v) => setSetting('minimap', v)} />
        </div>

        <div className="flex items-center justify-between text-sm">
          <div>
            <p className="font-medium">Daily Study Goal</p>
            <p className="text-xs text-muted-foreground">{dailyGoal} submit/review action(s) per day</p>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            value={dailyGoal}
            onChange={(e) => setSetting('dailyGoal', Number(e.target.value))}
            className="w-32 accent-primary"
          />
        </div>
      </section>

      {/* Local Data & Backup */}
      <section className="space-y-4 rounded-xl border border-border bg-card p-5">
        <div>
          <h2 className="text-sm font-semibold">Local Data & Backup</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Currently storing <strong>{solvedCount}</strong> solved problem(s) and{' '}
            <strong>{bookmarkCount}</strong> bookmark(s) in your browser&apos;s localStorage.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4" /> Export Progress JSON
          </Button>
          <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4" /> Import Backup JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleImport}
          />
        </div>

        <div className="border-t border-border pt-4">
          {!confirmReset ? (
            <Button
              variant="ghost"
              size="sm"
              className="text-rose-500 hover:bg-rose-500/10 hover:text-rose-500"
              onClick={() => setConfirmReset(true)}
            >
              <Trash2 className="h-4 w-4" /> Reset All Progress
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-rose-500/30 bg-rose-500/8 p-3 text-xs">
              <span className="font-medium text-rose-500">
                Permanently clear solved history, drafts, notes, and streaks?
              </span>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-7 text-xs"
                  onClick={() => {
                    resetAll();
                    setConfirmReset(false);
                    toast.success('All local progress cleared');
                  }}
                >
                  Confirm Reset
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 text-xs"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
