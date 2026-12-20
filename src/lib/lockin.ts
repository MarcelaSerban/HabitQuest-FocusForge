/**
 * Regulile provocării „90 de zile cu Fluffy”.
 * Provocarea folosește obiceiurile din fila „Obiceiuri”: fiecare bifă = 1 punct, iar iconița obiceiului
 * hotărăște ce parte din lumea lui Fluffy crește (grădina, drumeția, pușculița, biblioteca, cerul).
 */
import { isDueOn } from '@/src/lib/schedule';

export const LOCKIN_DAYS = 90;
export const LOCKIN_WEEKS = Math.ceil(LOCKIN_DAYS / 7); // 13 (ultima săptămână are 6 zile)

/** Ziua e reușită la 80% din obiceiurile zilei (5 obiceiuri → 4). */
export const DAY_SHARE = 0.8;

export const dayTarget = (due: number) => Math.ceil(due * DAY_SHARE);

/* ---------- Lumea lui Fluffy: un joc pentru fiecare fel de obicei ---------- */

export type WorldId = 'garden' | 'hike' | 'piggy' | 'library' | 'sky';

export const WORLDS: { id: WorldId; icons: string[]; title: string; habit: string }[] = [
  { id: 'garden', icons: ['💧'], title: 'Sera lui Fluffy', habit: '💧 apă' },
  { id: 'hike', icons: ['🏃', '💪', '👟'], title: 'Drumeția lui Fluffy', habit: '🏃 sport' },
  { id: 'piggy', icons: ['🚫', '🍎'], title: 'Căsuța lui Fluffy', habit: '🚫 fără dulci' },
  { id: 'library', icons: ['📖'], title: 'Biblioteca', habit: '📖 citit' },
  { id: 'sky', icons: ['🌙', '😴'], title: 'Cerul lui Fluffy', habit: '🌙 somn' },
];

export function worldFor(icon: string): WorldId | null {
  return WORLDS.find((w) => w.icons.includes(icon))?.id ?? null;
}

/** Obiceiurile cu care pornește provocarea (se adaugă doar cele care lipsesc din fila „Obiceiuri”). */
export const STARTER_HABITS: { name: string; icon: string; color: string }[] = [
  { name: 'Apă: 2–3 litri', icon: '💧', color: '#38BDF8' },
  { name: 'Sport / mișcare', icon: '🏃', color: '#3B82F6' },
  { name: 'Fără băuturi dulci', icon: '🚫', color: '#EF4444' },
  { name: 'Citit 10–30 min', icon: '📖', color: '#F59E0B' },
  { name: 'Somn înainte de 22', icon: '🌙', color: '#6366F1' },
];

/** Sera: 7 zile de udat = o plantă nouă înflorită (fiecare de alt fel). */
export const WATER_PER_PLANT = 7;
export type PlantId =
  | 'daisy' | 'tulip' | 'cactus' | 'lavender' | 'sunflower' | 'rose'
  | 'strawberry' | 'lemon' | 'orchid' | 'bonsai' | 'lotus' | 'fluffy';
/** Plantele serei, în ordinea în care se deblochează (12 × 7 zile = 84, încap în cele 90). `bud` = culoarea bobocului. */
export const PLANTS: { id: PlantId; name: string; bud: string }[] = [
  { id: 'daisy', name: 'Margareta', bud: '#FFFFFF' },
  { id: 'tulip', name: 'Laleaua', bud: '#E0505F' },
  { id: 'cactus', name: 'Cactusul', bud: '#F28BB0' },
  { id: 'lavender', name: 'Levănțica', bud: '#9B7BD4' },
  { id: 'sunflower', name: 'Floarea-soarelui', bud: '#F2C24A' },
  { id: 'rose', name: 'Trandafirul', bud: '#E0505F' },
  { id: 'strawberry', name: 'Căpșunul', bud: '#E2475A' },
  { id: 'lemon', name: 'Lămâiul pitic', bud: '#F2D04A' },
  { id: 'orchid', name: 'Orhideea', bud: '#E79BD0' },
  { id: 'bonsai', name: 'Bonsaiul', bud: '#5DA36A' },
  { id: 'lotus', name: 'Lotusul', bud: '#F4A6C0' },
  { id: 'fluffy', name: 'Floarea lui Fluffy', bud: '#88D8DE' },
];
/** Drumeția: locurile la care ajunge Fluffy (după câte zile de sport). */
/** Drumeția: la fiecare 7 bifări de sport (zile cu sport) Fluffy ajunge într-un loc nou (12 × 7 = 84, încap în 90). */
export const STEPS_PER_PLACE = 7;
export type PlaceId =
  | 'meadow' | 'forest' | 'waterfall' | 'lake' | 'bridge' | 'cave'
  | 'mountain' | 'peak' | 'beach' | 'lighthouse' | 'island' | 'castle';
