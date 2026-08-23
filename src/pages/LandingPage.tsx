import { ArrowRight, Check, Sparkles, Flame, BarChart3, Trophy, Smartphone, Zap, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-text-primary antialiased">
      {/* Hero */}
      <section className="relative overflow-hidden bg-background">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-emerald-100/50 blur-3xl opacity-60 dark:bg-emerald-900/20" />
          <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-amber-100/40 blur-3xl opacity-60 dark:bg-amber-900/20" />
        </div>
        <div className="relative max-w-6xl mx-auto px-6 md:px-8 pt-24 md:pt-36 pb-16 md:pb-28 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-100 px-4 py-1.5 text-xs font-semibold text-emerald-700 mb-8 dark:bg-emerald-900/20 dark:border-emerald-900 dark:text-emerald-300">
            <Sparkles size={14} strokeWidth={2.5} /> A new way to stay consistent
          </div>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-extrabold tracking-tighter leading-[0.92] text-text-primary mb-6">
            Build consistency.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-600 to-emerald-400">See your progress.</span><br />
            Become your momentum.
          </h1>
          <p className="text-lg md:text-2xl text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            A visual habit tracker that turns everyday actions into streaks, progress, and long-term growth. No shaming. Only momentum.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href="/auth">
              <Button variant="primary" size="lg" className="gap-2 shadow-lg shadow-emerald-600/20 hover:shadow-emerald-600/30">
                Start Building Momentum <ArrowRight size={18} />
              </Button>
            </a>
            <a href="#how-it-works">
              <Button variant="outline" size="lg">See How It Works</Button>
            </a>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">How Momentum Works</h2>
          <p className="text-text-secondary text-lg max-w-xl mx-auto">Track any habit, see your yearly consistency, and grow through positive reinforcement.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="bg-surface border border-subtle rounded-2xl p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-5 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300">
              <Zap size={24} strokeWidth={2} />
            </div>
            <h3 className="text-xl font-bold tracking-tight mb-2">Create Habits</h3>
            <p className="text-text-secondary leading-relaxed">Build habits for study, fitness, health, or anything you want to improve. Set schedules, targets, and difficulty.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-5 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300">
              <Flame size={24} strokeWidth={2} />
            </div>
            <h3 className="text-xl font-bold tracking-tight mb-2">Build Streaks</h3>
            <p className="text-text-secondary leading-relaxed">Complete habits to grow streaks. Rest days and freezes protect your progress — never shame, always support.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 md:p-8 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 flex items-center justify-center mb-5 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-300">
              <Trophy size={24} strokeWidth={2} />
            </div>
            <h3 className="text-xl font-bold tracking-tight mb-2">Earn XP &amp; Achievements</h3>
            <p className="text-text-secondary leading-relaxed">Gain experience points, unlock achievements, and see your long-term growth with analytics and weekly reviews.</p>
          </div>
        </div>
      </section>

      {/* Contribution Heatmap */}
      <section className="border-y border-subtle bg-surface/50">
        <div className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <Badge variant="success" className="mb-4">Signature Feature</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Your Yearly Consistency, Made Visible</h2>
            <p className="text-text-secondary text-lg mb-6 leading-relaxed">Inspired by the concept of contribution graphs — but built for personal growth. Each square represents one day of your life. Watch your consistency grow in real emerald intensity.</p>
            <ul className="space-y-3">
              <li className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 dark:bg-emerald-900 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                5 intensity levels of emerald green
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 dark:bg-emerald-900 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                Daily consistency percentage
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 dark:bg-emerald-900 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                Hover for details: habits completed, XP earned, streak
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 dark:bg-emerald-900 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                Individual habit heatmaps
              </li>
              <li className="flex items-center gap-3 text-sm font-medium text-text-secondary">
                <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0 dark:bg-emerald-900 dark:text-emerald-300"><Check size={12} strokeWidth={3} /></span>
                Click any day for a detailed review
              </li>
            </ul>
          </div>
          <div className="bg-surface border border-subtle rounded-3xl shadow-xl p-6 md:p-8 overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-text-secondary tracking-wide uppercase">Consistency Heatmap</h3>
              <span className="text-xs text-text-tertiary">Last 365 days</span>
            </div>
            <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] md:grid-cols-[repeat(28,minmax(0,1fr))] gap-[3px]">
              {Array.from({ length: 28 }).map((_, i) => {
                const intensity = Math.random();
                let bg = 'bg-emerald-50';
                if (intensity > 0.85) bg = 'bg-emerald-600';
                else if (intensity > 0.65) bg = 'bg-emerald-400';
                else if (intensity > 0.4) bg = 'bg-emerald-300';
                else if (intensity > 0.2) bg = 'bg-emerald-200';
                return (
                  <div key={i} className={`aspect-square rounded-[2px] ${bg}`} title={`${new Date(2026, 0, 1 + Math.floor(i)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} — ${Math.round(intensity * 100)}%`} />
                );
              })}
            </div>
            <div className="flex items-center gap-3 mt-5 text-xs text-text-tertiary">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px] bg-emerald-50" /> Less</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px] bg-emerald-200" /></span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px] bg-emerald-300" /></span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px] bg-emerald-400" /></span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-[2px] bg-emerald-600" /> More</span>
            </div>
          </div>
        </div>
      </section>

      {/* Habit Tracking */}
      <section id="habits" className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Track Any Habit</h2>
          <p className="text-text-secondary text-lg max-w-xl mx-auto">Binary, numeric, target-based, or avoidance — Momentum supports how you actually live.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active</span>
            </div>
            <h3 className="text-lg font-bold tracking-tight mb-1">Study DSA</h3>
            <p className="text-xs text-text-secondary font-medium mb-3">Numeric · 2 hours · Daily</p>
            <p className="text-sm text-text-secondary leading-relaxed">Track study time with a numeric target. See weekly progress.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active</span>
            </div>
            <h3 className="text-lg font-bold tracking-tight mb-1">Workout</h3>
            <p className="text-xs text-text-secondary font-medium mb-3">Binary · Daily · Hard</p>
            <p className="text-sm text-text-secondary leading-relaxed">Simple done or not done. Build an unbreakable streak.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active</span>
            </div>
            <h3 className="text-lg font-bold tracking-tight mb-1">No Social Media Before 8 PM</h3>
            <p className="text-xs text-text-secondary font-medium mb-3">Avoidance · Daily</p>
            <p className="text-sm text-text-secondary leading-relaxed">Track avoidance habits with positive reinforcement.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">Active</span>
            </div>
            <h3 className="text-lg font-bold tracking-tight mb-1">Read</h3>
            <p className="text-xs text-text-secondary font-medium mb-3">Target · 20 pages · Daily</p>
            <p className="text-sm text-text-secondary leading-relaxed">Target-based tracking for measurable growth.</p>
          </div>
        </div>
      </section>

      {/* Streaks */}
      <section className="border-y border-subtle bg-gradient-to-b from-background to-amber-50/30 dark:to-amber-950/10">
        <div className="max-w-5xl mx-auto px-6 md:px-8 py-20 md:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div className="order-2 lg:order-1">
            <img src="https://images.unsplash.com/photo-1517649763962-0c623066013b?w=600&h=500&fit=crop&q=80" alt="Person running at sunrise" className="rounded-3xl shadow-xl w-full object-cover h-[320px] md:h-[400px]" />
          </div>
          <div className="order-1 lg:order-2">
            <Badge variant="warning" className="mb-4">Streak System</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Consistency That Encourages</h2>
            <p className="text-text-secondary text-lg mb-6 leading-relaxed">Streaks grow when you complete habits. Miss a scheduled day? Use a freeze. Break a streak? It happens. Momentum helps you recover — never shames you for missing a day.</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-surface border border-subtle rounded-xl p-4 shadow-sm">
                <p className="text-2xl font-extrabold text-text-primary tracking-tight">12 days</p>
                <p className="text-xs text-text-tertiary font-medium mt-0.5">Current Streak</p>
              </div>
              <div className="bg-surface border border-subtle rounded-xl p-4 shadow-sm">
                <p className="text-2xl font-extrabold text-text-primary tracking-tight">34 days</p>
                <p className="text-xs text-text-tertiary font-medium mt-0.5">Longest Streak</p>
              </div>
              <div className="bg-surface border border-subtle rounded-xl p-4 shadow-sm">
                <p className="text-2xl font-extrabold text-text-primary tracking-tight">3 remaining</p>
                <p className="text-xs text-text-tertiary font-medium mt-0.5">Freezes</p>
              </div>
              <div className="bg-surface border border-subtle rounded-xl p-4 shadow-sm">
                <p className="text-2xl font-extrabold text-text-primary tracking-tight">Sundays</p>
                <p className="text-xs text-text-tertiary font-medium mt-0.5">Rest Days</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Goals */}
      <section id="goals" className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Goals That Connect</h2>
          <p className="text-text-secondary text-lg max-w-xl mx-auto">Link habits to larger objectives. See how daily actions compound into real outcomes.</p>
        </div>
        <div className="bg-surface border border-subtle rounded-3xl p-6 md:p-10 shadow-sm max-w-3xl mx-auto">
          <div className="flex items-start gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0">
              <BarChart3 size={22} className="text-white" strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-xl font-extrabold tracking-tight">Become Interview-Ready in DSA</h3>
              <p className="text-sm text-text-secondary mt-1">Target: 60 days · 4 linked habits</p>
            </div>
          </div>
          <div className="space-y-2 mb-6">
            <div className="flex items-center gap-3">
              <span className="w-28 text-xs font-medium text-text-secondary shrink-0">Solve 3 Problems / Day</span>
              <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500" style={{ width: '78%' }} />
              </div>
              <span className="text-xs font-bold text-text-tertiary w-8 text-right">78%</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-28 text-xs font-medium text-text-secondary shrink-0">Study DSA Concepts</span>
              <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div className="h-full rounded-full bg-emerald-400" style={{ width: '65%' }} />
              </div>
              <span className="text-xs font-bold text-text-tertiary w-8 text-right">65%</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-28 text-xs font-medium text-text-secondary shrink-0">Review Notes</span>
              <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div className="h-full rounded-full bg-emerald-600" style={{ width: '92%' }} />
              </div>
              <span className="text-xs font-bold text-text-tertiary w-8 text-right">92%</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="w-28 text-xs font-medium text-text-secondary shrink-0">Weekly Contest</span>
              <div className="flex-1 h-2 rounded-full bg-surface-subtle overflow-hidden">
                <div className="h-full rounded-full bg-amber-400" style={{ width: '100%' }} />
              </div>
              <span className="text-xs font-bold text-text-tertiary w-8 text-right">100%</span>
            </div>
          </div>
          <div className="flex items-center gap-3 pt-4 border-t border-subtle">
            <span className="text-3xl font-extrabold text-text-primary">72%</span>
            <div className="flex-1">
              <p className="text-sm font-medium text-text-secondary">Overall progress · 43 of 60 days completed</p>
            </div>
          </div>
        </div>
      </section>

      {/* Analytics */}
      <section id="analytics" className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Analytics From Real Data</h2>
          <p className="text-text-secondary text-lg max-w-xl mx-auto">No fabricated statistics. Every number comes from your actual habit history.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm">
            <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">Completion Rate</p>
            <p className="text-3xl font-extrabold text-text-primary tracking-tight">84%</p>
            <p className="text-xs text-text-tertiary mt-1">Last 30 days</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm">
            <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">Total Completions</p>
            <p className="text-3xl font-extrabold text-text-primary tracking-tight">347</p>
            <p className="text-xs text-text-tertiary mt-1">Across 6 habits</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm">
            <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">Best Month</p>
            <p className="text-3xl font-extrabold text-text-primary tracking-tight">March</p>
            <p className="text-xs text-text-tertiary mt-1">92% consistency</p>
          </div>
          <div className="bg-surface border border-subtle rounded-2xl p-6 shadow-sm">
            <p className="text-xs font-semibold text-text-tertiary uppercase tracking-wider mb-2">Most Productive Day</p>
            <p className="text-3xl font-extrabold text-text-primary tracking-tight">Tuesday</p>
            <p className="text-xs text-text-tertiary mt-1">Average 3.4 habits</p>
          </div>
        </div>
      </section>

      {/* XP & Achievements */}
      <section id="achievements" className="bg-surface/50 border-y border-subtle">
        <div className="max-w-6xl mx-auto px-6 md:px-8 py-20 md:py-28 grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          <div>
            <Badge variant="warning" className="mb-4">Gamification</Badge>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">XP, Levels &amp; Achievements</h2>
            <p className="text-text-secondary text-lg mb-8 leading-relaxed">Complete habits to earn experience. Level up. Unlock achievements like First Step, 7-Day Warrior, Perfect Week, and Century. Every milestone is real — earned from your actual consistency.</p>
            <div className="flex flex-wrap gap-3">
              <Badge variant="success" className="text-sm py-1.5">First Step</Badge>
              <Badge variant="success" className="text-sm py-1.5">7-Day Warrior</Badge>
              <Badge variant="success" className="text-sm py-1.5">30-Day Warrior</Badge>
              <Badge variant="success" className="text-sm py-1.5">Perfect Week</Badge>
              <Badge variant="success" className="text-sm py-1.5">Comeback</Badge>
              <Badge variant="success" className="text-sm py-1.5">Century</Badge>
              <Badge variant="success" className="text-sm py-1.5">Iron Will</Badge>
            </div>
          </div>
          <div className="bg-surface border border-subtle rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-bold text-text-tertiary uppercase tracking-wider mb-5">Recent Unlocks</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 rounded-xl bg-background border border-subtle hover:border-emerald-200 transition-colors">
                <span className="text-2xl">🌱</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-text-primary truncate">First Step</p>
                  <p className="text-xs text-text-secondary truncate">Complete your first habit</p>
                </div>
                <span className="text-xs text-text-tertiary font-medium whitespace-nowrap">2 days ago</span>
              </div>
              <div className="flex items-center gap-4 p-3 rounded-xl bg-background border border-subtle hover:border-emerald-200 transition-colors">
                <span className="text-2xl">🔥</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-text-primary truncate">7-Day Warrior</p>
                  <p className="text-xs text-text-secondary truncate">Reach a 7-day streak</p>
                </div>
                <span className="text-xs text-text-tertiary font-medium whitespace-nowrap">5 days ago</span>
              </div>
              <div className="flex items-center gap-4 p-3 rounded-xl bg-background border border-subtle hover:border-emerald-200 transition-colors">
                <span className="text-2xl">⭐</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-text-primary truncate">Perfect Week</p>
                  <p className="text-xs text-text-secondary truncate">100% consistency for 7 days</p>
                </div>
                <span className="text-xs text-text-tertiary font-medium whitespace-nowrap">Yesterday</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Experience */}
      <section id="mobile" className="max-w-5xl mx-auto px-6 md:px-8 py-20 md:py-28 text-center">
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4">Built for Your Pocket</h2>
        <p className="text-text-secondary text-lg max-w-xl mx-auto mb-12">The heatmap stays readable. Navigation stays compact. Your progress stays with you — wherever you go.</p>
        <div className="flex justify-center gap-6 md:gap-8">
          <div className="bg-surface border border-subtle rounded-3xl shadow-xl p-5 w-48 md:w-56">
            <Smartphone size={32} className="mx-auto mb-4 text-emerald-600" strokeWidth={1.5} />
            <h3 className="font-bold text-sm mb-1">Bottom Navigation</h3>
            <p className="text-xs text-text-secondary leading-snug">Compact, thumb-friendly access to every feature.</p>
          </div>
          <div className="bg-surface border border-subtle rounded-3xl shadow-xl p-5 w-48 md:w-56">
            <ShieldCheck size={32} className="mx-auto mb-4 text-amber-500" strokeWidth={1.5} />
            <h3 className="font-bold text-sm mb-1">Always Readable</h3>
            <p className="text-xs text-text-secondary leading-snug">Heatmap uses scroll, not shrink — never loses detail.</p>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="max-w-4xl mx-auto px-6 md:px-8 pb-20 md:pb-28">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-800 text-white shadow-2xl shadow-emerald-900/20 px-8 md:px-16 py-14 md:py-20 text-center">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/3 translate-x-1/4" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full translate-y-1/3 -translate-x-1/4" />
          <h2 className="relative text-3xl md:text-5xl font-extrabold tracking-tight mb-5">Build Your Momentum Today</h2>
          <p className="relative text-lg md:text-xl text-emerald-50 mb-9 max-w-lg mx-auto">Consistency is a practice, not perfection. Start with one habit. See where it takes you.</p>
          <a href="/auth">
            <Button variant="primary" size="lg" className="bg-white text-emerald-700 hover:bg-emerald-50 shadow-xl shadow-black/10 gap-2">Start Building Momentum <ArrowRight size={18} /></Button>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-subtle bg-surface/30">
        <div className="max-w-6xl mx-auto px-6 md:px-8 py-12 md:py-16 grid md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <a href="/" className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm">
                <span className="text-white font-extrabold text-sm tracking-tighter leading-none">M</span>
              </div>
              <span className="text-xl font-extrabold tracking-tighter text-text-primary leading-none">Momentum</span>
            </a>
            <p className="text-sm text-text-secondary leading-relaxed max-w-sm">A modern habit and personal consistency platform. Make consistency visible, rewarding, and sustainable.</p>
          </div>
          <div>
            <h4 className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-4">Product</h4>
            <ul className="space-y-2.5 text-sm text-text-secondary">
              <li><a href="#how-it-works" className="hover:text-text-primary transition-colors">How It Works</a></li>
              <li><a href="#habits" className="hover:text-text-primary transition-colors">Habits</a></li>
              <li><a href="#analytics" className="hover:text-text-primary transition-colors">Analytics</a></li>
              <li><a href="#goals" className="hover:text-text-primary transition-colors">Goals</a></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-bold text-text-tertiary uppercase tracking-wider mb-4">Legal</h4>
            <ul className="space-y-2.5 text-sm text-text-secondary">
              <li><a href="#" className="hover:text-text-primary transition-colors">Privacy</a></li>
              <li><a href="#" className="hover:text-text-primary transition-colors">Terms</a></li>
              <li><a href="#" className="hover:text-text-primary transition-colors">Security</a></li>
            </ul>
          </div>
        </div>
        <div className="max-w-6xl mx-auto px-6 md:px-8 pb-8 text-xs text-text-tertiary">© 2026 Momentum. All rights reserved.</div>
      </footer>
    </div>
  );
}
