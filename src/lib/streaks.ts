import { toDateKey } from './dates';
import { isDueOn } from './schedule';

type Schedule = { frequency_type: string; target_days: number[] };

export type Streaks = { current: number; best: number };

/** Ziua următoare, ca YYYY-MM-DD (ora locală). */
function nextDay(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + 1, 12));
}

/**
 * Calculează streak-ul curent și cel mai bun din istoricul bifărilor.
 * - o zi programată și bifată: +1
 * - o zi programată, trecută, fără bifare: streak-ul curent revine la 0
 * - zilele neprogramate sunt ignorate
 * - ziua de azi, dacă e programată și încă nebifată, nu strică streak-ul (ziua nu s-a terminat)
 */
export function computeStreaks(habit: Schedule, completedDates: string[], today: string): Streaks {
  const done = new Set(completedDates);
  const first = completedDates.reduce<string | null>((min, d) => (min === null || d < min ? d : min), null);
  if (first === null || first > today) return { current: 0, best: 0 };

  let run = 0;
  let best = 0;
  for (let day = first; day <= today; day = nextDay(day)) {
    if (!isDueOn(habit, day)) continue;
    if (done.has(day)) {
      run += 1;
      if (run > best) best = run;
    } else if (day !== today) {
      run = 0;
    }
  }
  return { current: run, best };
}
