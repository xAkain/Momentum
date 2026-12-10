# Momentum

A visual habit tracker: schedules, streaks, a yearly consistency heatmap, analytics, goals and server-validated XP.

Built with React 19, TypeScript, Vite, Tailwind CSS v4 and Supabase (Postgres + Auth).

---

## Features

| Area | What it does |
| --- | --- |
| Habits | Binary, numeric, target ("3 problems/day") and avoidance habits; daily, weekday, specific-day and "N× per week" schedules; rest days; pause/archive. |
| Daily loop | One row per habit per calendar day, incremental targets, and undo for mis-taps. |
| Streaks | Only scheduled days count, an unfinished today never breaks a streak, frozen days count as complete, weekly quotas are measured in weeks. |
| Heatmap & calendar | 53-week contribution grid plus a month view, keyboard navigable, click any day for a full breakdown. |
| Analytics | Schedule-aware completion rate, weekday breakdown, weekly trend, per-habit rates and streaks, category performance. |
| Goals | Link habits to a goal; progress is the average consistency of the linked habits. |
| XP & achievements | XP per completion, levels, perfect-day bonus, streak milestones and eight achievements — all awarded in Postgres. |
| Settings | Theme (light/dark/system), timezone, reminders, reduced motion, sign out. |

### Honesty rules baked into the code

