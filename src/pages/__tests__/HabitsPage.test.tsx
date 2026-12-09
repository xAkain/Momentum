// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import { HabitsPage } from '../HabitsPage';
import { makeCompletion, makeHabit } from '../../lib/__tests__/fixtures';

const { reload, completeHabit, mockData } = vi.hoisted(() => ({
  reload: vi.fn().mockResolvedValue(undefined),
  completeHabit: vi.fn(),
  mockData: {
    habits: [] as unknown[],
    index: new Map() as Map<string, Map<string, unknown>>,
    loading: false,
    error: null as string | null,
  },
}));

vi.mock('../../hooks/useHabitData', () => ({
  useHabitData: () => ({ ...mockData, completions: [], reload }),
}));

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, today: '2024-01-01' }),
}));

vi.mock('../../components/layout/AppShell', () => ({
  AppShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../components/HabitForm', () => ({
  HabitForm: () => null,
}));

vi.mock('../../lib/supabase', () => {
  const query = {
    select: () => query,
    eq: () => query,
    // Never resolves: the category list is irrelevant to these tests and we do
    // not want a late setState after jsdom has been torn down.
    order: () => new Promise(() => {}),
  };
  return { supabase: { from: () => query } };
});

vi.mock('../../lib/completions', async () => {
  const actual = await vi.importActual<typeof import('../../lib/completions')>('../../lib/completions');
  return {
    ...actual,
    completeHabit: (...args: unknown[]) => completeHabit(...args),
  };
});

const habit = makeHabit({ id: 'habit-1', name: 'Study', habit_type: 'binary' });

afterEach(() => cleanup());

describe('HabitsPage completion controls', () => {
  beforeEach(() => {
    completeHabit.mockReset();
    reload.mockClear();
    mockData.habits = [habit];
    mockData.index = new Map();
    mockData.loading = false;
    mockData.error = null;
  });

  it('lets an active habit be marked complete from the management card', async () => {
    completeHabit.mockResolvedValue({
      ok: true,
      completion: makeCompletion(habit.id, '2024-01-01'),
    });

    render(
      <MemoryRouter>
        <HabitsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Today')).toBeTruthy();
    await screen.getByRole('button', { name: 'Complete' }).click();

    await waitFor(() => {
      expect(completeHabit).toHaveBeenCalledWith({
        habit,
        userId: 'user-1',
        date: '2024-01-01',
      });
    });
    expect(await screen.findByText(/Completed · \+10 XP/)).toBeTruthy();
    expect(reload).toHaveBeenCalled();
  });

  it('does not offer completion for a paused habit', () => {
    mockData.habits = [makeHabit({ id: 'habit-2', name: 'Paused habit', is_paused: true })];

    render(
      <MemoryRouter>
        <HabitsPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Paused').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /complete/i })).toBeNull();
  });

  it('does not offer completion for an archived habit', () => {
    mockData.habits = [makeHabit({ id: 'habit-3', name: 'Archived habit', is_active: false })];

    render(
      <MemoryRouter>
        <HabitsPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Archived').length).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /complete/i })).toBeNull();
  });
});
