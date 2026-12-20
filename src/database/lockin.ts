import type { SQLiteDatabase } from 'expo-sqlite';

import { worldFor } from '@/src/lib/lockin';
import { isDueOn } from '@/src/lib/schedule';
import { useHabitStore } from '@/src/store/useHabitStore';

/** Ziua de start a provocării de 90 de zile, sau null dacă n-a început încă. */
export async function getLockinStart(db: SQLiteDatabase): Promise<string | null> {
  const row = await db.getFirstAsync<{ start_date: string }>('SELECT start_date FROM lockin WHERE id = 1');
  return row?.start_date ?? null;
}

/** Pornește (sau repornește) provocarea: ziua 1 = `start`. Bifele vechi rămân în istoric. */
export async function startLockin(db: SQLiteDatabase, start: string) {
  await db.runAsync('INSERT OR REPLACE INTO lockin (id, start_date) VALUES (1, ?)', start);
}

/**
 * O sesiune de citit bifează singură obiceiul de citit (iconița 📖) din ziua `date`,
 * ca și cum l-ai fi bifat tu pe „Astăzi” (cu XP). Nu face nimic dacă e deja bifat sau nu există.
 */
export async function completeReadingHabit(db: SQLiteDatabase, date: string) {
  await useHabitStore.getState().fetchHabits();
  const habit = useHabitStore.getState().habits.find((h) => worldFor(h.icon) === 'library' && isDueOn(h, date));
  if (!habit) return;
  const exists = await db.getFirstAsync<{ id: number }>(
    'SELECT id FROM completions WHERE habit_id = ? AND completion_date = ?',
    habit.id,
    date,
  );
  if (exists) return;
  await useHabitStore.getState().fetchCompletions(date);
  await useHabitStore.getState().toggleCompletion(habit.id, date);
}
