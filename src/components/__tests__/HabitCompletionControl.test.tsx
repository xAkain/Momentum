// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { HabitCompletionControl } from '../HabitCompletionControl';
import { makeCompletion, makeHabit } from '../../lib/__tests__/fixtures';

const { completeHabit, uncompleteHabit } = vi.hoisted(() => ({
  completeHabit: vi.fn(),
  uncompleteHabit: vi.fn(),
}));

vi.mock('../../lib/completions', async () => {
  const actual = await vi.importActual<typeof import('../../lib/completions')>('../../lib/completions');
  return {
    ...actual,
    completeHabit: (...args: unknown[]) => completeHabit(...args),
    uncompleteHabit: (...args: unknown[]) => uncompleteHabit(...args),
  };
});

vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 'user-1' }, today: '2024-01-01' }),
}));

afterEach(() => cleanup());

describe('HabitCompletionControl', () => {
  beforeEach(() => {
    completeHabit.mockReset();
    uncompleteHabit.mockReset();
  });

  it('marks a binary habit complete for today', async () => {
    const habit = makeHabit({ habit_type: 'binary', base_xp: 10 });
    const onChanged = vi.fn();
    const onUnlocked = vi.fn();
    completeHabit.mockResolvedValue({
      ok: true,
      completion: makeCompletion(habit.id, '2024-01-01', { value: 1 }),
      unlocked: ['first_completion'],
    });

    render(
      <HabitCompletionControl
        habit={habit}
        onChanged={onChanged}
        onUnlocked={onUnlocked}
      />,
    );

    await screen.getByRole('button', { name: /complete/i }).click();

    await waitFor(() => {
      expect(completeHabit).toHaveBeenCalledWith({
        habit,
        userId: 'user-1',
        date: '2024-01-01',
      });
    });
    expect(onChanged).toHaveBeenCalled();
    expect(onUnlocked).toHaveBeenCalledWith(['first_completion']);
    expect(await screen.findByText(/Completed · \+10 XP/)).toBeTruthy();
  });

  it('shows Undo once today is complete and removes the completion', async () => {
    const habit = makeHabit({ habit_type: 'binary' });
    const completion = makeCompletion(habit.id, '2024-01-01', { value: 1 });
    const onChanged = vi.fn();
    uncompleteHabit.mockResolvedValue({ ok: true });

    render(
      <HabitCompletionControl
        habit={habit}
        completion={completion}
        onChanged={onChanged}
      />,
    );

    expect(screen.getByText(/Done/)).toBeTruthy();
    await screen.getByRole('button', { name: /undo/i }).click();

    await waitFor(() => {
      expect(uncompleteHabit).toHaveBeenCalledWith(habit.id, '2024-01-01');
    });
    expect(onChanged).toHaveBeenCalled();
  });

  it('logs one step of a target habit', async () => {
    const habit = makeHabit({ habit_type: 'target', target_value: 3, target_unit: 'pages' });
    const completion = makeCompletion(habit.id, '2024-01-01', { value: 1 });
    const onChanged = vi.fn();
    completeHabit.mockResolvedValue({ ok: true, completion });

    render(
      <HabitCompletionControl
        habit={habit}
        completion={completion}
        onChanged={onChanged}
      />,
    );

    expect(screen.getByRole('button', { name: /Log \+1 \(1\/3\)/ })).toBeTruthy();
    await screen.getByRole('button', { name: /Log \+1 \(1\/3\)/ }).click();

    await waitFor(() => {
      expect(completeHabit).toHaveBeenCalledWith({
        habit,
        userId: 'user-1',
        date: '2024-01-01',
      });
    });
  });

  it('rejects a non-positive numeric value without calling the API', async () => {
    const habit = makeHabit({ habit_type: 'numeric', target_value: 8, target_unit: 'units' });
    const onChanged = vi.fn();

    render(<HabitCompletionControl habit={habit} onChanged={onChanged} />);

    const input = screen.getByLabelText(/value \(units\)/i);
    fireEvent.change(input, { target: { value: '0' } });

    expect(screen.getByRole('button', { name: /^Log$/i })).toHaveProperty('disabled', true);
    expect(completeHabit).not.toHaveBeenCalled();
  });
});
