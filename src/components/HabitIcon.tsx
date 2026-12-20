import { SymbolView } from 'expo-symbols';
import { Text, View } from 'react-native';

/**
 * Iconițe desenate cu linie (același set ca bara de jos: SF Symbols pe iPhone, Material Symbols pe Android și web).
 * În baza de date, obiceiurile își păstrează emoji-ul ca „cheie” (de el depind statisticile și jocul lui Fluffy);
 * pe ecran îl arătăm ca iconiță cu linie.
 */
/** `slash`: tăiem iconița cu o linie pe diagonală (ex. pahar tăiat = fără băuturi dulci). */
type Sym = { ios: string; web: string; slash?: boolean };

const HABIT_SYMBOLS: Record<string, Sym> = {
  '⏰': { ios: 'alarm', web: 'alarm' }, // trezit devreme
  '👟': { ios: 'shoeprints.fill', web: 'steps' }, // pași
  '🏃': { ios: 'figure.run', web: 'directions_run' },
  '💪': { ios: 'dumbbell', web: 'fitness_center' },
  '🕛': { ios: 'clock', web: 'schedule' }, // mâncat la ore fixe
  '🍎': { ios: 'fork.knife', web: 'nutrition' }, // mâncare sănătoasă
  '🚫': { ios: 'cup.and.saucer', web: 'local_drink', slash: true }, // fără băuturi dulci: pahar tăiat
  '💧': { ios: 'waterbottle', web: 'water_bottle' },
  '📖': { ios: 'book', web: 'menu_book' },
  '💻': { ios: 'laptopcomputer', web: 'laptop' },
  '🎯': { ios: 'target', web: 'target' },
  '✍️': { ios: 'pencil', web: 'edit' },
  '🌙': { ios: 'moon.stars', web: 'bedtime' },
  '😴': { ios: 'bed.double', web: 'bed' },
  '🧘': { ios: 'figure.mind.and.body', web: 'self_improvement' },
  '🎧': { ios: 'headphones', web: 'headphones' },
};

/** Alte iconițe folosite în aplicație (flacără, cufăr, hartă…). */
export const UI_SYMBOLS = {
  fire: { ios: 'flame', web: 'local_fire_department' },
  books: { ios: 'books.vertical', web: 'auto_stories' },
  finish: { ios: 'flag.checkered', web: 'sports_score' },
  map: { ios: 'map', web: 'map' },
  garden: { ios: 'leaf', web: 'potted_plant' },
  hike: { ios: 'mountain.2', web: 'landscape' },
  piggy: { ios: 'banknote', web: 'savings' },
  shop: { ios: 'bag', web: 'storefront' },
  library: { ios: 'books.vertical', web: 'auto_stories' },
  sky: { ios: 'sparkles', web: 'auto_awesome' },
} satisfies Record<string, Sym>;

export function LineIcon({ sym, color, size = 24 }: { sym: Sym; color: string; size?: number }) {
  const name = { ios: sym.ios as any, android: sym.web as any, web: sym.web as any };
  if (!sym.slash) return <SymbolView name={name} tintColor={color} size={size} />;
  // Semnul „interzis”: paharul mic într-un cerc, tăiat de o linie pe diagonală.
  const ring = Math.max(1.5, size * 0.08);
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: ring, borderColor: color }} />
      <SymbolView name={name} tintColor={color} size={size * 0.58} />
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: size / 2 - ring / 2,
          width: size,
          height: ring,
          backgroundColor: color,
          transform: [{ rotate: '-45deg' }],
        }}
      />
    </View>
  );
}

/** Iconița unui obicei; dacă emoji-ul nu are o iconiță cu linie, îl arătăm ca emoji. */
export function HabitIcon({ icon, color, size = 24 }: { icon: string; color: string; size?: number }) {
  const sym = HABIT_SYMBOLS[icon];
  if (!sym) return <Text style={{ fontSize: size * 0.9, lineHeight: size }}>{icon}</Text>;
  return <LineIcon sym={sym} color={color} size={size} />;
}
