import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  ListTodo,
  LogOut,
  MoreHorizontal,
  Settings,
  Target,
  Trophy,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';

const primaryItems = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Habits', href: '/habits', icon: ListTodo },
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
];

const moreItems = [
  { label: 'Heatmap', href: '/heatmap', icon: CalendarDays },
  { label: 'Weekly review', href: '/weekly-review', icon: Trophy },
  { label: 'Goals', href: '/goals', icon: Target },
  { label: 'Achievements', href: '/achievements', icon: Trophy },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function MobileNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);

  const isActive = (href: string) => pathname === href || (href !== '/dashboard' && pathname.startsWith(href));

  const handleSignOut = async () => {
    setMoreOpen(false);
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-subtle bg-background/95 backdrop-blur-xl md:hidden" aria-label="Main">
      {moreOpen && (
        <div className="border-b border-subtle px-3 py-2">
          {moreItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                to={item.href}
                onClick={() => setMoreOpen(false)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium',
                  isActive(item.href) ? 'text-emerald-700 dark:text-emerald-300' : 'text-text-secondary',
                )}
              >
                <Icon size={18} aria-hidden /> {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary"
          >
            <LogOut size={18} aria-hidden /> Sign out
          </button>
        </div>
      )}

      <div className="flex items-center justify-around px-1 py-1">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 transition-colors',
                active ? 'text-emerald-600' : 'text-text-tertiary hover:text-text-secondary',
              )}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} aria-hidden />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          className={cn(
            'flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 transition-colors',
            moreOpen ? 'text-emerald-600' : 'text-text-tertiary hover:text-text-secondary',
          )}
        >
          <MoreHorizontal size={20} aria-hidden />
          <span className="text-[10px] font-medium leading-none">More</span>
        </button>
      </div>
    </nav>
  );
}
