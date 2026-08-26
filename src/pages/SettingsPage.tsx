import { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { useTheme } from '../hooks/useTheme';

export function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [timezone, setTimezone] = useState('UTC');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetch = async () => {
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        const { data: profile } = await supabase.from('profiles').select('timezone, theme').eq('id', session.session.user.id).single();
        const { data: settings } = await supabase.from('settings').select('notification_email, reminder_timezone').eq('user_id', session.session.user.id).single();
        if (profile) {
          setTimezone(profile.timezone || 'UTC');
          if (profile.theme) setTheme(profile.theme as any);
        }
        if (settings) {
          setEmailNotifications(settings.notification_email ?? true);
        }
      }
    };
    fetch();
  }, [setTheme]);

  const saveProfile = async () => {
    setLoading(true);
    const { data: session } = await supabase.auth.getSession();
    if (session.session) {
      await supabase.from('profiles').update({ timezone, theme }).eq('id', session.session.user.id);
    }
    setLoading(false);
  };

  return (
    <AppShell showHeader={false}>
      <div className="max-w-2xl mx-auto px-4 md:px-0">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-6">Settings</h1>
        <div className="space-y-6">
          <Card>
            <h2 className="text-base font-bold tracking-tight mb-4">Appearance</h2>
            <div className="flex gap-3">
              <button onClick={() => setTheme('light')} className={`flex-1 rounded-xl border p-4 text-left transition-all ${theme === 'light' ? 'border-emerald-300 bg-emerald-50 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10' : 'border-subtle hover:border-emerald-200 bg-background'}`}>
                <Sun size={20} className="mb-3 text-amber-500" />
                <p className="text-sm font-bold">Light</p>
                <p className="text-xs text-text-secondary">Soft off-white surfaces</p>
              </button>
              <button onClick={() => setTheme('dark')} className={`flex-1 rounded-xl border p-4 text-left transition-all ${theme === 'dark' ? 'border-emerald-300 bg-emerald-50 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/10' : 'border-subtle hover:border-emerald-200 bg-background'}`}>
                <Moon size={20} className="mb-3 text-indigo-400" />
                <p className="text-sm font-bold">Dark</p>
                <p className="text-xs text-text-secondary">Deep charcoal surfaces</p>
              </button>
            </div>
          </Card>

          <Card>
            <h2 className="text-base font-bold tracking-tight mb-4">Preferences</h2>
            <div className="space-y-4">
              <Input label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="UTC" />
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={emailNotifications} onChange={(e) => setEmailNotifications(e.target.checked)} className="w-5 h-5 rounded border-subtle text-emerald-600 focus:ring-emerald-500" />
                <div>
                  <p className="text-sm font-medium text-text-primary">Email Notifications</p>
                  <p className="text-xs text-text-secondary">Receive weekly reviews and reminders</p>
                </div>
              </label>
            </div>
            <Button onClick={saveProfile} variant="primary" className="mt-5" disabled={loading}>{loading ? 'Saving...' : 'Save Changes'}</Button>
          </Card>

          <Card>
            <h2 className="text-base font-bold tracking-tight mb-2">Account</h2>
            <p className="text-xs text-text-secondary">Your account is protected by Supabase Auth with row-level security.</p>
            <Badge variant="success" className="mt-3">Secure</Badge>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