/** `at` = cum spune Fluffy că a ajuns acolo („Am ajuns …”). */
export const PLACES: { id: PlaceId; name: string; at: string }[] = [
  { id: 'meadow', name: 'Poienița', at: 'în poieniță' },
  { id: 'forest', name: 'Pădurea', at: 'în pădure' },
  { id: 'waterfall', name: 'Cascada', at: 'la cascadă' },
  { id: 'lake', name: 'Lacul', at: 'la lac' },
  { id: 'bridge', name: 'Podul', at: 'la pod' },
  { id: 'cave', name: 'Peștera', at: 'în peșteră' },
  { id: 'mountain', name: 'Muntele', at: 'pe munte' },
  { id: 'peak', name: 'Vârful', at: 'pe vârf' },
  { id: 'beach', name: 'Plaja', at: 'la plajă' },
  { id: 'lighthouse', name: 'Farul', at: 'la far' },
  { id: 'island', name: 'Insula', at: 'pe insulă' },
  { id: 'castle', name: 'Castelul', at: 'la castel' },
];
/** Pușculița: fiecare zi fără dulci = un bănuț; 7 bănuți = un lucru nou pentru căsuța lui Fluffy (12 × 7 = 84, încap în 90). */
export const COINS_PER_ITEM = 10;
export type ItemId =
  | 'rug' | 'lamp' | 'armchair' | 'painting' | 'plant' | 'shelf'
  | 'cushion' | 'clock' | 'window' | 'bed' | 'teddy' | 'garland';
