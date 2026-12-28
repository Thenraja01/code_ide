import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { api, canSyncWithServer } from '@/api/client';
import { useAuthStore } from '@/store/useAuthStore';

interface SettingsState {
  fontSize: number;
  tabSize: 2 | 4;
  wordWrap: boolean;
  minimap: boolean;
  dailyGoal: number;
  autoRevealConsole: boolean;
  applyServerSettings: (settings?: Partial<{ fontSize: number; tabSize: 2 | 4; wordWrap: boolean; minimap: boolean; dailyGoal: number }>) => void;
  setSetting: <K extends keyof Omit<SettingsState, 'setSetting' | 'resetSettings' | 'applyServerSettings'>>(
    key: K,
    value: SettingsState[K]
  ) => void;
  resetSettings: () => void;
}

const DEFAULTS = {
  fontSize: 14,
  tabSize: 2 as 2 | 4,
  wordWrap: true,
  minimap: false,
  dailyGoal: 2,
  autoRevealConsole: true,
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      applyServerSettings: (settings) => {
        if (!settings) return;
        set((state) => ({
          fontSize: typeof settings.fontSize === 'number' ? settings.fontSize : state.fontSize,
          tabSize: settings.tabSize === 2 || settings.tabSize === 4 ? settings.tabSize : state.tabSize,
          wordWrap: typeof settings.wordWrap === 'boolean' ? settings.wordWrap : state.wordWrap,
          minimap: typeof settings.minimap === 'boolean' ? settings.minimap : state.minimap,
          dailyGoal: typeof settings.dailyGoal === 'number' ? settings.dailyGoal : state.dailyGoal,
        }));
      },
      setSetting: (key, value) => {
        set({ [key]: value } as Partial<SettingsState>);
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token) && key !== 'autoRevealConsole') {
          void api.updateSettings(token, { [key]: value }).catch(() => {});
        }
      },
      resetSettings: () => {
        set(DEFAULTS);
        const token = useAuthStore.getState().token;
        if (canSyncWithServer(token)) {
          void api
            .updateSettings(token, {
              fontSize: DEFAULTS.fontSize,
              tabSize: DEFAULTS.tabSize,
              wordWrap: DEFAULTS.wordWrap,
              minimap: DEFAULTS.minimap,
              dailyGoal: DEFAULTS.dailyGoal,
            })
            .catch(() => {});
        }
      },
    }),
    { name: 'codespace-settings-v1' }
  )
);
