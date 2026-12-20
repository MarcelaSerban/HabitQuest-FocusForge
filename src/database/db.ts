import type { SQLiteDatabase } from 'expo-sqlite';

import { STARTER_HABITS, WORLDS } from '@/src/lib/lockin';

/**
 * Se rulează la pornirea aplicației (SQLiteProvider onInit).
 * `PRAGMA user_version` ține minte ce versiune de schemă are deja baza de date.
 *
 * v1: tabelele habits, completions, character.
 * v2: frecvența se numește acum 'every_day' / 'specific_weekdays' (înainte: 'daily' / 'specific').
 * v3: tabela books (biblioteca de cărți).
 * v4: tabela reading_log (câte pagini ai citit în fiecare zi).
 * v5: provocarea de 90 de zile: tabelele lockin (ziua de start) și lockin_checks (nefolosită din v6).
 * v6: provocarea folosește obiceiurile din „Obiceiuri”: adăugăm obiceiurile provocării care lipsesc.
 * v7: tabela rewards (recompensele din magazin, cumpărate cu monedele de citit).
 * v9: tabela room_items (lucrurile pe care Fluffy și le-a cumpărat pentru cameră).
 */
const DATABASE_VERSION = 9;

const HABITS_COLUMNS = `
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  name           TEXT NOT NULL,
  icon           TEXT NOT NULL,
  color          TEXT NOT NULL,
  frequency_type TEXT NOT NULL CHECK (frequency_type IN ('every_day', 'specific_weekdays')),
  target_days    TEXT NOT NULL DEFAULT '[]',   -- JSON, ex. '[1,3,5]' (0 = duminică)
  reminder_time  TEXT,                         -- 'HH:MM' sau NULL
  created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
`;

