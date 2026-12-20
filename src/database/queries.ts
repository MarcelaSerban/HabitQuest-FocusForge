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

/** Toate bifările (toate obiceiurile) — folosite pentru streak și punctele săptămânii. */
export async function getAllCompletions(db: SQLiteDatabase) {
  return db.getAllAsync<{ habit_id: number; completion_date: string }>(
    'SELECT habit_id, completion_date FROM completions',
  );
}

export type StatsSummary = {
  total: number; // câte bifări în total
  activeDays: number; // în câte din ultimele 30 de zile ai bifat cel puțin un obicei
  score: number; // scor de consecvență 0–100
  top: { name: string; icon: string; n: number } | null; // cel mai bifat obicei
};

/** Cardurile din Statistici, calculate direct în SQL (COUNT / GROUP BY). */
export async function getStatsSummary(db: SQLiteDatabase, sinceKey: string): Promise<StatsSummary> {
  const total = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM completions');
  const active = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(DISTINCT completion_date) AS n FROM completions WHERE completion_date >= ?',
    sinceKey,
  );
  const top = await db.getFirstAsync<{ name: string; icon: string; n: number }>(
    `SELECT h.name AS name, h.icon AS icon, COUNT(c.id) AS n
       FROM habits h JOIN completions c ON c.habit_id = h.id
      GROUP BY h.id
      ORDER BY n DESC
      LIMIT 1`,
  );
  const activeDays = active?.n ?? 0;
  return {
    total: total?.n ?? 0,
    activeDays,
    score: Math.round((activeDays / 30) * 100),
    top: top ?? null,
  };
}
