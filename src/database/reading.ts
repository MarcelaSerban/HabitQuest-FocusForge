import type { SQLiteDatabase } from 'expo-sqlite';

import { applyReading, type Hero } from '@/src/lib/game';

import { getHero } from './queries';

/** Dă XP pentru citit și salvează noul nivel / XP / INT în tabela "character". */
export async function awardReading(db: SQLiteDatabase, xp: number): Promise<Hero> {
  const next = applyReading(await getHero(db), xp);
  await db.runAsync('UPDATE "character" SET level = ?, xp = ?, int = ? WHERE id = 1', next.level, next.xp, next.int);
  return next;
}

/** Câte cărți sunt terminate (pentru eșarfă). */
export async function countFinished(db: SQLiteDatabase): Promise<number> {
  const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM books WHERE finished_at IS NOT NULL');
  return row?.n ?? 0;
}
