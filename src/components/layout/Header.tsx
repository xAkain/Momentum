import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Moon, Sun } from 'lucide-react';
import { Button } from '../ui/Button';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

/**
 * Top bar. The old mobile menu was a second copy of the nav with `href="#"`
 * links; navigation now lives in the sidebar (desktop) and bottom bar (mobile),
 * so this bar only carries identity, theme and account actions.
 */
export function Header() {
  const { theme, resolvedTheme, toggleTheme } = useTheme();
  const { session, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-subtle bg-background/80 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between px-4 md:px-6 lg:px-8">
        <Link to={session ? '/dashboard' : '/'} className="group flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700 shadow-sm transition-shadow group-hover:shadow-md">
            <span className="text-sm font-extrabold leading-none tracking-tighter text-white">M</span>
          </div>
          <span className="text-xl font-extrabold leading-none tracking-tighter text-text-primary">Momentum</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl p-2.5 text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary"
            aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Theme: ${theme}`}
          >
            {resolvedTheme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </button>

          {session ? (
            <div className="flex items-center gap-2">
              <span className="hidden max-w-[10rem] truncate text-sm text-text-secondary sm:inline">
                {profile?.display_name ?? 'Account'}
              </span>
              <Button variant="outline" size="sm" onClick={handleSignOut} className="gap-1.5">
                <LogOut size={14} aria-hidden /> Sign out
              </Button>
            </div>
          ) : (
            <Link to="/auth">
              <Button variant="primary" size="sm">
                Get started
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
