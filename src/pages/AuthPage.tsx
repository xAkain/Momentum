import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate('/dashboard');
    });
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName } } });
        if (error) throw error;
        if (data.user) {
          // Create profile and settings after signup
          await supabase.from('profiles').insert({ id: data.user.id, display_name: displayName || email.split('@')[0], timezone: 'UTC', theme: 'system' });
          await supabase.from('settings').insert({ user_id: data.user.id, notification_email: true, notification_reminder_hour: 20, reminder_timezone: 'UTC', weekly_review_day: 0, reduced_motion: false });
          navigate('/onboarding');
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/dashboard');
      }
    } catch (err: any) {
      setMessage(err.message || 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2.5 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-md">
              <span className="text-white font-extrabold text-lg tracking-tighter leading-none">M</span>
            </div>
            <span className="text-2xl font-extrabold tracking-tighter text-text-primary leading-none">Momentum</span>
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight mb-2">{mode === 'signup' ? 'Create your account' : 'Welcome back'}</h1>
          <p className="text-text-secondary">{mode === 'signup' ? 'Start building consistency today.' : 'Sign in to continue your journey.'}</p>
        </div>

        <form onSubmit={handleSubmit} className="bg-surface border border-subtle rounded-2xl shadow-sm p-6 md:p-8 space-y-4">
          {mode === 'signup' && (
            <Input id="name" label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Your name" required />
          )}
          <Input id="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" required />
          <Input id="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" required />
          <Button type="submit" variant="primary" className="w-full gap-2" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Sign In'} {loading ? null : <ArrowRight size={16} />}
          </Button>
          {message && <p className="text-sm text-red-600 font-medium">{message}</p>}
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-text-secondary">
            {mode === 'signup' ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button onClick={() => { setMode(mode === 'signup' ? 'login' : 'signup'); setMessage(''); }} className="font-semibold text-emerald-600 hover:text-emerald-700 hover:underline">{mode === 'signup' ? 'Sign in' : 'Create account'}</button>
          </p>
        </div>
      </div>
    </div>
  );
}
