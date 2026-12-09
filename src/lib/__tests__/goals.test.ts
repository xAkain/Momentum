import { describe, expect, it } from 'vitest';
import { computeGoalProgress } from '../goals';
import { buildCompletionIndex } from '../completions';
import { completionsFor, makeHabit } from './fixtures';

const today = '2024-01-30';

describe('computeGoalProgress', () => {
  it('averages the consistency of linked habits', () => {
    const a = makeHabit({ id: 'a', name: 'Read' });
    const b = makeHabit({ id: 'b', name: 'Run' });
    const completions = [
      ...completionsFor('a', ['2024-01-01', '2024-01-02', '2024-01-03']), // 3 of 30
      ...completionsFor('b', ['2024-01-01']), // 1 of 30
    ];
    const index = buildCompletionIndex(completions);
    const progress = computeGoalProgress([a, b], ['a', 'b'], index, '2024-01-01', today);

    expect(progress.habits).toHaveLength(2);
    expect(progress.habits[0].rate).toBe(10);
    expect(progress.habits[1].rate).toBe(3);
    expect(progress.progress).toBe(7); // average of 10 and 3, rounded
  });

  it('ignores ids that no longer exist', () => {
    const a = makeHabit({ id: 'a' });
    const index = buildCompletionIndex(completionsFor('a', ['2024-01-01']));
    const progress = computeGoalProgress([a], ['a', 'deleted'], index, '2024-01-01', today);
    expect(progress.habits).toHaveLength(1);
  });

  it('returns zero when nothing is linked', () => {
    const index = buildCompletionIndex([]);
    const progress = computeGoalProgress([], [], index, '2024-01-01', today);
    expect(progress.progress).toBe(0);
    expect(progress.habits).toEqual([]);
  });
});
