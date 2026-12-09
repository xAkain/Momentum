import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BarChart3, CalendarDays, LayoutDashboard, ListTodo, LogOut, Plus, Settings, Target, Trophy } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Button } from '../ui/Button';
import { useAuth } from '../../context/AuthContext';

const navItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Habits', href: '/habits', icon: ListTodo },
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Heatmap', href: '/heatmap', icon: CalendarDays },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Weekly Review', href: '/weekly-review', icon: Trophy },
  { label: 'Goals', href: '/goals', icon: Target },
  { label: 'Achievements', href: '/achievements', icon: Trophy },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <aside className="sticky top-0 hidden h-screen w-64 flex-col border-r border-subtle bg-surface/50 backdrop-blur-sm md:flex">
      <div className="flex items-center gap-2.5 px-6 py-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-sm">
          <span className="text-sm font-extrabold leading-none tracking-tighter text-white">M</span>
        </div>
        <span className="text-xl font-extrabold leading-none tracking-tighter text-text-primary">Momentum</span>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main">
        <Link to="/habits?new=1" className="mb-3 block">
          <Button variant="primary" className="w-full gap-2">
            <Plus size={16} strokeWidth={2.5} aria-hidden /> Add habit
          </Button>
        </Link>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              to={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300'
                  : 'text-text-secondary hover:bg-surface-hover hover:text-text-primary',
              )}
            >
              <Icon size={18} strokeWidth={2} aria-hidden />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-subtle p-4">
        {profile?.display_name && (
          <p className="mb-2 truncate px-1 text-xs text-text-tertiary" title={profile.display_name}>
            Signed in as <span className="font-semibold text-text-secondary">{profile.display_name}</span>
          </p>
        )}
        <Button variant="outline" className="w-full gap-2" onClick={handleSignOut}>
          <LogOut size={14} aria-hidden /> Sign out
        </Button>
      </div>
    </aside>
  );
}