* Every metric is computed from the user's own completions and schedule. Empty states say "no data" instead of showing sample numbers.
* All day bucketing uses a `DateKey` (`YYYY-MM-DD`) in the user's timezone. No local-midnight/UTC conversion, so travel and device changes never rewrite history.
* XP and achievements are **never** written by the browser (see [Security model](#security-model)).

---

## Quick start

### 1. Prerequisites

* Node.js 22+ and npm
* A free [Supabase](https://supabase.com) project

### 2. Install and configure

```bash
git clone <your-fork-url> momentum
cd momentum
npm install
cp .env.example .env
```

Fill in `.env` with **Project Settings → API**:

```dotenv
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-ANON-KEY
```

`.env` is git-ignored. Only the anon/public key belongs here — never the `service_role` key.

### 3. Apply the database migrations

Either with the Supabase CLI:

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

or by pasting every file in [`supabase/migrations`](supabase/migrations) into the dashboard **SQL editor** in filename order and running them.

The migrations are self-contained and idempotent: they create the enums, tables, indexes, the `handle_new_user` trigger (profile + settings on signup), the XP/achievement functions, seeded achievement definitions, every RLS policy and the table privileges needed by the `authenticated` role.

> If an existing database shows `permission denied for table categories`, apply [`supabase/migrations/20261209000001_fix_table_grants.sql`](supabase/migrations/20261209000001_fix_table_grants.sql) (or run `supabase db push`). RLS filters rows but does not itself grant `SELECT`/`INSERT` privileges.

### 4. Auth settings

* Email confirmation is **on by default**. That is supported: signup shows "check your email" and the profile row is created by the database trigger, so nothing breaks while unconfirmed.
* For instant local testing you can turn it off under **Authentication → Providers → Email**.
* **Production / shared deploys:** Supabase's built-in email service is development-only and heavily rate-limited (a few emails per hour). If you deploy the app and share it, sign-ups will fail with "email rate limit exceeded" once that limit is hit. Fix it one of two ways:
  * **Recommended:** configure a custom SMTP provider under **Project Settings → Authentication → SMTP Settings** (Resend, Brevo, Postmark, SES, etc.). This is required for any real user-facing deployment.
  * **Quick demo workaround:** turn off "Confirm email" under **Authentication → Providers → Email** so sign-up creates a session immediately with no confirmation email. Only use this for trusted/demo deployments, since addresses are not verified.
* Add your site URL to **Authentication → URL Configuration** (e.g. `http://localhost:5173` for local dev, and your deployed URL like `https://your-app.vercel.app` for production). Add the same URL(s) to the **Redirect URLs** allow list so email-confirmation and password-reset links return to the right place.

### 5. Run

```bash
npm run dev        # http://localhost:5173
```

If the env vars are missing or still placeholders, the app renders a setup screen explaining exactly what to do instead of a blank page.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Vite dev server (binds `0.0.0.0`) |
| `npm run build` | Typecheck (`tsc -b`) + production build |
| `npm run preview` | Serve the production build |
| `npm test` | Vitest unit, migration-grant and DOM smoke tests (85 tests) |
| `npm run test:watch` | Vitest in watch mode |
| `npm run typecheck` | TypeScript only |
| `npm run lint` | Oxlint |

CI (`.github/workflows/ci.yml`) runs lint → typecheck → test → build → SQL parse check on every push to `main` and every PR.

---

## Project structure

```
src/
  components/          UI: HabitCard, HabitForm, Heatmap, Calendar, DayDetailModal, dialogs…
  context/             AuthContext (session + profile + today), ThemeContext
  hooks/               useHabitData (shared loader), useDialogA11y (focus trap/Escape)
  lib/                 Pure domain logic + data access
    dates.ts           DateKey helpers (timezone-safe, UTC-math)
    schedule.ts        isScheduledOn / weekly quotas / labels
    streaks.ts         streaks, daily consistency, habit rates
    analytics.ts       computeAnalytics (pure) + fetcher
    completions.ts     completion CRUD, completion index, XP/achievement RPC
    xp.ts              level thresholds/progress, XP reads
    achievements.ts    catalogue + progress derivation
    goals.ts           goal progress
    insights.ts        pure insight generation
  pages/               Route-level screens
supabase/migrations/   SQL schema (single source of truth)
```

### Data model notes

* `habit_completions.completed_on date` + `unique (habit_id, completed_on)` — one row per habit per day. Incrementing a target habit updates the row rather than inserting duplicates.
* `habit_completions.completed_at` is kept for audit but is not used for bucketing.
* `xp_transactions.earned_on date` — so "XP today" is timezone-correct and stable.
* `profiles.timezone` drives `today` for every screen (`AuthContext` refreshes it every minute).
* Weekly-quota habits have no daily obligation; they are measured per week in streaks, analytics and goals.

---

## Security model

* **RLS everywhere.** Every table has row-level policies scoped to `auth.uid()`; `goal_habits` is scoped through its goal.
* **Server-awarded XP.** `xp_transactions` and `user_achievements` are `SELECT`-only for clients; both privileges are revoked and there are no insert policies. XP is written by:
  * `award_completion_xp()` — base XP per completion + the perfect-day bonus (idempotent via `unique (user_id, reason)`).
  * `evaluate_achievements(p_today)` — `SECURITY DEFINER` RPC that computes streaks server-side, unlocks achievements and grants milestone bonuses.
* **Profile bootstrap.** A trigger on `auth.users` creates `profiles` and `settings`. The browser never inserts them; `AuthContext` only backfills accounts that predate the trigger.
* **Anon key only.** No `service_role` key is used client-side.

> If you change achievement definitions in `src/lib/achievements.ts`, update the seed in the migration too — keys are a foreign key.

---

## Testing

```bash
npm test
```

Coverage focuses on the logic most likely to regress:

* `dates` — timezone bucketing, DST-safe arithmetic, leap years
* `schedule` — every schedule type, rest days, weekly quotas, start dates
* `streaks` — unfinished today, missed days, unscheduled completions, freezes, weekly streaks
* `analytics` — schedule-aware rates, weekday buckets, streaks not truncated by range, empty accounts
* `xp` — level thresholds, progress at boundaries, max level
* `completions` — target/numeric/binary rules, index building
* `achievements`, `goals` — stat derivation and progress
* `app.smoke` — the app mounts, the auth screen renders, protected routes redirect, the missing-config screen appears (jsdom)

There is no component/E2E suite yet; add Vitest + Testing Library when the UI stabilises.

---

## Linting

Oxlint is configured with React, TypeScript and Oxc plugins. Two deliberate settings:

* `react/only-export-components` is disabled for `src/context/*` — context files intentionally export both a provider and a hook.
* `react/set-state-in-effect` is off — pages load data in effects (there is no data-fetching library yet); React Compiler's rule cannot distinguish those from cascading renders here.

---

## Known limitations / next steps

* **No notifications UI.** The `notifications` table and reminder fields exist, but nothing sends or displays them.
* **No OAuth or magic links.** Email + password only (plus password reset).
* **One timezone per account.** History is bucketed by the profile timezone; changing it reinterprets past days. Per-completion offsets are not stored.
* **Weekly-quota streaks are excluded from streak achievements** (achievement SQL measures daily streaks).
* **No offline mode / optimistic cache.** `useHabitData` refetches after each mutation.

---

## License

MIT — see [LICENSE](LICENSE). Change the copyright line if you fork this for your own product.

## Contributing

1. Create a branch, make the change.
2. Run `npm run lint && npm run typecheck && npm test`.
3. If you touch the schema, add a new file under `supabase/migrations/` instead of editing the existing one in a deployed environment.
4. Open a PR — CI must be green.
