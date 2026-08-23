import { useState } from 'react';
import { Menu, X, Sun, Moon, Bell } from 'lucide-react';
import { Button } from '../ui/Button';
import { useTheme } from '../../hooks/useTheme';

export function Header() {
  const { theme, setTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full bg-background/80 backdrop-blur-md border-b border-subtle">
      <div className="flex items-center justify-between h-14 px-4 md:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2 -ml-2 rounded-lg hover:bg-surface-subtle text-text-secondary" aria-label="Toggle menu">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <a href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
              <span className="text-white font-extrabold text-sm tracking-tighter leading-none">M</span>
            </div>
            <span className="text-xl font-extrabold tracking-tighter text-text-primary leading-none">Momentum</span>
          </a>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="p-2.5 rounded-xl hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button className="relative p-2.5 rounded-xl hover:bg-surface-subtle text-text-secondary hover:text-text-primary transition-colors" aria-label="Notifications">
            <Bell size={18} />
            <span className="absolute top-2 right-2.5 w-2 h-2 bg-amber-500 rounded-full ring-2 ring-background" />
          </button>
          <a href="/auth" className="hidden sm:inline-flex">
            <Button variant="primary" size="sm">Get Started</Button>
          </a>
        </div>
      </div>
      {mobileOpen && (
        <nav className="md:hidden border-t border-subtle px-4 py-3 bg-background/95 backdrop-blur-md space-y-1">
          {['Dashboard', 'Habits', 'Calendar', 'Analytics', 'Goals', 'Achievements', 'Settings'].map((item) => (
            <a key={item} href="#" className="block px-3 py-2.5 rounded-lg text-sm font-medium text-text-secondary hover:text-text-primary hover:bg-surface-subtle transition-colors">{item}</a>
          ))}
        </nav>
      )}
    </header>
  );
}
