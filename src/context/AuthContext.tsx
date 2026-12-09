import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { detectTimeZone, isValidTimeZone, todayKey, type DateKey } from '../lib/dates';
import type { Profile } from '../types';

/**
 * Single source of session + profile state.
 * Pages no longer each call `getSession()` and silently do nothing when it is
 * missing — `ProtectedRoute` handles that, and `today` is derived from the
 * profile timezone so every page buckets days identically.
 */

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  error: string | null;
  timeZone: string;
  today: DateKey;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<Profile, 'display_name' | 'timezone' | 'theme'>>) => Promise<{ ok: boolean; error?: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEFAULT_PROFILE_NAME = 'Friend';

async function loadProfile(user: User): Promise<{ profile: Profile | null; error: string | null }> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) return { profile: null, error: error.message };
  if (data) return { profile: data as Profile, error: null };

  // Fallback for accounts created before the `handle_new_user` trigger existed.
  const fallback: Profile = {
    id: user.id,
    display_name:
      (user.user_metadata?.display_name as string | undefined)?.trim() ||
      user.email?.split('@')[0] ||
      DEFAULT_PROFILE_NAME,
    timezone: detectTimeZone(),
    theme: 'system',
    created_at: new Date().toISOString(),
  };
  const { data: created, error: createError } = await supabase
    .from('profiles')
    .upsert(fallback, { onConflict: 'id' })
    .select()
    .maybeSingle();
  if (createError) return { profile: fallback, error: createError.message };
  return { profile: (created as Profile) ?? fallback, error: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [today, setToday] = useState<DateKey>(() => todayKey());
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const applyProfile = useCallback(async (nextSession: Session | null) => {
    if (!mounted.current) return;
    setSession(nextSession);
    if (!nextSession?.user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    const { profile: loaded, error: profileError } = await loadProfile(nextSession.user);
    if (!mounted.current) return;
    setProfile(loaded);
    setError(profileError);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      void applyProfile(data.session);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      void applyProfile(nextSession);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [applyProfile]);

  const timeZone = useMemo(() => {
    const candidate = profile?.timezone ?? detectTimeZone();
    return isValidTimeZone(candidate) ? candidate : 'UTC';
  }, [profile?.timezone]);

  // Keep "today" fresh across midnight without a reload.
  useEffect(() => {
    setToday(todayKey(timeZone));
    const interval = window.setInterval(() => setToday(todayKey(timeZone)), 60_000);
    return () => window.clearInterval(interval);
  }, [timeZone]);

  const refreshProfile = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session?.user) return;
    const { profile: loaded } = await loadProfile(data.session.user);
    if (mounted.current) setProfile(loaded);
  }, []);

  const updateProfile: AuthContextValue['updateProfile'] = useCallback(
    async (patch) => {
      if (!profile) return { ok: false, error: 'Not signed in' };
      const next: Profile = { ...profile, ...patch };
      setProfile(next); // optimistic
      const { error: updateError } = await supabase
        .from('profiles')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('id', profile.id);
      if (updateError) {
        setProfile(profile);
        return { ok: false, error: updateError.message };
      }
      return { ok: true };
    },
    [profile],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    if (mounted.current) {
      setSession(null);
      setProfile(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      error,
      timeZone,
      today,
      signOut,
      refreshProfile,
      updateProfile,
    }),
    [session, profile, loading, error, timeZone, today, signOut, refreshProfile, updateProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