/** Obiectele din colțul lui Fluffy din Bibliotecă; apar pe rafturi după câte cărți ai terminat (`at`). */
export const FLUFFY_ITEMS = [
  { id: 'tea', icon: '☕', name: 'Ceai', at: 1 },
  { id: 'plant', icon: '🪴', name: 'Plantă', at: 2 },
  { id: 'glasses', icon: '👓', name: 'Ochelari', at: 3 },
  { id: 'candle', icon: '🕯️', name: 'Lumânare', at: 5 },
  { id: 'hat', icon: '🎩', name: 'Pălărie', at: 10 },
  { id: 'lamp', icon: '💡', name: 'Lampă', at: 15 },
] as const;
export type FluffyItemId = (typeof FLUFFY_ITEMS)[number]['id'];
/** Lucrurile pentru Fluffy când citește (stă pe fotoliu): se cumpără din magazin. */
export const READING_ITEMS = [
  { id: 'r_tea', icon: '☕', name: 'Ceai', got: 'un ceai cald' },
  { id: 'r_glasses', icon: '👓', name: 'Ochelari', got: 'ochelari de citit' },
  { id: 'r_blanket', icon: '🧶', name: 'Pătură', got: 'o pătură moale' },
  { id: 'r_lamp', icon: '💡', name: 'Lampă de citit', got: 'o lampă de citit' },
  { id: 'r_pillow', icon: '🛋️', name: 'Pernă', got: 'o pernă pentru fotoliu' },
  { id: 'r_plant', icon: '🪴', name: 'Plantă', got: 'o plantă mică' },
  { id: 'r_candle', icon: '🕯️', name: 'Lumânare', got: 'o lumânare' },
  { id: 'r_hat', icon: '🎩', name: 'Pălărie', got: 'o pălărie' },
] as const;
export type ReadingItemId = (typeof READING_ITEMS)[number]['id'];
/** `got` = cum spune Fluffy ce și-a luat („Mi-am luat …”). */
export const ROOM_ITEMS: { id: ItemId; name: string; got: string }[] = [
  { id: 'rug', name: 'Covorul', got: 'un covor nou' },
  { id: 'window', name: 'Fereastra', got: 'o fereastră cu perdele' },
  { id: 'lamp', name: 'Lampa', got: 'o lampă' },
  { id: 'armchair', name: 'Fotoliul', got: 'un fotoliu' },
  { id: 'painting', name: 'Tabloul', got: 'un tablou' },
  { id: 'plant', name: 'Planta', got: 'o plantă' },
  { id: 'shelf', name: 'Raftul cu cărți', got: 'un raft cu cărți' },
  { id: 'cushion', name: 'Perna', got: 'o pernă moale' },
  { id: 'clock', name: 'Ceasul', got: 'un ceas' },
  { id: 'bed', name: 'Patul', got: 'un pat' },
  { id: 'teddy', name: 'Ursulețul', got: 'un ursuleț de pluș' },
  { id: 'garland', name: 'Luminițele', got: 'o ghirlandă de luminițe' },
];
/** Cerul: 7 stele = o constelație. */
export const STARS_PER_CONSTELLATION = 7;
/** Cele 12 constelații (12 × 7 = 84 de seri, încap în 90). Punctele sunt în 0…1 (x, y) în cutia constelației. */
export type Pt = [number, number];
export const CONSTELLATIONS: { name: string; pts: Pt[]; edges: [number, number][] }[] = [
  { name: 'Pisica', pts: [[0.38, 0.2], [0.42, 0.48], [0.5, 0.78], [0.58, 0.48], [0.62, 0.2], [0.55, 0.36], [0.45, 0.36]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]] },
  { name: 'Peștele', pts: [[0.25, 0.3], [0.33, 0.5], [0.25, 0.72], [0.46, 0.34], [0.66, 0.4], [0.76, 0.52], [0.56, 0.68]], edges: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 1]] },
  { name: 'Pasărea', pts: [[0.22, 0.5], [0.36, 0.32], [0.48, 0.5], [0.6, 0.32], [0.74, 0.5], [0.48, 0.66], [0.52, 0.84]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6]] },
  { name: 'Ursul', pts: [[0.2, 0.35], [0.32, 0.3], [0.44, 0.38], [0.55, 0.45], [0.58, 0.72], [0.75, 0.74], [0.78, 0.48]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: 'Iepurașul', pts: [[0.42, 0.14], [0.45, 0.4], [0.56, 0.14], [0.53, 0.4], [0.49, 0.6], [0.4, 0.82], [0.6, 0.82]], edges: [[0, 1], [2, 3], [1, 4], [3, 4], [4, 5], [4, 6]] },
  { name: 'Balena', pts: [[0.2, 0.56], [0.35, 0.4], [0.55, 0.38], [0.72, 0.5], [0.8, 0.34], [0.85, 0.62], [0.5, 0.7]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [3, 5], [3, 6], [6, 0]] },
  { name: 'Dragonul', pts: [[0.15, 0.62], [0.28, 0.36], [0.4, 0.62], [0.52, 0.36], [0.64, 0.62], [0.76, 0.36], [0.86, 0.5]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]] },
  { name: 'Vulpea', pts: [[0.3, 0.22], [0.35, 0.5], [0.42, 0.22], [0.5, 0.56], [0.7, 0.56], [0.8, 0.78], [0.62, 0.78]], edges: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: 'Bufnița', pts: [[0.42, 0.18], [0.58, 0.18], [0.43, 0.42], [0.57, 0.42], [0.5, 0.56], [0.43, 0.8], [0.57, 0.8]], edges: [[0, 2], [1, 3], [2, 4], [3, 4], [2, 5], [3, 6], [5, 6]] },
  { name: 'Broasca', pts: [[0.38, 0.34], [0.62, 0.34], [0.32, 0.6], [0.5, 0.7], [0.68, 0.6], [0.22, 0.82], [0.78, 0.82]], edges: [[0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { name: 'Delfinul', pts: [[0.2, 0.62], [0.35, 0.42], [0.55, 0.34], [0.72, 0.42], [0.82, 0.58], [0.5, 0.18], [0.9, 0.38]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [4, 6]] },
  { name: 'Fluturele', pts: [[0.5, 0.28], [0.5, 0.74], [0.3, 0.2], [0.32, 0.6], [0.7, 0.2], [0.68, 0.6], [0.5, 0.5]], edges: [[0, 6], [6, 1], [0, 2], [2, 3], [3, 6], [0, 4], [4, 5], [5, 6]] },
];

/* ---------- Zile ---------- */

function parse(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: string, n: number): string {
  const d = parse(key);
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** A câta zi din provocare e `date` (0 = prima zi). */
export function dayIndex(start: string, date: string): number {
  return Math.round((parse(date).getTime() - parse(start).getTime()) / 86400000);
}

/* ---------- Premii mari ---------- */

export type AccessoryId = 'beanie' | 'glasses' | 'crown';

/** Accesoriile vin din ștampilele de pe hartă (a câta ștampilă câștigată); Fluffy îl poartă pe cel mai nou. */
export const ACCESSORIES: { id: AccessoryId; at: number; name: string }[] = [
  { id: 'beanie', at: 1, name: 'căciulița' },
  { id: 'glasses', at: 3, name: 'ochelarii de soare' },
  { id: 'crown', at: 6, name: 'coroana' },
];

export function accessoryFor(stamps: number) {
  const won = ACCESSORIES.filter((a) => stamps >= a.at);
  return { current: won[won.length - 1] ?? null, next: ACCESSORIES.find((a) => stamps < a.at) ?? null };
}

/** Popasurile de pe drum: medalie dacă ai cel puțin 20 de zile reușite din cele 30. */
export const MEDALS = [
  { day: 30, name: 'bronz', color: '#C98A5A' },
  { day: 60, name: 'argint', color: '#AEB8C2' },
  { day: 90, name: 'aur', color: '#E8B84A' },
];
export const MEDAL_DAYS_NEEDED = 20;

/** Ștampilele dintre medalii: la fiecare 10 zile, dacă ai cel puțin 7 zile reușite din cele 10. */
export const STAMP_DAYS = [10, 20, 40, 50, 70, 80];
export const STAMP_DAYS_NEEDED = 7;

/** Cele trei ținuturi ale hărții, câte 30 de zile fiecare. */
export const LANDS = ['Pădurea', 'Dealurile', 'Castelul'];

/* ---------- Calculul întregii provocări ---------- */

type HabitLike = { id: number; icon: string; frequency_type: string; target_days: number[] };

export type DayInfo = { date: string; due: number; done: number; target: number; good: boolean };

export function buildChallenge(
  start: string,
  today: string,
  habits: HabitLike[],
  completions: { habit_id: number; completion_date: string }[],
) {
  const todayIdx = dayIndex(start, today);
  const finished = todayIdx >= LOCKIN_DAYS;
  const lastIdx = Math.min(todayIdx, LOCKIN_DAYS - 1);

  const doneOn = new Map<string, Set<number>>();
  for (const c of completions) {
    if (!doneOn.has(c.completion_date)) doneOn.set(c.completion_date, new Set());
    doneOn.get(c.completion_date)!.add(c.habit_id);
  }

  const days: DayInfo[] = [];
  for (let i = 0; i < LOCKIN_DAYS; i++) {
    const date = addDays(start, i);
    const dueHabits = habits.filter((h) => isDueOn(h, date));
    const set = doneOn.get(date);
    const done = set ? dueHabits.filter((h) => set.has(h.id)).length : 0;
    const target = dayTarget(dueHabits.length);
    days.push({ date, due: dueHabits.length, done, target, good: dueHabits.length > 0 && done >= target });
  }

  const weeks = Array.from({ length: LOCKIN_WEEKS }, (_, w) => {
    const list = days.slice(w * 7, w * 7 + 7);
    const pts = list.reduce((s, d) => s + d.done, 0);
    return { days: list, pts };
  });

  // Flăcări: zile reușite la rând. Azi nu rupe șirul cât timp încă se poate bifa;
  // zilele fără niciun obicei programat nu rup șirul.
  let flames = 0;
  for (let i = days[lastIdx].good || finished ? lastIdx : lastIdx - 1; i >= 0; i--) {
    if (days[i].due === 0) continue;
    if (!days[i].good) break;
    flames++;
  }

  const medals = MEDALS.map((_, b) => days.slice(b * 30, b * 30 + 30).filter((d) => d.good).length >= MEDAL_DAYS_NEEDED);
  const stamps = STAMP_DAYS.map((end) => days.slice(end - 10, end).filter((d) => d.good).length >= STAMP_DAYS_NEEDED);

  // Câte zile a „hrănit” fiecare obicei lumea lui (o zi contează o singură dată).
  const worlds = {} as Record<WorldId, { count: number; hasHabit: boolean; today: boolean }>;
  for (const w of WORLDS) {
    const ids = new Set(habits.filter((h) => w.icons.includes(h.icon)).map((h) => h.id));
    let count = 0;
    for (const d of days.slice(0, lastIdx + 1)) {
      const set = doneOn.get(d.date);
      if (set && [...ids].some((id) => set.has(id))) count++;
    }
    const t = doneOn.get(days[lastIdx].date);
    const today = !finished && !!t && [...ids].some((id) => t.has(id));
    worlds[w.id] = { count, hasHabit: ids.size > 0, today };
  }

  return { todayIdx, finished, lastIdx, days, weeks, flames, medals, stamps, worlds };
}
