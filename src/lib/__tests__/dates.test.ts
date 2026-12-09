import { describe, expect, it } from 'vitest';
import {
  addDays,
  diffInDays,
  enumerateDays,
  formatDateKey,
  formatLongDate,
  isValidDateKey,
  isValidTimeZone,
  lastNDays,
  relativeDayLabel,
  startOfWeek,
  toDateKey,
  todayKey,
  weekdayOf,
} from '../dates';

describe('toDateKey (timezone bucketing)', () => {
  it('uses the calendar day in the requested timezone, not UTC', () => {
    const instant = new Date('2026-12-09T20:30:00.000Z');
    // 20:30 UTC is already the next calendar day in Singapore (+8).
    expect(toDateKey(instant, 'Asia/Singapore')).toBe('2026-12-10');
    expect(toDateKey(instant, 'UTC')).toBe('2026-12-09');
    expect(toDateKey(instant, 'America/Los_Angeles')).toBe('2026-12-09');
    expect(toDateKey(instant, 'Pacific/Kiritimati')).toBe('2026-12-10');
  });

  it('handles the previous-day direction for negative offsets', () => {
    const instant = new Date('2026-12-09T02:00:00.000Z');
    expect(toDateKey(instant, 'America/New_York')).toBe('2026-12-08');
    expect(toDateKey(instant, 'Europe/London')).toBe('2026-12-09');
  });

  it('todayKey works with an explicit instant', () => {
    expect(todayKey('Asia/Tokyo', new Date('2026-01-01T15:30:00Z'))).toBe('2026-01-02');
  });
});

describe('date arithmetic', () => {
  it('adds and subtracts days without DST drift', () => {
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    // US DST transition day: still exactly one calendar day.
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09');
    expect(addDays('2026-03-08', -1)).toBe('2026-03-07');
  });

  it('diffs days', () => {
    expect(diffInDays('2026-01-10', '2026-01-03')).toBe(7);
    expect(diffInDays('2026-01-03', '2026-01-10')).toBe(-7);
    expect(diffInDays('2024-03-01', '2024-02-28')).toBe(2);
  });

  it('reports weekdays', () => {
    expect(weekdayOf('2024-01-01')).toBe(1); // Monday
    expect(weekdayOf('2024-01-07')).toBe(0); // Sunday
    expect(weekdayOf('2024-02-29')).toBe(4); // Thursday
  });

  it('finds week starts (Sunday default and Monday opt-in)', () => {
    expect(startOfWeek('2024-01-03')).toBe('2023-12-31');
    expect(startOfWeek('2024-01-03', 1)).toBe('2024-01-01');
    expect(startOfWeek('2024-01-07')).toBe('2024-01-07');
  });

  it('enumerates inclusive ranges', () => {
    expect(enumerateDays('2024-01-01', '2024-01-03')).toEqual(['2024-01-01', '2024-01-02', '2024-01-03']);
    expect(enumerateDays('2024-01-03', '2024-01-01')).toEqual([]);
    expect(enumerateDays('nope', '2024-01-01')).toEqual([]);
    expect(lastNDays(3, '2024-01-03')).toEqual(['2024-01-01', '2024-01-02', '2024-01-03']);
  });

  it('validates date keys', () => {
    expect(isValidDateKey('2024-02-29')).toBe(true);
    expect(isValidDateKey('2023-02-29')).toBe(false);
    expect(isValidDateKey('2024-13-01')).toBe(false);
    expect(isValidDateKey('01-01-2024')).toBe(false);
    expect(isValidDateKey(20240101)).toBe(false);
  });
});

describe('labels', () => {
  it('formats without re-interpreting the key in local time', () => {
    expect(formatDateKey('2024-01-01', { month: 'short', day: 'numeric' })).toBe('Jan 1');
    expect(formatLongDate('2024-01-01')).toBe('Monday, January 1, 2024');
  });

  it('uses relative labels', () => {
    expect(relativeDayLabel('2024-01-07', '2024-01-07')).toBe('Today');
    expect(relativeDayLabel('2024-01-06', '2024-01-07')).toBe('Yesterday');
    expect(relativeDayLabel('2024-01-05', '2024-01-07')).toBe('Jan 5');
  });

  it('validates timezones', () => {
    expect(isValidTimeZone('Asia/Singapore')).toBe(true);
    expect(isValidTimeZone('Mars/OlympusMons')).toBe(false);
  });
});
