import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  fetchCurrentUser,
  oauthSignInWithGithub,
  oauthSignInWithGoogle,
  type OAuthUser,
} from '@/services/oauth';
import { api, canSyncWithServer } from '@/api/client';
import { useSettingsStore } from '@/store/useSettingsStore';

interface AuthState {
  token: string | null;
  user: OAuthUser | null;
  isHydrating: boolean;
  isSigningIn: 'google' | 'github' | null;
  error: string | null;
  hydrate: () => Promise<void>;
  signInWithGoogle: () => Promise<OAuthUser>;
  signInWithGithub: () => Promise<OAuthUser>;
  signInAsDemo: () => void;
  updateProfile: (payload: { name?: string; bio?: string }) => Promise<OAuthUser>;
  logout: () => void;
  clearError: () => void;
}

const DEMO_TOKEN = 'demo-local-token';
const DEMO_USER: OAuthUser = {
  id: 'demo-user',
  name: 'Demo User',
  email: 'demo@codespace.local',
  avatar: null,
  bio: 'My code doesn’t work — I have no idea why.\nMy code works — I have no idea why.',
  emailVerified: true,
  linkedProviders: ['demo'],
  githubUsername: null,
  createdAt: null,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      isHydrating: false,
      isSigningIn: null,
      error: null,

      hydrate: async () => {
        const token = get().token;
        if (!token || token === DEMO_TOKEN) return;
        set({ isHydrating: true });
        try {
          const user = await fetchCurrentUser(token);
          useSettingsStore.getState().applyServerSettings(user.settings);
          set({ user, isHydrating: false });
        } catch {
          set({ token: null, user: null, isHydrating: false });
        }
      },

      signInWithGoogle: async () => {
        set({ isSigningIn: 'google', error: null });
        try {
          const { token, user } = await oauthSignInWithGoogle();
          useSettingsStore.getState().applyServerSettings(user.settings);
          set({ token, user, isSigningIn: null, error: null });
          return user;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
          set({ isSigningIn: null, error: msg });
          throw err;
        }
      },

      signInWithGithub: async () => {
        set({ isSigningIn: 'github', error: null });
        try {
          const { token, user } = await oauthSignInWithGithub();
          useSettingsStore.getState().applyServerSettings(user.settings);
          set({ token, user, isSigningIn: null, error: null });
          return user;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'GitHub sign-in failed.';
          set({ isSigningIn: null, error: msg });
          throw err;
        }
      },

      signInAsDemo: () =>
        set({ token: DEMO_TOKEN, user: DEMO_USER, isSigningIn: null, error: null }),

      updateProfile: async ({ name, bio }) => {
        const { token, user } = get();
        if (!user) throw new Error('Not signed in');
        if (canSyncWithServer(token)) {
          const updated = await api.updateProfile(token, { name, bio });
          set({ user: updated });
          return updated;
        }
        const updated: OAuthUser = {
          ...user,
          name: name !== undefined ? name : user.name,
          bio: bio !== undefined ? bio : user.bio,
        };
        set({ user: updated });
        return updated;
      },

      logout: () => set({ token: null, user: null, error: null }),
      clearError: () => set({ error: null }),
    }),
    {
      name: 'codespace-auth-v1',
      partialize: (state) => ({ token: state.token, user: state.user }),
    }
  )
);
