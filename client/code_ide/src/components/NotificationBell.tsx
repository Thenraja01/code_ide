import { useNavigate } from 'react-router-dom';
import { Award, Bell, CheckCheck, CheckCircle2, Flame, Repeat, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useNotificationStore } from '@/store/useNotificationStore';
import { cn } from '@/lib/utils';

const TYPE_ICON = {
  badge: { Icon: Award, cls: 'text-violet-500 bg-violet-500/15' },
  review: { Icon: Repeat, cls: 'text-amber-500 bg-amber-500/15' },
  streak: { Icon: Flame, cls: 'text-orange-500 bg-orange-500/15' },
  accepted: { Icon: CheckCircle2, cls: 'text-emerald-500 bg-emerald-500/15' },
  system: { Icon: Bell, cls: 'text-primary bg-primary/15' },
};

export default function NotificationBell() {
  const navigate = useNavigate();
  const items = useNotificationStore((s) => s.items);
  const markRead = useNotificationStore((s) => s.markRead);
  const markAllRead = useNotificationStore((s) => s.markAllRead);
  const remove = useNotificationStore((s) => s.remove);

  const unread = items.filter((i) => !i.read).length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative h-8 w-8"
          aria-label="Notifications"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
          <span className="text-xs font-semibold text-foreground">
            Notifications {unread > 0 && <span className="text-muted-foreground">({unread})</span>}
          </span>
          {unread > 0 && (
            <button
              onClick={markAllRead}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
            >
              <CheckCheck className="h-3 w-3" /> Mark all read
            </button>
          )}
        </div>
        <div className="max-h-80 overflow-y-auto divide-y divide-border">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-muted-foreground">
              All caught up! Solve a problem or schedule a review to see updates here.
            </div>
          ) : (
            items.map((n) => {
              const meta = TYPE_ICON[n.type] || TYPE_ICON.system;
              const Icon = meta.Icon;
              return (
                <div
                  key={n.id}
                  className={cn(
                    'flex items-start gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-muted/50',
                    !n.read && 'bg-primary/5'
                  )}
                >
                  <div className={cn('mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full', meta.cls)}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <button
                    onClick={() => {
                      markRead(n.id);
                      navigate(n.link || '/dashboard');
                    }}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className="truncate text-xs font-semibold text-foreground">{n.title}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">{n.message}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground/70">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </button>
                  <button
                    onClick={() => remove(n.id)}
                    className="mt-0.5 rounded p-1 text-muted-foreground hover:text-rose-500"
                    aria-label="Delete notification"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
