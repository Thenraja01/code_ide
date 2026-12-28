export interface OAuthUser {
  id: string;
  name: string | null;
  email: string;
  avatar: string | null;
  bio: string | null;
  emailVerified: boolean;
  linkedProviders: string[];
  githubUsername: string | null;
  settings?: {
    fontSize?: number;
    tabSize?: 2 | 4;
    wordWrap?: boolean;
    minimap?: boolean;
    dailyGoal?: number;
    theme?: 'light' | 'dark' | 'system';
  };
  createdAt: string | null;
}

export interface AuthResponse {
  token: string;
  user: OAuthUser;
}

interface InitResponse {
  state: string;
  codeVerifier: string;
  codeChallenge: string;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
const BACKEND_ORIGIN = new URL(API_BASE).origin;

const GITHUB_CLIENT_ID = import.meta.env.VITE_GITHUB_CLIENT_ID || '';
const GITHUB_REDIRECT_URI =
  import.meta.env.VITE_GITHUB_REDIRECT_URI || `${BACKEND_ORIGIN}/auth/github/callback`;

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';
const GOOGLE_REDIRECT_URI =
  import.meta.env.VITE_GOOGLE_REDIRECT_URI || `${BACKEND_ORIGIN}/auth/google/callback`;

function openOAuthPopup(
  url: string,
  title: string,
  expectedSource: string,
  expectedState: string,
  expectedOrigin: string
): Promise<{ code: string; state: string }> {
  return new Promise((resolve, reject) => {
    const width = 520;
    const height = 640;
    const left = window.screenX + Math.max(0, (window.outerWidth - width) / 2);
    const top = window.screenY + Math.max(0, (window.outerHeight - height) / 2);

    const popup = window.open(
      url,
      title,
      `width=${width},height=${height},left=${left},top=${top},menubar=no,toolbar=no,status=no`
    );

    if (!popup) {
      reject(new Error('Popup was blocked by your browser. Please allow popups and try again.'));
      return;
    }

    let settled = false;

    const cleanup = () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(closedTimer);
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== expectedOrigin) return;
      const data = event.data;
      if (!data || data.source !== expectedSource) return;

      settled = true;
      cleanup();

      if (data.error) {
        reject(new Error(data.error === 'access_denied' ? 'Sign-in was cancelled.' : String(data.error)));
        return;
      }

      if (!data.code || !data.state) {
        reject(new Error('Invalid OAuth response received from provider.'));
        return;
      }

      if (data.state !== expectedState) {
        reject(new Error('OAuth state mismatch — request rejected for security.'));
        return;
      }

      resolve({ code: data.code, state: data.state });
    };

    window.addEventListener('message', onMessage);

    const closedTimer = window.setInterval(() => {
      if (popup.closed && !settled) {
        settled = true;
        cleanup();
        reject(new Error('Sign-in window was closed before completing.'));
      }
    }, 400);
  });
}

async function postJson<T>(path: string, body?: unknown, token?: string | null): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : JSON.stringify({}),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || payload?.message || `Request failed (${res.status})`);
  }
  return payload as T;
}

export async function fetchCurrentUser(token: string): Promise<OAuthUser> {
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || 'Session expired');
  }
  return payload as OAuthUser;
}

export async function oauthSignInWithGithub(): Promise<AuthResponse> {
  if (!GITHUB_CLIENT_ID) {
    throw new Error('GitHub OAuth is not configured (missing VITE_GITHUB_CLIENT_ID).');
  }

  const { state, codeVerifier, codeChallenge } = await postJson<InitResponse>('/auth/github/init');

  const authUrl =
    `https://github.com/login/oauth/authorize` +
    `?client_id=${encodeURIComponent(GITHUB_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(GITHUB_REDIRECT_URI)}` +
    `&scope=${encodeURIComponent('repo user:email')}` +
    `&state=${encodeURIComponent(state)}` +
    `&code_challenge=${encodeURIComponent(codeChallenge)}` +
    `&code_challenge_method=S256`;

  const redirectOrigin = new URL(GITHUB_REDIRECT_URI).origin;
  const { code } = await openOAuthPopup(
    authUrl,
    'Code Space — GitHub Sign In',
    'codespace-github-oauth',
    state,
    redirectOrigin
  );

  return postJson<AuthResponse>('/auth/github', { code, state, codeVerifier });
}

export async function oauthSignInWithGoogle(): Promise<AuthResponse> {
  if (!GOOGLE_CLIENT_ID) {
    throw new Error('Google OAuth is not configured (missing VITE_GOOGLE_CLIENT_ID).');
  }

  const { state, codeVerifier, codeChallenge } = await postJson<InitResponse>('/auth/google/init');

  const authUrl =
    `https://accounts.google.com/o/oauth2/v2/auth` +
    `?client_id=${encodeURIComponent(GOOGLE_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(GOOGLE_REDIRECT_URI)}` +
    `&response_type=code` +
    `&scope=${encodeURIComponent('openid email profile')}` +
    `&state=${encodeURIComponent(state)}` +
    `&code_challenge=${encodeURIComponent(codeChallenge)}` +
    `&code_challenge_method=S256` +
    `&prompt=select_account`;

  const redirectOrigin = new URL(GOOGLE_REDIRECT_URI).origin;
  const { code } = await openOAuthPopup(
    authUrl,
    'Code Space — Google Sign In',
    'codespace-google-oauth',
    state,
    redirectOrigin
  );

  return postJson<AuthResponse>('/auth/google', { code, state, codeVerifier });
}

export function getOAuthConfigStatus() {
  return {
    githubConfigured: Boolean(GITHUB_CLIENT_ID),
    googleConfigured: Boolean(GOOGLE_CLIENT_ID),
    apiBase: API_BASE,
  };
}
