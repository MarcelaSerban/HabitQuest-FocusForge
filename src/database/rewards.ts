import type { SQLiteDatabase } from 'expo-sqlite';

import { coinsEarned } from '@/src/lib/coins';

export type Reward = { id: number; name: string; price: number; claimed_at: string | null };

export type Coins = { earned: number; spent: number; balance: number };

/** Monedele câștigate din citit, cele cheltuite pe recompense și cât a rămas. */
export async function getCoins(db: SQLiteDatabase): Promise<Coins> {
  const read = await db.getFirstAsync<{ pages: number; finished: number }>(
    'SELECT COALESCE(SUM(pages_read), 0) AS pages, COUNT(finished_at) AS finished FROM books',
  );
  const spentRow = await db.getFirstAsync<{ spent: number }>(
    'SELECT COALESCE(SUM(price), 0) AS spent FROM rewards WHERE claimed_at IS NOT NULL',
  );
  const earned = coinsEarned(read?.pages ?? 0, read?.finished ?? 0);
  const spent = spentRow?.spent ?? 0;
  return { earned, spent, balance: Math.max(0, earned - spent) };
}

export function getRewards(db: SQLiteDatabase): Promise<Reward[]> {
  return db.getAllAsync<Reward>('SELECT id, name, price, claimed_at FROM rewards ORDER BY claimed_at IS NOT NULL, price, id');
}

export async function addReward(db: SQLiteDatabase, name: string, price: number) {
  await db.runAsync('INSERT INTO rewards (name, price) VALUES (?, ?)', name, price);
}

export async function removeReward(db: SQLiteDatabase, id: number) {
  await db.runAsync('DELETE FROM rewards WHERE id = ?', id);
}

/** „Cumpără” recompensa dacă ajung monedele; întoarce false dacă nu. */
export async function claimReward(db: SQLiteDatabase, id: number, date: string): Promise<boolean> {
  const reward = await db.getFirstAsync<Reward>('SELECT id, name, price, claimed_at FROM rewards WHERE id = ?', id);
  if (!reward || reward.claimed_at) return false;
  if ((await getCoins(db)).balance < reward.price) return false;
  await db.runAsync('UPDATE rewards SET claimed_at = ? WHERE id = ?', date, id);
  return true;
}

/** Anulează o cumpărare: monedele se întorc. */
export async function unclaimReward(db: SQLiteDatabase, id: number) {
  await db.runAsync('UPDATE rewards SET claimed_at = NULL WHERE id = ?', id);
}
