import { type ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { MobileNav } from './MobileNav';
import { Header } from './Header';

export interface AppShellProps {
  children: ReactNode;
  showHeader?: boolean;
}

export function AppShell({ children, showHeader = true }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background text-text-primary antialiased">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-emerald-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className="flex min-h-screen">
        <Sidebar />
        <main id="main-content" className="flex min-w-0 flex-1 flex-col">
          {showHeader && <Header />}
          <div className="flex-1 px-4 py-6 pb-28 md:px-6 md:py-8 md:pb-8 lg:px-8">{children}</div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
