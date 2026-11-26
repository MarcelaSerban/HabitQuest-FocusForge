import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback } from 'react';
import { FlatList, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getToday } from '@/src/lib/dates';
import { XP_PER_COMPLETION, xpNeeded } from '@/src/lib/game';
import { isDueOn } from '@/src/lib/schedule';
import { useHabitStore, type Habit } from '@/src/store/useHabitStore';
import { useAppTheme } from '@/src/theme';

const HERO_DAY = require('../../assets/images/hero-day.png');
const HERO_NIGHT = require('../../assets/images/hero-night.png');

const STATS = [
  { key: 'str', label: 'STR', emoji: '💪', bg: '#FFF3DC', border: '#F5D58F' },
  { key: 'int', label: 'INT', emoji: '🧠', bg: '#EEE8FF', border: '#CFC2F5' },
  { key: 'vit', label: 'VIT', emoji: '❤️', bg: '#FFE8EE', border: '#F5BCCB' },
  { key: 'spi', label: 'SPI', emoji: '🌿', bg: '#E6F6E8', border: '#B5E0BC' },
] as const;

export default function TodayScreen() {
  const { colors, toggle } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const habits = useHabitStore((s) => s.habits);
  const completedIds = useHabitStore((s) => s.completedIds);
  const hero = useHabitStore((s) => s.hero);
  const fetchHabits = useHabitStore((s) => s.fetchHabits);
  const fetchCompletions = useHabitStore((s) => s.fetchCompletions);
  const fetchHero = useHabitStore((s) => s.fetchHero);
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion);

  const { dateKey } = getToday();

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
      fetchCompletions(dateKey);
      fetchHero();
    }, [fetchHabits, fetchCompletions, fetchHero, dateKey]),
  );

  const isDark = colors.mode === 'dark';
  // Doar obiceiurile scadente azi, filtrate din lista din store.
  const dueHabits = habits.filter((h) => isDueOn(h, dateKey));
  const doneCount = dueHabits.filter((h) => completedIds.includes(h.id)).length;
  const need = xpNeeded(hero.level);
  const heroW = width - 24;
  const heroH = heroW * 0.4;

  const header = (
    <View>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* Imaginea cu bufnița + titlul + comutatorul zi/noapte */}
      <View style={[styles.heroWrap, { width: heroW, height: heroH }]}>
        <Image
          source={isDark ? HERO_NIGHT : HERO_DAY}
          style={isDark ? { width: heroW, height: heroW * (780 / 941), marginTop: -heroW * 0.1 } : { width: heroW, height: heroH }}
          resizeMode="cover"
        />
        <View style={styles.heroTitle}>
          <Text style={[styles.brand, { color: isDark ? '#FFFFFF' : '#16205B' }]}>
            Focus<Text style={{ color: isDark ? '#22D3EE' : '#1E6FE8' }}>Forge</Text>
          </Text>
          <Text style={[styles.tagline, { color: isDark ? '#CFE3FF' : '#16205B' }]}>BUILD YOUR DISCIPLINE</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Schimbă tema zi / noapte"
          onPress={toggle}
          style={styles.themeBtn}>
          <Text style={{ fontSize: 22 }}>{isDark ? '🌙' : '☀️'}</Text>
        </Pressable>
      </View>

      {/* Nivel + XP */}
      <View style={styles.levelRow}>
        <View style={[styles.shield, { backgroundColor: isDark ? '#0B2A6B' : '#12306E', borderColor: '#F0B84B' }]}>
          <Text style={styles.shieldText}>Lv.{hero.level}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.xpText, { color: colors.accent }]}>
            {hero.xp} / {need} XP
          </Text>
          <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
            <View style={{ height: 14, width: `${Math.min(100, (hero.xp / need) * 100)}%`, backgroundColor: colors.bar, borderRadius: 7 }} />
          </View>
        </View>
      </View>

      {/* STR / INT / VIT / SPI */}
      <View style={styles.statsRow}>
        {STATS.map((s) => (
          <View key={s.key} style={[styles.stat, { backgroundColor: isDark ? colors.card : s.bg, borderColor: isDark ? colors.cardBorder : s.border }]}>
            <Text style={{ fontSize: 26 }}>{s.emoji}</Text>
            <View>
              <Text style={[styles.statLabel, { color: colors.textSub }]}>{s.label}</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{hero[s.key]}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Data de azi + contorul de progres */}
      <View style={styles.todayHeader}>
        <Text style={[styles.todayTitle, { color: colors.text }]}>{todayLabel()}</Text>
        <Text style={[styles.todayCount, { color: colors.accent }]}>
          {doneCount} of {dueHabits.length} habits completed today
        </Text>
      </View>
    </View>
  );

  const renderItem = ({ item: h }: { item: Habit }) => {
    const done = completedIds.includes(h.id);
    return (
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={`Bifează ${h.name}`}
        onPress={() => toggleCompletion(h.id, dateKey)}
        style={[styles.row, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View
          style={[
            styles.check,
            { borderColor: done ? colors.accent : colors.checkBorder, backgroundColor: done ? colors.accent : 'transparent' },
          ]}>
          {done ? <Text style={{ color: colors.onAccent, fontWeight: '800' }}>✓</Text> : null}
        </View>
        <View style={[styles.iconBubble, { backgroundColor: h.color + '33' }]}>
          <Text style={{ fontSize: 20 }}>{h.icon}</Text>
        </View>
        <Text
          key={done ? 'done' : 'todo'}
          style={[styles.name, { color: colors.text }, done ? { textDecorationLine: 'line-through', opacity: 0.55 } : null]}
          numberOfLines={1}>
          {h.name}
        </Text>
        <Text style={[styles.xp, { color: done ? colors.accent : colors.textSub }]}>+{XP_PER_COMPLETION} XP</Text>
      </Pressable>
    );
  };

  return (
    <FlatList
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, paddingHorizontal: 12 }}
      data={dueHabits}
      extraData={completedIds}
      keyExtractor={(h) => String(h.id)}
      renderItem={renderItem}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <Text style={{ color: colors.textSub, padding: 16 }}>Niciun obicei programat pentru azi.</Text>
      }
    />
  );
}

