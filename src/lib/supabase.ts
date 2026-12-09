import { createClient } from '@supabase/supabase-js';

/**
 * Supabase configuration.
 *
 * The old code called `createClient('', '')`, which throws during module
 * evaluation and left users staring at a blank page. We now always create a
 * client (so imports never explode) and expose a `supabaseConfig` object that
 * the UI uses to render an actionable configuration screen.
 */

const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const hasUrl = url.length > 0;
const hasKey = anonKey.length > 0;
const looksLikePlaceholder = /your-project|your-anon-key|example\.com/i.test(url + anonKey);

export const supabaseConfig = {
  url,
  hasUrl,
  hasKey,
  ok: hasUrl && hasKey && !looksLikePlaceholder,
  problems: [
    ...(hasUrl ? [] : ['VITE_SUPABASE_URL is missing']),
    ...(hasKey ? [] : ['VITE_SUPABASE_ANON_KEY is missing']),
    ...(hasUrl && hasKey && looksLikePlaceholder
      ? ['VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY still contain the placeholder values from .env.example']
      : []),
  ],
} as const;

// Placeholder values keep module evaluation safe; every query will surface a
// normal Supabase error, and the UI shows the configuration screen instead.
const fallbackUrl = 'https://placeholder.supabase.co';

export const supabase = createClient(hasUrl ? url : fallbackUrl, hasKey ? anonKey : 'placeholder-anon-key', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storageKey: 'momentum-auth',
  },
});
