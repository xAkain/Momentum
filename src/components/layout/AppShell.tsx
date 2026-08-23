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
      <div className="flex min-h-screen">
        <Sidebar />
        <main className="flex-1 flex flex-col min-w-0">
          {showHeader && <Header />}
          <div className="flex-1 px-4 md:px-6 lg:px-8 py-6 md:py-8 pb-24 md:pb-8">{children}</div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
