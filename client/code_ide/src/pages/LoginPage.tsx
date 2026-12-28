import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { ArrowLeft, Github, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ModeToggle } from '@/components/Provider/Theme/toggletheme';
import BrandLogo from '@/components/BrandLogo';
import { useAuthStore } from '@/store/useAuthStore';
import { getOAuthConfigStatus } from '@/services/oauth';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.82-.07-1.64-.22-2.43H12v4.61h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.92l-3.87-3c-1.08.72-2.46 1.15-4.08 1.15-3.13 0-5.78-2.11-6.73-4.96H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.27a7.2 7.2 0 0 1 0-4.54v-3.1H1.28a12 12 0 0 0 0 10.74l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.63l3.99 3.1c.95-2.85 3.6-4.96 6.73-4.96Z"
      />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/dashboard';
  const user = useAuthStore((s) => s.user);
  const isSigningIn = useAuthStore((s) => s.isSigningIn);
  const error = useAuthStore((s) => s.error);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const signInWithGithub = useAuthStore((s) => s.signInWithGithub);
  const signInAsDemo = useAuthStore((s) => s.signInAsDemo);
  const clearError = useAuthStore((s) => s.clearError);

  const config = getOAuthConfigStatus();

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleGoogle = async () => {
    try {
      const signedIn = await signInWithGoogle();
      toast.success(`Welcome, ${signedIn.name || signedIn.email}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Google sign-in failed');
    }
  };

  const handleGithub = async () => {
    try {
      const signedIn = await signInWithGithub();
      toast.success(`Welcome, ${signedIn.name || signedIn.githubUsername || signedIn.email}!`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'GitHub sign-in failed');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between px-6">
        <Button variant="ghost" size="sm" onClick={() => navigate('/')} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <ModeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
          <div className="flex flex-col items-center text-center">
            <BrandLogo size="lg" />
            <h1 className="mt-5 text-2xl font-bold tracking-tight">Sign in to Code Space</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Connect with Google or GitHub using OAuth 2.0 + PKCE.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            <Button
              variant="outline"
              size="lg"
              disabled={isSigningIn !== null || !config.googleConfigured}
              onClick={handleGoogle}
              className="h-11 w-full gap-3 text-sm font-semibold"
            >
              {isSigningIn === 'google' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <GoogleIcon className="h-4 w-4" />
              )}
              {isSigningIn === 'google' ? 'Connecting Google...' : 'Continue with Google'}
            </Button>

            <Button
              variant="outline"
              size="lg"
              disabled={isSigningIn !== null || !config.githubConfigured}
              onClick={handleGithub}
              className="h-11 w-full gap-3 text-sm font-semibold"
            >
              {isSigningIn === 'github' ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Github className="h-4 w-4" />
              )}
              {isSigningIn === 'github' ? 'Connecting GitHub...' : 'Continue with GitHub'}
            </Button>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-500">
              {error}
            </div>
          )}

          {(!config.googleConfigured || !config.githubConfigured) && (
            <p className="mt-4 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-600 dark:text-amber-400">
              Missing client ID env var(s) in <code>client/code_ide/.env</code>:{' '}
              {!config.googleConfigured && 'VITE_GOOGLE_CLIENT_ID '}
              {!config.githubConfigured && 'VITE_GITHUB_CLIENT_ID'}
            </p>
          )}

          <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            Protected with OAuth 2.0 state validation &amp; PKCE (S256)
          </p>

          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => {
                signInAsDemo();
                toast.success('Signed in as Demo User');
                navigate(redirectTo, { replace: true });
              }}
              className="text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Demo user
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
