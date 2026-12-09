import { supabase } from './supabase';
import type { DateKey } from './dates';

/**
 * XP math and read access.
 *
 * XP is *written* exclusively by Postgres triggers/functions (see
 * supabase/migrations/0001_init.sql) so a browser cannot mint it. This module
 * only derives level progress and reads totals.
 */

export const XP_CONFIG = {
  EASY: 5,
  MEDIUM: 10,
  HARD: 15,
  PERFECT_DAY: 50,
  MILESTONE_7_DAYS: 100,
  MILESTONE_30_DAYS: 500,
  MILESTONE_100_DAYS: 1000,
  MILESTONE_365_DAYS: 2000,
  MAX_LEVEL: 100,
} as const;

/**
 * Cumulative XP required to *be* at `level`. Level 1 starts at 0 XP.
 * Monotonic, so `levelFromXP` is a simple forward walk.
 */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.round(100 * Math.pow(level - 1, 1.4));
}

export function levelFromXP(totalXP: number): number {
  if (!Number.isFinite(totalXP) || totalXP <= 0) return 1;
  let level = 1;
  while (level < XP_CONFIG.MAX_LEVEL && totalXP >= xpForLevel(level + 1)) level += 1;
  return level;
}

export interface LevelProgress {
  level: number;
  totalXP: number;
  /** XP accumulated inside the current level. */
  xpIntoLevel: number;
  /** XP needed to finish the current level. */
  xpForNextLevel: number;
  xpToNextLevel: number;
  /** 0..100, safe when a level needs no XP. */
  percent: number;
}

export function levelProgress(totalXP: number): LevelProgress {
  const safeXP = Math.max(0, Math.floor(totalXP || 0));
  const level = levelFromXP(safeXP);
  const levelStart = xpForLevel(level);
  const nextStart = level >= XP_CONFIG.MAX_LEVEL ? levelStart : xpForLevel(level + 1);
  const span = Math.max(0, nextStart - levelStart);
  const into = Math.max(0, safeXP - levelStart);

  return {
    level,
    totalXP: safeXP,
    xpIntoLevel: into,
    xpForNextLevel: span,
    xpToNextLevel: Math.max(0, span - into),
    percent: span > 0 ? Math.min(100, Math.round((into / span) * 100)) : 100,
  };
}

export function xpToNextLevel(totalXP: number): number {
  return levelProgress(totalXP).xpToNextLevel;
}

interface XPSummaryRow {
  user_id: string;
  total_xp: number | null;
  last_earned_at: string | null;
}

export async function getUserTotalXP(userId: string): Promise<number> {
  const { data, error } = await supabase
    .from('user_xp_totals')
    .select('total_xp')
    .eq('user_id', userId)
    .maybeSingle<XPSummaryRow>();

  if (!error && data) return data.total_xp ?? 0;

  // Fallback for databases created before the view existed.
  const { data: rows, error: fallbackError } = await supabase
    .from('xp_transactions')
    .select('amount')
    .eq('user_id', userId);
  if (fallbackError) return 0;
  return (rows ?? []).reduce((sum, row) => sum + (row.amount ?? 0), 0);
}

export async function getXPForDay(userId: string, date: DateKey): Promise<number> {
  return getXPForRange(userId, date, date);
}

export async function getXPForRange(userId: string, from: DateKey, to: DateKey): Promise<number> {
  const { data, error } = await supabase
    .from('xp_transactions')
    .select('amount')
    .eq('user_id', userId)
    .gte('earned_on', from)
    .lte('earned_on', to);
  if (error) return 0;
  return (data ?? []).reduce((sum, row) => sum + (row.amount ?? 0), 0);
}
