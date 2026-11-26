import type { SQLiteDatabase } from 'expo-sqlite';
import { create } from 'zustand';

import { getCompletedIds, getHero } from '@/src/database/queries';
import { applyCompletion, undoCompletion, type Hero } from '@/src/lib/game';
import { cancelHabitReminders, ensureNotificationPermission, scheduleHabitReminders } from '@/src/lib/notifications';

export type FrequencyType = 'every_day' | 'specific_weekdays';

export type Habit = {
  id: number;
  name: string;
  icon: string;
  color: string;
  frequency_type: FrequencyType;
  /** Zilele săptămânii: 0 = duminică ... 6 = sâmbătă (gol pentru „every_day”). */
  target_days: number[];
  reminder_time: string | null;
};

export type HabitInput = Omit<Habit, 'id'>;

type Row = Omit<Habit, 'target_days'> & { target_days: string };

// Baza de date este setată o singură dată, la pornirea aplicației (vezi app/_layout.tsx).
let dbRef: SQLiteDatabase | null = null;
export function setHabitDb(db: SQLiteDatabase) {
  dbRef = db;
}
function getDb(): SQLiteDatabase {
  if (!dbRef) throw new Error('Baza de date nu este inițializată');
  return dbRef;
}

function parseDays(text: string): number[] {
  try {
    const v = JSON.parse(text);
    return Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : [];
  } catch {
    return [];
  }
}

const EMPTY_HERO: Hero = { level: 1, xp: 0, hp: 100, str: 0, int: 0, vit: 0, spi: 0 };

// Scrierile în baza de date se fac pe rând, în ordinea în care ai apăsat (chiar dacă apeși repede).
let writeQueue: Promise<void> = Promise.resolve();

/** Programează (sau anulează, dacă nu are oră) notificările unui obicei salvat. */
async function syncReminders(id: number, d: HabitInput) {
  if (d.reminder_time) await ensureNotificationPermission();
  await scheduleHabitReminders({
    id,
    name: d.name.trim(),
    icon: d.icon,
    frequency_type: d.frequency_type,
    target_days: d.target_days,
    reminder_time: d.reminder_time,
  });
}

type HabitState = {
  habits: Habit[];
  loaded: boolean;
  /** ID-urile obiceiurilor bifate în ziua afișată pe Today. */
  completedIds: number[];
  hero: Hero;
  fetchHabits: () => Promise<void>;
  fetchCompletions: (date: string) => Promise<void>;
  fetchHero: () => Promise<void>;
  addHabit: (data: HabitInput) => Promise<void>;
  updateHabit: (id: number, data: HabitInput) => Promise<void>;
  deleteHabit: (id: number) => Promise<void>;
  /** Bifează sau anulează bifarea. Interfața se schimbă instant, baza de date se scrie după. */
  toggleCompletion: (habitId: number, date: string) => Promise<void>;
};

export const useHabitStore = create<HabitState>((set, get) => ({
  habits: [],
  loaded: false,
  completedIds: [],
  hero: EMPTY_HERO,

  fetchHabits: async () => {
    const rows = await getDb().getAllAsync<Row>('SELECT * FROM habits ORDER BY id');
    set({
      habits: rows.map((r) => ({ ...r, target_days: parseDays(r.target_days) })),
      loaded: true,
    });
  },

  fetchCompletions: async (date) => {
    set({ completedIds: await getCompletedIds(getDb(), date) });
  },

  fetchHero: async () => {
    set({ hero: await getHero(getDb()) });
  },

  addHabit: async (d) => {
    const result = await getDb().runAsync(
      'INSERT INTO habits (name, icon, color, frequency_type, target_days, reminder_time) VALUES (?, ?, ?, ?, ?, ?)',
      d.name.trim(),
      d.icon,
      d.color,
      d.frequency_type,
      JSON.stringify(d.frequency_type === 'every_day' ? [] : d.target_days),
      d.reminder_time,
    );
    await get().fetchHabits();
    await syncReminders(result.lastInsertRowId, d);
  },

  updateHabit: async (id, d) => {
    await getDb().runAsync(
      'UPDATE habits SET name = ?, icon = ?, color = ?, frequency_type = ?, target_days = ?, reminder_time = ? WHERE id = ?',
      d.name.trim(),
      d.icon,
      d.color,
      d.frequency_type,
      JSON.stringify(d.frequency_type === 'every_day' ? [] : d.target_days),
      d.reminder_time,
      id,
    );
    await get().fetchHabits();
    await syncReminders(id, d);
  },

  deleteHabit: async (id) => {
    const db = getDb();
    // Ștergem explicit și bifările (nu ne bazăm pe PRAGMA foreign_keys, care e per conexiune).
    await db.withTransactionAsync(async () => {
      await db.runAsync('DELETE FROM completions WHERE habit_id = ?', id);
      await db.runAsync('DELETE FROM habits WHERE id = ?', id);
    });
    await cancelHabitReminders(id);
    await get().fetchHabits();
  },

  toggleCompletion: async (habitId, date) => {
    const habit = get().habits.find((h) => h.id === habitId);
    if (!habit) return;
    const wasDone = get().completedIds.includes(habitId);

    // 1) Actualizare optimistă: bifa, contorul și XP-ul se schimbă imediat.
    set((s) => ({
      completedIds: wasDone ? s.completedIds.filter((i) => i !== habitId) : [...s.completedIds, habitId],
      hero: wasDone ? undoCompletion(s.hero, habit.icon) : applyCompletion(s.hero, habit.icon),
    }));

    // 2) Scrierea în SQLite: dacă există o bifare pentru (obicei, dată) o ștergem, altfel o adăugăm.
    const persist = async () => {
      const db = getDb();
      let added = false;
      await db.withTransactionAsync(async () => {
        const exists = await db.getFirstAsync<{ id: number }>(
          'SELECT id FROM completions WHERE habit_id = ? AND completion_date = ?',
          habitId,
          date,
        );
        const hero = await getHero(db);
        let next: Hero;
        if (exists) {
          await db.runAsync('DELETE FROM completions WHERE habit_id = ? AND completion_date = ?', habitId, date);
          next = undoCompletion(hero, habit.icon);
        } else {
          await db.runAsync('INSERT INTO completions (habit_id, completion_date) VALUES (?, ?)', habitId, date);
          next = applyCompletion(hero, habit.icon);
          added = true;
        }
        await db.runAsync(
          'UPDATE "character" SET level = ?, xp = ?, str = ?, int = ?, vit = ?, spi = ? WHERE id = 1',
          next.level, next.xp, next.str, next.int, next.vit, next.spi,
        );
      });
      // Dacă ce s-a scris nu corespunde cu ce s-a afișat, aducem interfața la adevărul din baza de date.
      if (added === wasDone) {
        await get().fetchCompletions(date);
        await get().fetchHero();
      }
    };

    writeQueue = writeQueue.then(persist).catch(async () => {
      await get().fetchCompletions(date);
      await get().fetchHero();
    });
    await writeQueue;
  },
}));

const DAY_LABELS = ['Dum', 'Lun', 'Mar', 'Mie', 'Joi', 'Vin', 'Sâm'];
/** Ordinea afișată: luni ... duminică. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const dayLabel = (d: number) => DAY_LABELS[d];

export function frequencyText(h: Pick<Habit, 'frequency_type' | 'target_days'>): string {
  if (h.frequency_type === 'every_day') return 'În fiecare zi';
  const days = WEEK_ORDER.filter((d) => h.target_days.includes(d));
  return days.length ? days.map(dayLabel).join(', ') : 'Nicio zi aleasă';
}