export async function migrateDbIfNeeded(db: SQLiteDatabase) {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= DATABASE_VERSION) return;

  // Tabelele (IF NOT EXISTS: nu stricăm o bază de date care există deja).
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS habits (${HABITS_COLUMNS});

    CREATE TABLE IF NOT EXISTS completions (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id        INTEGER NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      completion_date TEXT NOT NULL,               -- YYYY-MM-DD, ora locală
      completed_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (habit_id, completion_date)
    );
    CREATE INDEX IF NOT EXISTS idx_completions_habit_date ON completions(habit_id, completion_date);

    CREATE TABLE IF NOT EXISTS "character" (
      id    INTEGER PRIMARY KEY CHECK (id = 1),
      level INTEGER NOT NULL DEFAULT 1,
      xp    INTEGER NOT NULL DEFAULT 0,
      hp    INTEGER NOT NULL DEFAULT 100,
      str   INTEGER NOT NULL DEFAULT 0,
      int   INTEGER NOT NULL DEFAULT 0,
      vit   INTEGER NOT NULL DEFAULT 0,
      spi   INTEGER NOT NULL DEFAULT 0
    );
    INSERT OR IGNORE INTO "character" (id) VALUES (1);

    CREATE TABLE IF NOT EXISTS books (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      title       TEXT NOT NULL,
      pages       INTEGER NOT NULL CHECK (pages > 0),
      pages_read  INTEGER NOT NULL DEFAULT 0,
      color       TEXT NOT NULL,
      created_at  TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      finished_at TEXT                              -- YYYY-MM-DD sau NULL cât timp o citești
    );

    CREATE TABLE IF NOT EXISTS reading_log (
      id       INTEGER PRIMARY KEY AUTOINCREMENT,
      book_id  INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      log_date TEXT NOT NULL,                       -- YYYY-MM-DD, ora locală
      pages    INTEGER NOT NULL CHECK (pages > 0)
    );

    CREATE TABLE IF NOT EXISTS lockin (
      id         INTEGER PRIMARY KEY CHECK (id = 1),
      start_date TEXT NOT NULL                      -- YYYY-MM-DD, ziua 1 din 90
    );

    CREATE TABLE IF NOT EXISTS room_items (
      item_id TEXT PRIMARY KEY,
      bought_on TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rewards (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      name       TEXT NOT NULL,
      price      INTEGER NOT NULL CHECK (price > 0),   -- în monede
      claimed_at TEXT                                  -- YYYY-MM-DD sau NULL cât timp n-ai cumpărat-o
    );

    CREATE TABLE IF NOT EXISTS lockin_checks (
      check_date TEXT NOT NULL,                     -- YYYY-MM-DD, ora locală
      habit_key  TEXT NOT NULL,                     -- ex. 'water' (vezi src/lib/lockin.ts)
      PRIMARY KEY (check_date, habit_key)
    );
  `);

  // Baza veche are regula CHECK cu 'daily' / 'specific'. SQLite nu poate schimba o regulă CHECK,
  // așa că refacem tabela habits (păstrăm toate rândurile și id-urile, deci și bifările rămân legate).
  const schema = await db.getFirstAsync<{ sql: string }>(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'habits'",
  );
  if (schema?.sql.includes("'daily'")) {
    await db.execAsync('PRAGMA foreign_keys = OFF');
    try {
      await db.execAsync(`
        BEGIN;
        CREATE TABLE habits_new (${HABITS_COLUMNS});
        INSERT INTO habits_new (id, name, icon, color, frequency_type, target_days, reminder_time, created_at)
          SELECT id, name, icon, color,
                 CASE frequency_type WHEN 'daily' THEN 'every_day' ELSE 'specific_weekdays' END,
                 target_days, reminder_time, created_at
          FROM habits;
        DROP TABLE habits;
        ALTER TABLE habits_new RENAME TO habits;
        COMMIT;
      `);
    } catch (e) {
      await db.execAsync('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      await db.execAsync('PRAGMA foreign_keys = ON');
    }
  }

  // Obiceiuri de pornire, ca ecranul Today să nu fie gol (doar dacă tabela e goală).
  const count = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM habits');
  if (count?.n === 0) {
    const starters: [string, string, string, string, string][] = [
      ['Mișcare / Sport', '🏃', '#3B82F6', 'every_day', '[]'],
      ['Citit', '📖', '#F59E0B', 'every_day', '[]'],
      ['Somn (7–9 h)', '🌙', '#6366F1', 'every_day', '[]'],
      ['Meditație (5–10 min)', '🧘', '#F97316', 'every_day', '[]'],
      ['O sarcină importantă', '🎯', '#EF4444', 'specific_weekdays', '[1,2,3,4,5]'],
    ];
    for (const [name, icon, color, type, days] of starters) {
      await db.runAsync(
        'INSERT INTO habits (name, icon, color, frequency_type, target_days) VALUES (?, ?, ?, ?, ?)',
        name, icon, color, type, days,
      );
    }
  }

  // v6: câte un obicei pentru fiecare joc al lui Fluffy (doar dacă nu există deja unul cu iconița lui).
  if (version < 6) {
    const icons = new Set(
      (await db.getAllAsync<{ icon: string }>('SELECT icon FROM habits')).map((r) => r.icon),
    );
    for (const s of STARTER_HABITS) {
      const world = WORLDS.find((w) => w.icons.includes(s.icon));
      if (world && world.icons.some((i) => icons.has(i))) continue;
      await db.runAsync(
        "INSERT INTO habits (name, icon, color, frequency_type, target_days) VALUES (?, ?, ?, 'every_day', '[]')",
        s.name, s.icon, s.color,
      );
    }
  }

  // v7: câteva recompense de pornit (le poți șterge sau înlocui cu ale tale).
  if (version < 7) {
    const rewards = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM rewards');
    if (rewards?.n === 0) {
      const examples: [string, number][] = [
        ['O cafea și o prăjitură', 60],
        ['O seară de film', 100],
        ['O carte nouă', 200],
      ];
      for (const [name, price] of examples) {
        await db.runAsync('INSERT INTO rewards (name, price) VALUES (?, ?)', name, price);
      }
    }
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
