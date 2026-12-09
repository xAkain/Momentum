import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = join(process.cwd(), 'supabase', 'migrations');
const migrationFiles = readdirSync(migrationsDir).filter((name) => name.endsWith('.sql')).sort();
const sql = migrationFiles
  .map((name) => readFileSync(join(migrationsDir, name), 'utf8'))
  .join('\n')
  .replace(/--.*$/gm, '')
  .replace(/\s+/g, ' ');

const userTables = [
  'profiles',
  'categories',
  'habits',
  'habit_completions',
  'goals',
  'goal_habits',
  'notifications',
  'settings',
] as const;

const readOnlyTables = ['achievements', 'user_achievements', 'xp_transactions'] as const;

describe('database migrations', () => {
  it('grants authenticated users the DML privileges the client needs', () => {
    for (const table of userTables) {
      expect(sql).toMatch(
        new RegExp(`grant select, insert, update, delete on[^;]*public\\.${table}\\b`, 'i'),
      );
    }
  });

  it('grants read access while keeping achievements and XP write-protected', () => {
    for (const table of [...readOnlyTables, 'user_xp_totals']) {
      expect(sql).toMatch(new RegExp(`grant select on[^;]*public\\.${table}\\b`, 'i'));
    }
    for (const table of readOnlyTables) {
      expect(sql).toMatch(
        new RegExp(`revoke insert, update, delete(?:, truncate)? on[^;]*public\\.${table}\\b`, 'i'),
      );
    }
    expect(sql).toMatch(/grant execute on function public\.evaluate_achievements\(date\) to authenticated/i);
  });

  it('includes a standalone repair migration for existing databases', () => {
    expect(migrationFiles).toContain('20261209000001_fix_table_grants.sql');
  });
});
