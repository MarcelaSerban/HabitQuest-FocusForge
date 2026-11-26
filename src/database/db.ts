import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * Se rulează la pornirea aplicației (SQLiteProvider onInit).
 * `PRAGMA user_version` ține minte ce versiune de schemă are deja baza de date.
 *
 * v1: tabelele habits, completions, character.
 * v2: frecvența se numește acum 'every_day' / 'specific_weekdays' (înainte: 'daily' / 'specific').
 */
const DATABASE_VERSION = 2;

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

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
