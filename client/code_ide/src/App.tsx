import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/components/Provider/themeprovider';
import { Toaster } from '@/components/ui/sonner';
import BaseRoutes from '@/Routes/BaseRoutes';
import { useAuthStore } from '@/store/useAuthStore';
import { useProgressStore } from '@/store/useProgressStore';
import { useNotificationStore } from '@/store/useNotificationStore';
import { canSyncWithServer } from '@/api/client';

export default function App() {
  const hydrate = useAuthStore((s) => s.hydrate);
  const token = useAuthStore((s) => s.token);
  const syncFromServer = useProgressStore((s) => s.syncFromServer);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    if (canSyncWithServer(token)) {
      void syncFromServer();
      void fetchNotifications();
    }
  }, [token, syncFromServer, fetchNotifications]);

  return (
    <ThemeProvider defaultTheme="dark" storageKey="codespace-theme">
      <BrowserRouter>
        <BaseRoutes />
        <Toaster position="bottom-right" richColors />
      </BrowserRouter>
    </ThemeProvider>
  );
}
