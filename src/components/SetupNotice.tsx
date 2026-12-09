import { useEffect, useMemo, useState } from 'react';

/**
 * Configuration screen shown when Supabase env vars are missing.
 *
 * Previously a missing `.env` threw during module evaluation and the page
 * stayed blank with only a console error.
 */
export function SetupNotice() {
  const [copied, setCopied] = useState(false);

  const snippet = useMemo(
    () => "VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co\nVITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY",
    [],
  );

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 py-16">
      <div className="w-full max-w-xl">
        <h1 className="mb-2 text-2xl font-extrabold tracking-tight">Supabase is not configured</h1>
        <p className="mb-6 text-sm leading-relaxed text-text-secondary">
          Momentum stores data in your own Supabase project. Add the project URL and anon key to a{' '}
          <code className="rounded bg-surface-subtle px-1 py-0.5">.env</code> file, then apply the SQL migration.
        </p>
        <pre className="mb-4 overflow-x-auto rounded-xl border border-subtle bg-surface p-4 text-xs text-text-secondary">
          {snippet}
        </pre>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={copy}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            {copied ? 'Copied' : 'Copy snippet'}
          </button>
          <a
            href="https://supabase.com/dashboard"
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-text-primary hover:bg-surface-subtle"
          >
            Open Supabase
          </a>
        </div>
        <ol className="mt-6 list-decimal space-y-2 pl-5 text-sm text-text-secondary">
          <li>Create a Supabase project and copy the URL plus the anon/public key.</li>
          <li>
            Save them in <code>.env</code> (see <code>.env.example</code>).
          </li>
          <li>
            Apply every file in <code>supabase/migrations/</code> in filename order, or run <code>supabase db push</code>.
          </li>
          <li>Restart the dev server.</li>
        </ol>
      </div>
    </div>
  );
}

