import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Monitor, Moon, Sun } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';
import { commonTimeZones, detectTimeZone, isValidTimeZone } from '../lib/dates';
import type { ThemePreference } from '../types';

interface SettingsRow {
  notification_email: boolean;
  notification_reminder_hour: number;
  reduced_motion: boolean;
}

export function SettingsPage() {
  const { user, profile, updateProfile, signOut, timeZone } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [zone, setZone] = useState('UTC');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [reminderHour, setReminderHour] = useState(20);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setZone(isValidTimeZone(profile.timezone) ? profile.timezone : 'UTC');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    supabase
      .from('settings')
      .select('notification_email, notification_reminder_hour, reduced_motion')
      .eq('user_id', user.id)
      .maybeSingle<SettingsRow>()
      .then(({ data }) => {
        if (!active || !data) return;
        setEmailNotifications(data.notification_email ?? true);
        setReminderHour(data.notification_reminder_hour ?? 20);
        setReducedMotion(data.reduced_motion ?? false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  // Reflect the reduced-motion preference in the DOM (CSS honours it).
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion);
  }, [reducedMotion]);

  const applyThemeChoice = async (next: ThemePreference) => {
    setTheme(next);
    const result = await updateProfile({ theme: next });
    if (!result.ok) setMessage({ tone: 'error', text: result.error ?? 'Could not save theme' });
  };

  const save = async () => {
    if (!user) return;
    if (!isValidTimeZone(zone)) {
      setMessage({ tone: 'error', text: 'That is not a valid IANA timezone (e.g. Asia/Singapore).' });
      return;
    }
    setSaving(true);
    setMessage(null);

    const profileResult = await updateProfile({
      display_name: displayName.trim() || profile?.display_name || 'Friend',
      timezone: zone,
      theme,
    });
    if (!profileResult.ok) {
      setMessage({ tone: 'error', text: profileResult.error ?? 'Could not save profile' });
      setSaving(false);
      return;
    }

    const { error } = await supabase.from('settings').upsert(
      {
        user_id: user.id,
        notification_email: emailNotifications,
        notification_reminder_hour: reminderHour,
        reminder_timezone: zone,
        reduced_motion: reducedMotion,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' },
    );

    setSaving(false);
    setMessage(
      error
        ? { tone: 'error', text: `Profile saved, but preferences failed: ${error.message}` }
        : { tone: 'success', text: 'Settings saved.' },
    );
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const themeOptions: { value: ThemePreference; label: string; description: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Light', description: 'Warm stone surfaces', icon: Sun },
    { value: 'dark', label: 'Dark', description: 'Deep charcoal', icon: Moon },
    { value: 'system', label: 'System', description: 'Follow the OS', icon: Monitor },
  ];

  const zones = Array.from(new Set([detectTimeZone(), ...commonTimeZones(), zone]));

  return (
    <AppShell showHeader={false}>
      <div className="mx-auto max-w-2xl px-4 md:px-0">
        <h1 className="mb-6 text-3xl font-extrabold tracking-tight md:text-4xl">Settings</h1>

        {message && (
          <Card
            className={`mb-6 p-4 ${
              message.tone === 'error'
                ? 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-900/10'
                : 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-900/10'
            }`}
          >
            <p
              role={message.tone === 'error' ? 'alert' : 'status'}
              className={`text-sm font-medium ${
                message.tone === 'error' ? 'text-red-700 dark:text-red-300' : 'text-emerald-800 dark:text-emerald-200'
              }`}
            >
              {message.text}
            </p>
          </Card>
        )}

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 text-base font-bold tracking-tight">Appearance</h2>
            <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Theme">
              {themeOptions.map((option) => {
                const Icon = option.icon;
                const active = theme === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => void applyThemeChoice(option.value)}
                    aria-pressed={active}
                    className={`rounded-xl border p-4 text-left transition-all ${
                      active
                        ? 'border-emerald-300 bg-emerald-50 shadow-sm dark:border-emerald-700 dark:bg-emerald-900/20'
                        : 'border-subtle bg-background hover:border-emerald-200'
                    }`}
                  >
                    <Icon size={20} className={active ? 'mb-3 text-emerald-600' : 'mb-3 text-text-tertiary'} aria-hidden />
                    <p className="text-sm font-bold">{option.label}</p>
                    <p className="text-xs text-text-secondary">{option.description}</p>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 text-base font-bold tracking-tight">Profile</h2>
            <div className="space-y-4">
              <Input
                id="display-name"
                label="Display name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <div>
                <label htmlFor="timezone" className="mb-1.5 block text-sm font-medium text-text-secondary">
                  Timezone
                </label>
                <select
                  id="timezone"
                  value={zone}
                  onChange={(event) => setZone(event.target.value)}
                  className="w-full rounded-lg border border-subtle bg-surface px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                >
                  {zones.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-text-tertiary">
                  Days, streaks and the heatmap are calculated in this zone (currently {timeZone}). Detected:{' '}
                  {detectTimeZone()}.
                </p>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 text-base font-bold tracking-tight">Preferences</h2>
            <div className="space-y-4">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(event) => setEmailNotifications(event.target.checked)}
                  className="h-5 w-5 rounded border-subtle text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  <span className="block text-sm font-medium text-text-primary">Email notifications</span>
                  <span className="block text-xs text-text-secondary">Weekly review and reminders</span>
                </span>
              </label>

              <div>
                <label htmlFor="reminder-hour" className="mb-1.5 block text-sm font-medium text-text-secondary">
                  Reminder hour ({reminderHour}:00)
                </label>
                <input
                  id="reminder-hour"
                  type="range"
                  min={0}
                  max={23}
                  value={reminderHour}
                  onChange={(event) => setReminderHour(Number(event.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>

              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(event) => setReducedMotion(event.target.checked)}
                  className="h-5 w-5 rounded border-subtle text-emerald-600 focus:ring-emerald-500"
                />
                <span>
                  <span className="block text-sm font-medium text-text-primary">Reduce motion</span>
                  <span className="block text-xs text-text-secondary">Minimise animations across the app</span>
                </span>
              </label>
            </div>
            <Button onClick={save} variant="primary" className="mt-5" disabled={saving}>
              {saving ? 'Saving…' : 'Save changes'}
            </Button>
          </Card>

          <Card>
            <h2 className="mb-2 text-base font-bold tracking-tight">Account</h2>
            <p className="text-xs text-text-secondary">
              Signed in as {profile?.display_name ?? 'unknown'} ({user?.email ?? 'no email'}). Data is protected by
              Supabase row-level security.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button variant="outline" onClick={handleSignOut} className="gap-2">
                <LogOut size={14} aria-hidden /> Sign out
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
