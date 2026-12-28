import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { LogIn, LogOut, Settings, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/useAuthStore';

export default function AuthMenu() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  if (!user) {
    return (
      <Button
        variant="outline"
        size="sm"
        className="h-8 gap-1.5 px-3 text-xs"
        onClick={() => navigate('/login')}
      >
        <LogIn className="h-3.5 w-3.5" />
        Sign In
      </Button>
    );
  }

  const initials = (user.name || user.email || 'U')
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-border bg-primary/15 text-xs font-semibold text-primary transition-all hover:ring-2 hover:ring-primary/40"
          aria-label="Account menu"
        >
          {user.avatar ? (
            <img
              src={user.avatar}
              alt={user.name || user.email}
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          ) : (
            initials
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col gap-0.5">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.name || 'Developer'}
            </p>
            <p className="truncate text-xs text-muted-foreground">{user.email}</p>
            {user.linkedProviders.length > 0 && (
              <p className="mt-1 flex items-center gap-1 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                Signed in via{' '}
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
                  .join(', ')}
              </p>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => navigate('/settings')}>
          <Settings className="h-4 w-4" />
          Account & Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => {
            logout();
            toast.success('Signed out');
            navigate('/', { replace: true });
          }}
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
