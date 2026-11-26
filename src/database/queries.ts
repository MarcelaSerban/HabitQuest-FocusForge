import type { SQLiteDatabase } from 'expo-sqlite';

import type { Hero } from '@/src/lib/game';

export async function getHero(db: SQLiteDatabase): Promise<Hero> {
  const row = await db.getFirstAsync<Hero>(
    'SELECT level, xp, hp, str, int, vit, spi FROM "character" WHERE id = 1',
  );
  return row ?? { level: 1, xp: 0, hp: 100, str: 0, int: 0, vit: 0, spi: 0 };
}

/** ID-urile obiceiurilor bifate în ziua `dateKey`. */
export async function getCompletedIds(db: SQLiteDatabase, dateKey: string): Promise<number[]> {
  const rows = await db.getAllAsync<{ habit_id: number }>(
    'SELECT habit_id FROM completions WHERE completion_date = ?',
    dateKey,
  );
  return rows.map((r) => r.habit_id);
}

/** Toate datele în care a fost bifat un obicei, cele mai noi primele. */
export async function getHabitCompletionDates(db: SQLiteDatabase, habitId: number): Promise<string[]> {
  const rows = await db.getAllAsync<{ completion_date: string }>(
    'SELECT completion_date FROM completions WHERE habit_id = ? ORDER BY completion_date DESC',
    habitId,
  );
  return rows.map((r) => r.completion_date);
}
