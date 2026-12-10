import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase, supabaseConfig } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Moon, Sun } from 'lucide-react';

type Mode = 'login' | 'signup';

/**
 * Auth screen.
 *
 * The profile row is created by the `handle_new_user` trigger, not by the
 * browser (the old client-side insert failed silently whenever email
 * confirmation was enabled, leaving the account unable to write anything).
 */
export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { session } = useAuth();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);
  const [resetSent, setResetSent] = useState(false);

  const redirectTo = (location.state as { from?: string } | null)?.from ?? '/dashboard';

  useEffect(() => {
    if (session) navigate(redirectTo, { replace: true });
  }, [session, navigate, redirectTo]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage(null);

    if (password.length < 8) {
      setMessage({ tone: 'error', text: 'Use at least 8 characters for your password.' });
      return;
    }
    if (mode === 'signup' && password !== confirmPassword) {
      setMessage({ tone: 'error', text: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { display_name: displayName.trim() || email.split('@')[0] },
            emailRedirectTo: `${window.location.origin}/auth`,
          },
        });
        if (error) throw error;

        if (data.session) {
          navigate('/onboarding', { replace: true });
        } else {
          setMessage({
            tone: 'success',
            text: 'Account created. Check your email to confirm your address, then sign in.',
          });
          setMode('login');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        navigate(redirectTo, { replace: true });
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : 'Something went wrong.';
      const lower = raw.toLowerCase();
      const text =
        lower.includes('rate limit') || lower.includes('security purposes')
          ? 'Too many attempts right now. Please wait a minute and try again.'
          : raw;
      setMessage({ tone: 'error', text });
    } finally {
      setLoading(false);
    }
  };

  const sendReset = async () => {
    if (!email.trim()) {
      setMessage({ tone: 'error', text: 'Enter your email first, then request a reset link.' });
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth`,
    });
    setLoading(false);
    if (error) setMessage({ tone: 'error', text: error.message });
    else {
      setResetSent(true);
      setMessage({ tone: 'success', text: 'Password reset email sent. Check your inbox.' });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mb-6 flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-md">
                <span className="text-lg font-extrabold leading-none tracking-tighter text-white">M</span>
              </div>
              <span className="text-2xl font-extrabold leading-none tracking-tighter text-text-primary">Momentum</span>
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-xl p-2.5 text-text-secondary hover:bg-surface-subtle"
              aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {resolvedTheme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
            </button>
          </div>
          <h1 className="mb-2 text-3xl font-extrabold tracking-tight">
            {mode === 'signup' ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="text-text-secondary">
            {mode === 'signup' ? 'Start building consistency today.' : 'Sign in to continue your journey.'}
          </p>
        </div>

        {!supabaseConfig.ok && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900 dark:bg-amber-900/20 dark:text-amber-200">
            Supabase is not configured yet. Copy <code>.env.example</code> to <code>.env</code> and add your project
            URL and anon key.
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-subtle bg-surface p-6 shadow-sm md:p-8">
          {mode === 'signup' && (
            <Input
              id="display-name"
              label="Display name"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="Your name"
              autoComplete="name"
            />
          )}
          <Input
            id="email"
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@email.com"
            autoComplete="email"
            required
          />
          <Input
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="At least 8 characters"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            minLength={8}
            required
          />
          {mode === 'signup' && (
            <Input
              id="confirm-password"
              label="Confirm password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              minLength={8}
              required
            />
          )}

          <Button type="submit" variant="primary" className="w-full gap-2" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}
            {loading ? null : <ArrowRight size={16} aria-hidden />}
          </Button>

          {message && (
            <p
              role={message.tone === 'error' ? 'alert' : 'status'}
              className={`text-sm font-medium ${
                message.tone === 'error' ? 'text-red-600 dark:text-red-400' : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {message.text}
            </p>
          )}

          {mode === 'login' && !resetSent && (
            <button
              type="button"
              onClick={sendReset}
              className="w-full text-center text-xs font-semibold text-text-tertiary hover:text-emerald-600"
            >
              Forgot your password?
            </button>
          )}
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-text-secondary">
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'signup' ? 'login' : 'signup');
                setMessage(null);
                setResetSent(false);
              }}
              className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline"
            >
              {mode === 'signup' ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
