/**
 * Date utilities built around `DateKey` (`YYYY-MM-DD`) strings.
 *
 * Every habit day in Momentum is a *calendar day in the user's timezone*, never
 * a UTC instant. Storing/searching by `DateKey` keeps streaks, heatmaps and
 * analytics stable when the user travels or opens the app on another device.
 *
 * All arithmetic is done on UTC midnights so DST transitions can never shift a
 * day. Formatting also uses UTC, so the key is never re-interpreted.
 */

export type DateKey = string; // 'YYYY-MM-DD'

const MS_PER_DAY = 86_400_000;
const KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== 'string' || !KEY_PATTERN.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/** Format an instant as a calendar day in `timeZone` (default: the browser zone). */
export function toDateKey(date: Date, timeZone?: string): DateKey {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const part = (type: 'year' | 'month' | 'day') => parts.find((p) => p.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

/** Today's calendar day in `timeZone` (default: the browser zone). */
export function todayKey(timeZone?: string, now: Date = new Date()): DateKey {
  return toDateKey(now, timeZone);
}

/** UTC midnight for a key. Only ever used for arithmetic/formatting. */
export function keyToUTCDate(key: DateKey): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

export function addDays(key: DateKey, days: number): DateKey {
  return new Date(keyToUTCDate(key).getTime() + days * MS_PER_DAY).toISOString().slice(0, 10);
}

/** `a - b` in whole days (positive when `a` is later). */
export function diffInDays(a: DateKey, b: DateKey): number {
  return Math.round((keyToUTCDate(a).getTime() - keyToUTCDate(b).getTime()) / MS_PER_DAY);
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(key: DateKey): number {
  return keyToUTCDate(key).getUTCDay();
}

export function startOfWeek(key: DateKey, weekStartsOn: number = 0): DateKey {
  const offset = (weekdayOf(key) - weekStartsOn + 7) % 7;
  return addDays(key, -offset);
}

/** Inclusive list of keys from `from` to `to`; empty when the range is invalid. */
export function enumerateDays(from: DateKey, to: DateKey): DateKey[] {
  if (!isValidDateKey(from) || !isValidDateKey(to) || from > to) return [];
  const days: DateKey[] = [];
  for (let cursor = from; cursor <= to; cursor = addDays(cursor, 1)) days.push(cursor);
  return days;
}

/** The last `count` days ending at `end` (inclusive). */
export function lastNDays(count: number, end: DateKey): DateKey[] {
  const safeCount = Math.max(1, Math.floor(count));
  return enumerateDays(addDays(end, -(safeCount - 1)), end);
}

export function formatDateKey(
  key: DateKey,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' },
  locale: string = 'en-US',
): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(keyToUTCDate(key));
}

export function formatLongDate(key: DateKey, locale: string = 'en-US'): string {
  return formatDateKey(key, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }, locale);
}

export function formatMonthLabel(key: DateKey, locale: string = 'en-US'): string {
  return formatDateKey(key, { month: 'long', year: 'numeric' }, locale);
}

/** `Today`, `Yesterday`, otherwise a short date. */
export function relativeDayLabel(key: DateKey, today: DateKey): string {
  const delta = diffInDays(today, key);
  if (delta === 0) return 'Today';
  if (delta === 1) return 'Yesterday';
  if (delta === -1) return 'Tomorrow';
  return formatDateKey(key);
}

/** Best-effort IANA zone for a new account. */
export function detectTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/** A short, human list of common zones for the settings picker. */
export function commonTimeZones(): string[] {
  return [
    'UTC',
    'Asia/Singapore',
    'Asia/Kolkata',
    'Asia/Tokyo',
    'Asia/Shanghai',
    'Australia/Sydney',
    'Europe/London',
    'Europe/Berlin',
    'Europe/Paris',
    'America/New_York',
    'America/Chicago',
    'America/Denver',
    'America/Los_Angeles',
    'America/Sao_Paulo',
    'Africa/Johannesburg',
  ];
}