const ZILE = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const LUNI = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** „Joi, 12 nov” — data reală de azi, scrisă ca text. */
function todayLabel() {
  const d = new Date();
  return `${ZILE[d.getDay()]}, ${d.getDate()} ${LUNI[d.getMonth()]}`;
}

const styles = StyleSheet.create({
  heroWrap: { borderRadius: 28, overflow: 'hidden' },
  heroTitle: { position: 'absolute', top: 14, left: 16 },
  brand: { fontSize: 24, fontWeight: '900', fontStyle: 'italic' },
  tagline: { fontSize: 8, fontWeight: '700', letterSpacing: 2 },
  themeBtn: {
    position: 'absolute', top: 10, right: 10, width: 38, height: 38, borderRadius: 13,
    backgroundColor: '#FFFFFFCC', alignItems: 'center', justifyContent: 'center',
  },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 10 },
  shield: { width: 56, height: 60, borderRadius: 15, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  shieldText: { color: '#FFFFFF', fontWeight: '900', fontSize: 15 },
  xpText: { fontSize: 14, fontWeight: '700', textAlign: 'right', marginBottom: 6 },
  track: { height: 14, borderRadius: 7, overflow: 'hidden' },
  statsRow: { flexDirection: 'row', gap: 6, marginTop: 10 },
  stat: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 6, borderRadius: 14, borderWidth: 1.5,
  },
  statLabel: { fontSize: 11, fontWeight: '700' },
  statValue: { fontSize: 18, fontWeight: '900', lineHeight: 22 },
  todayHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, marginBottom: 6 },
  todayTitle: { fontSize: 22, fontWeight: '800' },
  todayCount: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, paddingHorizontal: 10, borderRadius: 16, borderWidth: 1, minHeight: 46, marginBottom: 6 },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  iconBubble: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 15, fontWeight: '600' },
  xp: { fontSize: 12, fontWeight: '700' },
});
