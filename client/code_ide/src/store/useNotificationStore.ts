import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, canSyncWithServer, type AppNotification } from '@/api/client';
import { useAuthStore } from '@/store/useAuthStore';

interface NotificationState {
  items: AppNotification[];
  fetchNotifications: () => Promise<void>;
  pushLocal: (n: Omit<AppNotification, 'id' | 'read' | 'createdAt'>) => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  remove: (id: string) => void;
  clearAllLocal: () => void;
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      items: [],

      fetchNotifications: async () => {
        const token = useAuthStore.getState().token;
        if (!canSyncWithServer(token)) return;
        try {
          const res = await api.listNotifications(token);
          set({ items: res.notifications });
        } catch (err) {
          console.warn('[Notifications] Fetch failed:', err);
        }
      },

      pushLocal: (n) => {
        const next: AppNotification = {
          ...n,
          id: crypto.randomUUID(),
          read: false,
          createdAt: new Date().toISOString(),
        };
        set((state) => ({ items: [next, ...state.items].slice(0, 30) }));
      },

      markRead: (id) => {
        set((state) => ({
          items: state.items.map((item) => (item.id === id ? { ...item, read: true } : item)),
        }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.markNotificationRead(token, id).catch(() => {});
        }
      },

      markAllRead: () => {
        if (get().items.every((i) => i.read)) return;
        set((state) => ({
          items: state.items.map((item) => ({ ...item, read: true })),
        }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.markAllNotificationsRead(token).catch(() => {});
        }
      },

      remove: (id) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        }));
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api.deleteNotification(token, id).catch(() => {});
        }
      },

      clearAllLocal: () => set({ items: [] }),
    }),
    { name: 'codespace-notifications-v1' }
  )
);
