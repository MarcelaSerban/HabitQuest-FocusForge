/** Monedele de citit: 10 pagini citite = 1 monedă, iar o carte terminată aduce 20 de monede în plus. */
export const PAGES_PER_COIN = 10;
export const COINS_PER_BOOK = 20;

export function coinsEarned(pagesRead: number, finishedBooks: number): number {
  return Math.floor(pagesRead / PAGES_PER_COIN) + finishedBooks * COINS_PER_BOOK;
}
