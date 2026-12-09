import { describe, expect, it } from 'vitest';
import {
  buildCompletionIndex,
  completedDaysFor,
  completionFor,
  nextCompletionValue,
} from '../completions';
import { completionsFor, makeCompletion, makeHabit } from './fixtures';

describe('nextCompletionValue', () => {
  it('completes binary habits once', () => {
    const habit = makeHabit({ habit_type: 'binary' });
    expect(nextCompletionValue(habit, undefined)).toEqual({ value: 1 });
    expect(nextCompletionValue(habit, makeCompletion(habit.id, '2024-01-01')).error).toBe(
      'Already completed today',
    );
  });

  it('treats avoidance habits like binary habits', () => {
    const habit = makeHabit({ habit_type: 'avoidance' });
    expect(nextCompletionValue(habit, undefined).value).toBe(1);
    expect(nextCompletionValue(habit, makeCompletion(habit.id, '2024-01-01')).error).toBeDefined();
  });

  it('defaults numeric habits to their target and keeps an existing value', () => {
    const habit = makeHabit({ habit_type: 'numeric', target_value: 8 });
    expect(nextCompletionValue(habit, undefined).value).toBe(8);
    expect(nextCompletionValue(habit, undefined, 3).value).toBe(3);
    const existing = makeCompletion(habit.id, '2024-01-01', { value: 4 });
    expect(nextCompletionValue(habit, existing).value).toBe(4);
    expect(nextCompletionValue(habit, existing, 6).value).toBe(6);
  });

  it('rejects non-positive numeric values', () => {
    const habit = makeHabit({ habit_type: 'numeric' });
    expect(nextCompletionValue(habit, undefined, 0).error).toBeDefined();
    expect(nextCompletionValue(habit, undefined, -2).error).toBeDefined();
  });

  it('increments target habits one step at a time and caps at the target', () => {
    const habit = makeHabit({ habit_type: 'target', target_value: 3 });
    expect(nextCompletionValue(habit, undefined).value).toBe(1);
    const one = makeCompletion(habit.id, '2024-01-01', { value: 1 });
    expect(nextCompletionValue(habit, one).value).toBe(2);
    const two = makeCompletion(habit.id, '2024-01-01', { value: 2 });
    expect(nextCompletionValue(habit, two).value).toBe(3);
    // Requesting a jump is clamped to the target.
    expect(nextCompletionValue(habit, one, 99).value).toBe(3);
    // Going backwards is not allowed.
    expect(nextCompletionValue(habit, two, 1).value).toBe(3);
  });

  it('refuses to exceed a completed target', () => {
    const habit = makeHabit({ habit_type: 'target', target_value: 3 });
    const done = makeCompletion(habit.id, '2024-01-01', { value: 3 });
    const result = nextCompletionValue(habit, done);
    expect(result.error).toContain('Target already reached');
    expect(result.value).toBe(3);
  });
});

describe('completion index', () => {
  const completions = [
    ...completionsFor('a', ['2024-01-01', '2024-01-02']),
    ...completionsFor('b', ['2024-01-02']),
  ];
  const index = buildCompletionIndex(completions);

  it('groups by day and habit', () => {
    expect(index.get('2024-01-02')?.size).toBe(2);
    expect(index.get('2024-01-01')?.size).toBe(1);
    expect(completionFor(index, '2024-01-02', 'b')?.habit_id).toBe('b');
    expect(completionFor(index, '2024-01-03', 'a')).toBeUndefined();
  });

  it('lists completed days per habit', () => {
    expect([...completedDaysFor('a', index)].sort()).toEqual(['2024-01-01', '2024-01-02']);
    expect([...completedDaysFor('zzz', index)]).toEqual([]);
  });
});
