// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import type { ReactNode } from 'react';

// The app must render without a live Supabase project. Mock the client so the
// providers can call `auth.getSession()` / `onAuthStateChange` offline.
const unsubscribe = vi.fn();

vi.mock('@supabase/supabase-js', () => {
  const query = {
    select: () => query,
    insert: () => query,
    update: () => query,
    upsert: () => query,
    delete: () => query,
    eq: () => query,
    neq: () => query,
    in: () => query,
    order: () => query,
    limit: () => query,
    maybeSingle: async () => ({ data: null, error: null }),
    single: async () => ({ data: null, error: null }),
    then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(resolve),
  };

  return {
    createClient: () => ({
      auth: {
        getSession: async () => ({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe } } }),
        signOut: async () => ({ error: null }),
        signInWithPassword: async () => ({ data: { session: null }, error: null }),
        signUp: async () => ({ data: { session: null, user: null }, error: null }),
        resetPasswordForEmail: async () => ({ data: null, error: null }),
        updateUser: async () => ({ data: { user: null }, error: null }),
      },
      from: () => query,
      rpc: async () => ({ data: null, error: null }),
    }),
  };
});

import App from '../App';
import { AuthProvider } from '../context/AuthContext';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthPage } from '../pages/AuthPage';
import { SetupNotice } from '../components/SetupNotice';
import { ProtectedRoute } from '../components/ProtectedRoute';

function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider>
      <AuthProvider>{children}</AuthProvider>
    </ThemeProvider>
  );
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('app smoke tests', () => {
  it('renders the setup screen when Supabase env vars are placeholders', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /supabase is not configured/i })).toBeTruthy();
  });

  it('renders the sign-in page with theme and auth providers', async () => {
    render(
      <Providers>
        <MemoryRouter initialEntries={['/auth']}>
          <AuthPage />
        </MemoryRouter>
      </Providers>,
    );

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeTruthy();
    expect(screen.getByLabelText(/email/i)).toBeTruthy();
    expect(screen.getByLabelText(/password/i)).toBeTruthy();
  });

  it('redirects unauthenticated visitors away from protected routes', async () => {
    render(
      <Providers>
        <MemoryRouter initialEntries={['/dashboard']}>
          <Routes>
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <p>private dashboard</p>
                </ProtectedRoute>
              }
            />
            <Route path="/auth" element={<p>auth screen</p>} />
          </Routes>
        </MemoryRouter>
      </Providers>,
    );

    await waitFor(() => expect(screen.getByText('auth screen')).toBeTruthy());
    expect(screen.queryByText('private dashboard')).toBeNull();
  });

  it('shows the configuration checklist on the setup notice', () => {
    render(<SetupNotice />);
    expect(screen.getByText(/VITE_SUPABASE_URL/)).toBeTruthy();
    expect(screen.getByText(/VITE_SUPABASE_ANON_KEY/)).toBeTruthy();
  });
});
