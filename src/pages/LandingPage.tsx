import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  Flame,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { useTheme } from '../context/ThemeContext';
import { Sun } from 'lucide-react';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Schedules that match real life',
    body: 'Daily, weekdays, specific days, or a “3× per week” quota. Rest days never break a streak.',
  },
  {
    icon: Flame,
    title: 'Streaks without the shame',
    body: 'Only scheduled days count, an unfinished today never resets you, and freezes protect a bad day.',
  },
  {
    icon: BarChart3,
    title: 'A year at a glance',
    body: 'A contribution-style heatmap and calendar showing the share of due habits you completed each day.',
  },
  {
    icon: Target,
    title: 'Goals that connect',
    body: 'Link habits to a goal and see progress as the average consistency of those habits.',
  },
  {
    icon: Trophy,
    title: 'XP and achievements',
    body: 'Earn XP per completion, level up, and unlock milestones — validated in the database, not the browser.',
  },
  {
    icon: Smartphone,
    title: 'Works on your phone',
    body: 'Thumb-friendly bottom navigation, readable charts and dark mode that follows your system.',
  },
];

const HONESTY_POINTS = [
  'Every number is computed from your own completions and schedule — there are no sample statistics.',
  'Days are calculated in your timezone, so travel and device changes do not rewrite your history.',
  'You can undo any completion, pause a habit, or archive it without losing history.',
];

