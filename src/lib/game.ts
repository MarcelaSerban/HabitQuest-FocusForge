/** Regulile jocului: XP, nivel și statistici. */

export const XP_PER_COMPLETION = 30;

/** Câți XP sunt necesari ca să treci de la nivelul `level` la următorul. */
export function xpNeeded(level: number): number {
  return 100 * level;
}

export type StatName = 'str' | 'int' | 'vit' | 'spi';

/** Fiecare obicei întărește o statistică, în funcție de iconița lui. */
const STAT_BY_ICON: Record<string, StatName> = {
  '🏃': 'str',
  '💪': 'str',
  '📖': 'int',
  '💻': 'int',
  '🎯': 'int',
  '✍️': 'int',
  '🌙': 'vit',
  '😴': 'vit',
  '🍎': 'vit',
  '💧': 'vit',
  '⏰': 'vit',
  '🕛': 'vit',
  '👟': 'str',
  '🚫': 'vit',
  '🧘': 'spi',
  '🎧': 'spi',
};

export function statFor(icon: string): StatName {
  return STAT_BY_ICON[icon] ?? 'spi';
}

export type Hero = {
  level: number;
  xp: number;
  hp: number;
  str: number;
  int: number;
  vit: number;
  spi: number;
};

/** Bifare: adaugă XP, urcă nivelul dacă e cazul și întărește statistica. */
export function applyCompletion(hero: Hero, icon: string): Hero {
  const next = { ...hero, xp: hero.xp + XP_PER_COMPLETION };
  while (next.xp >= xpNeeded(next.level)) {
    next.xp -= xpNeeded(next.level);
    next.level += 1;
  }
  const stat = statFor(icon);
  next[stat] += 1;
  return next;
}

/** Anulare în aceeași zi: face invers decât `applyCompletion`. */
export function undoCompletion(hero: Hero, icon: string): Hero {
  const next = { ...hero, xp: hero.xp - XP_PER_COMPLETION };
  while (next.xp < 0 && next.level > 1) {
    next.level -= 1;
    next.xp += xpNeeded(next.level);
  }
  if (next.xp < 0) next.xp = 0;
  const stat = statFor(icon);
  next[stat] = Math.max(0, next[stat] - 1);
  return next;
}

/* ---------- Citit: XP pentru sesiuni și cărți terminate ---------- */

export const XP_PER_BOOK = 100;

/** 25 de minute de citit = 40 XP (adică 1,6 XP pe minut). */
export function sessionXp(minutes: number): number {
  return Math.round(minutes * 1.6);
}

/** Citit: adaugă XP, urcă nivelul dacă e cazul și întărește INT. */
export function applyReading(hero: Hero, xp: number): Hero {
  const next = { ...hero, xp: hero.xp + xp, int: hero.int + 1 };
  while (next.xp >= xpNeeded(next.level)) {
    next.xp -= xpNeeded(next.level);
    next.level += 1;
  }
  return next;
}

/** Eșarfa lui Fluffy: culoarea se schimbă cu numărul de cărți terminate. */
export function scarfFor(finished: number): { color: string | null; name: string; next: number | null } {
  if (finished >= 10) return { color: '#5FA8B0', name: 'turcoaz', next: null };
  if (finished >= 5) return { color: '#9B8AD9', name: 'mov', next: 10 };
  if (finished >= 3) return { color: '#F4A6C0', name: 'roz', next: 5 };
  if (finished >= 1) return { color: '#F2C879', name: 'galbenă', next: 3 };
  return { color: null, name: 'încă niciuna', next: 1 };
}
