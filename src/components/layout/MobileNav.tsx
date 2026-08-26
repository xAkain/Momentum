import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, ListTodo, CalendarDays, BarChart3, Target, Trophy, Settings } from 'lucide-react';
import { cn } from '../../lib/utils';

const items = [
  { label: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Habits', href: '/habits', icon: ListTodo },
  { label: 'Calendar', href: '/calendar', icon: CalendarDays },
  { label: 'Analytics', href: '/analytics', icon: BarChart3 },
  { label: 'Goals', href: '/goals', icon: Target },
  { label: 'Achievements', href: '/achievements', icon: Trophy },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export function MobileNav() {
  const { pathname } = useLocation();

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-xl border-t border-subtle">
      <div className="flex items-center justify-around px-1 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              to={item.href}
              className={cn(
                'flex flex-col items-center gap-0.5 px-2.5 py-1.5 rounded-xl transition-colors min-w-[56px]',
                isActive ? 'text-emerald-600' : 'text-text-tertiary hover:text-text-secondary'
              )}
              aria-label={item.label}
            >
              <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