export function LandingPage() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-background text-text-primary antialiased">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 md:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-md">
            <span className="text-base font-extrabold leading-none tracking-tighter text-white">M</span>
          </div>
          <span className="text-xl font-extrabold leading-none tracking-tighter">Momentum</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl p-2.5 text-text-secondary hover:bg-surface-subtle"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {resolvedTheme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>
          <Link to="/auth">
            <Button variant="primary" size="sm">
              Sign in
            </Button>
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <div className="absolute left-[-10%] top-[-20%] h-[600px] w-[600px] rounded-full bg-emerald-100/50 opacity-60 blur-3xl dark:bg-emerald-900/20" />
          <div className="absolute bottom-[-20%] right-[-10%] h-[600px] w-[600px] rounded-full bg-amber-100/40 opacity-60 blur-3xl dark:bg-amber-900/20" />
        </div>
        <div className="relative mx-auto max-w-6xl px-6 pb-16 pt-20 text-center md:px-8 md:pb-28 md:pt-32">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-900/20 dark:text-emerald-300">
            <Sparkles size={14} strokeWidth={2.5} aria-hidden /> A calmer way to stay consistent
          </div>
          <h1 className="mb-6 text-5xl font-extrabold leading-[0.95] tracking-tighter md:text-7xl">
            Build consistency.
            <br />
            <span className="bg-gradient-to-r from-emerald-600 to-emerald-400 bg-clip-text text-transparent">
              See your progress.
            </span>
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg leading-relaxed text-text-secondary md:text-2xl">
            A visual habit tracker that turns everyday actions into streaks, charts and long-term growth. No shaming.
            Only momentum.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link to="/auth">
              <Button variant="primary" size="lg" className="gap-2 shadow-lg shadow-emerald-600/20">
                Start building momentum <ArrowRight size={18} aria-hidden />
              </Button>
            </Link>
            <a href="#how-it-works">
              <Button variant="outline" size="lg">
                See how it works
              </Button>
            </a>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20 md:px-8 md:py-28">
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-3xl font-extrabold tracking-tight md:text-4xl">How Momentum works</h2>
          <p className="mx-auto max-w-xl text-lg text-text-secondary">
            Track any habit, see your yearly consistency, and grow through positive reinforcement.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Zap,
              title: 'Create habits',
              body: 'Set a type, schedule, target and difficulty for study, fitness, health or anything else.',
            },
            {
              icon: Flame,
              title: 'Build streaks',
              body: 'Complete habits to grow streaks. Rest days and freezes protect progress rather than punish you.',
            },
            {
              icon: BarChart3,
              title: 'Review progress',
              body: 'Weekly reviews, weekday breakdowns and a yearly heatmap generated from your own history.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="rounded-2xl border border-subtle bg-surface p-6 shadow-sm md:p-8">
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300">
                  <Icon size={24} strokeWidth={2} aria-hidden />
                </div>
                <h3 className="mb-2 text-xl font-bold tracking-tight">{item.title}</h3>
                <p className="leading-relaxed text-text-secondary">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section id="features" className="border-y border-subtle bg-surface/50">
        <div className="mx-auto max-w-6xl px-6 py-20 md:px-8 md:py-28">
          <div className="mb-16 text-center">
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight md:text-4xl">Everything you need to stay on track</h2>
            <p className="mx-auto max-w-xl text-lg text-text-secondary">
              Small, focused features — each one explained by what it actually does.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div key={feature.title} className="rounded-2xl border border-subtle bg-surface p-6 shadow-sm">
                  <Icon size={22} className="mb-4 text-emerald-600" aria-hidden />
                  <h3 className="mb-2 text-base font-bold tracking-tight">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-text-secondary">{feature.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="data" className="mx-auto max-w-6xl px-6 py-20 md:px-8 md:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <Badge variant="success" className="mb-4">
              Your data, your numbers
            </Badge>
            <h2 className="mb-4 text-3xl font-extrabold tracking-tight md:text-4xl">No fabricated statistics</h2>
            <p className="mb-8 text-lg leading-relaxed text-text-secondary">
              Momentum never fills charts with demo values. Until you have real history, the app tells you so.
            </p>
            <ul className="space-y-3">
              {HONESTY_POINTS.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm leading-relaxed text-text-secondary">
                  <Check size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-subtle bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-sm font-bold uppercase tracking-wider text-text-tertiary">Example metrics</h3>
              <Badge variant="info">Illustration</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Completion rate', hint: 'Completed ÷ scheduled' },
                { label: 'Current streak', hint: 'Consecutive scheduled days' },
                { label: 'Perfect days', hint: 'Every due habit done' },
                { label: 'XP this week', hint: 'Sum of earned XP' },
              ].map((card) => (
                <div key={card.label} className="rounded-2xl border border-subtle bg-background p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">{card.label}</p>
                  <p className="mt-2 text-sm font-semibold text-text-primary">{card.hint}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-subtle">
                    <div className="h-full w-0 rounded-full bg-emerald-500" />
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-text-tertiary">
              Labels only — Momentum fills these from your own history once you start tracking.
            </p>
          </div>
        </div>
      </section>

      <section id="mobile" className="mx-auto max-w-5xl px-6 py-20 text-center md:px-8 md:py-28">
        <h2 className="mb-4 text-3xl font-extrabold tracking-tight md:text-4xl">Built for your pocket</h2>
        <p className="mx-auto mb-12 max-w-xl text-lg text-text-secondary">
          The heatmap stays readable, navigation stays compact, and your progress stays with you.
        </p>
        <div className="flex flex-wrap justify-center gap-6 md:gap-8">
          <div className="w-48 rounded-3xl border border-subtle bg-surface p-5 shadow-xl md:w-56">
            <Smartphone size={32} className="mx-auto mb-4 text-emerald-600" strokeWidth={1.5} aria-hidden />
            <h3 className="mb-1 text-sm font-bold">Bottom navigation</h3>
            <p className="text-xs leading-snug text-text-secondary">Thumb-friendly access to every screen.</p>
          </div>
          <div className="w-48 rounded-3xl border border-subtle bg-surface p-5 shadow-xl md:w-56">
            <ShieldCheck size={32} className="mx-auto mb-4 text-amber-500" strokeWidth={1.5} aria-hidden />
            <h3 className="mb-1 text-sm font-bold">Private by default</h3>
            <p className="text-xs leading-snug text-text-secondary">
              Row-level security means only you can read your data.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 pb-20 md:px-8 md:pb-28">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-800 px-8 py-14 text-center text-white shadow-2xl shadow-emerald-900/20 md:px-16 md:py-20">
          <div className="absolute -right-8 -top-8 h-64 w-64 rounded-full bg-white/5" aria-hidden />
          <div className="absolute -bottom-8 -left-8 h-48 w-48 rounded-full bg-white/5" aria-hidden />
          <h2 className="relative mb-5 text-3xl font-extrabold tracking-tight md:text-5xl">Build your momentum today</h2>
          <p className="relative mx-auto mb-9 max-w-lg text-lg text-emerald-50 md:text-xl">
            Consistency is a practice, not perfection. Start with one habit and see where it takes you.
          </p>
          <Link to="/auth">
            <Button variant="primary" size="lg" className="gap-2 bg-white text-emerald-700 shadow-xl shadow-black/10 hover:bg-emerald-50">
              Create your account <ArrowRight size={18} aria-hidden />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-subtle bg-surface/30">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-12 md:grid-cols-4 md:px-8 md:py-16">
          <div className="md:col-span-2">
            <Link to="/" className="mb-3 flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-sm">
                <span className="text-sm font-extrabold leading-none tracking-tighter text-white">M</span>
              </div>
              <span className="text-xl font-extrabold leading-none tracking-tighter">Momentum</span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-text-secondary">
              A visual habit tracker for consistency, streaks and long-term progress.
            </p>
          </div>
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-text-tertiary">Product</h4>
            <ul className="space-y-2.5 text-sm text-text-secondary">
              <li>
                <a href="#how-it-works" className="transition-colors hover:text-text-primary">
                  How it works
                </a>
              </li>
              <li>
                <a href="#features" className="transition-colors hover:text-text-primary">
                  Features
                </a>
              </li>
              <li>
                <a href="#data" className="transition-colors hover:text-text-primary">
                  Your data
                </a>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="mb-4 text-xs font-bold uppercase tracking-wider text-text-tertiary">Account</h4>
            <ul className="space-y-2.5 text-sm text-text-secondary">
              <li>
                <Link to="/auth" className="transition-colors hover:text-text-primary">
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/auth" className="transition-colors hover:text-text-primary">
                  Create an account
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="transition-colors hover:text-text-primary">
                  Dashboard
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-6 pb-8 text-xs text-text-tertiary md:px-8">
          © {new Date().getFullYear()} Momentum. Built with React, TypeScript and Supabase.
        </div>
      </footer>
    </div>
  );
}
