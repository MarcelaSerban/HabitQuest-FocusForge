import type { SQLiteDatabase } from 'expo-sqlite';

import { countFinished } from '@/src/database/reading';
import { getLockinStart } from '@/src/database/lockin';
import { COINS_PER_ITEM, READING_ITEMS, ROOM_ITEMS, type ItemId, type ReadingItemId } from '@/src/lib/lockin';

const READING_SESSION_BONUS = 2;
const BOOK_BONUS = 10;

export type RoomState = { owned: ItemId[]; reading: ReadingItemId[]; balance: number; flowers: number };

async function ownedIds(db: SQLiteDatabase): Promise<string[]> {
  const rows = await db.getAllAsync<{ item_id: string }>('SELECT item_id FROM room_items ORDER BY bought_on, rowid');
  return rows.map((r) => r.item_id);
}

/** Lucrurile pe care Fluffy și le-a cumpărat deja pentru cameră. */
export async function getOwnedItems(db: SQLiteDatabase): Promise<ItemId[]> {
  const known = new Set<string>(ROOM_ITEMS.map((it) => it.id));
  return (await ownedIds(db)).filter((id): id is ItemId => known.has(id));
}

/** Lucrurile cumpărate pentru Fluffy când citește. */
export async function getOwnedReadingItems(db: SQLiteDatabase): Promise<ReadingItemId[]> {
  const known = new Set<string>(READING_ITEMS.map((it) => it.id));
  return (await ownedIds(db)).filter((id): id is ReadingItemId => known.has(id));
}

/**
 * Monedele câștigate de la începutul provocării de 90 de zile: 1 pentru fiecare obicei bifat,
 * încă 2 pentru fiecare sesiune de citit și 10 pentru fiecare carte terminată.
 */
export async function getEarnedCoins(db: SQLiteDatabase): Promise<number> {
  const start = await getLockinStart(db);
  if (!start) return 0;
  const ticks = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM completions WHERE completion_date >= ?', start);
  const sessions = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM reading_log WHERE log_date >= ?', start);
  const books = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM books WHERE finished_at >= ?', start);
  return (ticks?.n ?? 0) + (sessions?.n ?? 0) * READING_SESSION_BONUS + (books?.n ?? 0) * BOOK_BONUS;
}

/** Camera: ce are, câte monede au rămas după cumpărături și câte flori cresc la fereastră (una la fiecare carte terminată, maxim 5). */
export async function getRoomState(db: SQLiteDatabase): Promise<RoomState> {
  const owned = await getOwnedItems(db);
  const reading = await getOwnedReadingItems(db);
  const earned = await getEarnedCoins(db);
  const finished = await countFinished(db);
  return {
    owned,
    reading,
    balance: Math.max(0, earned - (owned.length + reading.length) * COINS_PER_ITEM),
    flowers: Math.min(5, finished),
  };
}

/** Cumpără un lucru dacă ajung monedele și nu îl are deja; întoarce false altfel. */
export async function buyItem(db: SQLiteDatabase, id: ItemId | ReadingItemId, date: string): Promise<boolean> {
  const state = await getRoomState(db);
  const all: string[] = [...state.owned, ...state.reading];
  if (all.includes(id) || state.balance < COINS_PER_ITEM) return false;
  await db.runAsync('INSERT OR IGNORE INTO room_items (item_id, bought_on) VALUES (?, ?)', id, date);
  return true;
}
