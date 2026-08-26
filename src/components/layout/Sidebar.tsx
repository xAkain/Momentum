import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, ListTodo, CalendarDays, BarChart3, Target, Trophy, Settings, Plus } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Habits', href: '/habits', icon: ListTodo },
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Goals', href: '/goals', icon: Target },
  { label: 'Achievements', href: '/achievements', icon: Trophy },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { pathname } = useLocation();

  return (
    <aside className="hidden md:flex w-64 flex-col h-screen sticky top-0 border-r border-subtle bg-surface/50 backdrop-blur-sm">
      <div className="flex items-center gap-2.5 px-6 py-5">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm">
          <span className="text-white font-extrabold text-sm tracking-tighter leading-none">M</span>
        </div>
        <span className="text-xl font-extrabold tracking-tighter text-text-primary leading-none">Momentum</span>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        <a href="/habits/new" className="block mb-3">
          <Button variant="primary" className="w-full gap-2">
            <Plus size={16} strokeWidth={2.5} /> Add Habit
          </Button>
        </a>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                isActive ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : 'text-text-secondary hover:text-text-primary hover:bg-surface-hover'
              )}
            >
              <Icon size={18} strokeWidth={2} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-subtle">
        <a href="/auth" className="block">
          <Button variant="outline" className="w-full">Sign Out</Button>
        </a>
      </div>
    </aside>
  );
}
