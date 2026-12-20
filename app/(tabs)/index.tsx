import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Platform, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBg } from '@/src/components/GradientBg';
import { HabitIcon } from '@/src/components/HabitIcon';
import { HouseCard } from '@/src/components/HouseCard';
import { Pip } from '@/src/components/Pip';
import { getRoomState, type RoomState } from '@/src/database/room';
import { getHabitCompletionDates } from '@/src/database/queries';
import { xpNeeded } from '@/src/lib/game';
import { getToday } from '@/src/lib/dates';
import { computeStreaks } from '@/src/lib/streaks';
import { isDueOn } from '@/src/lib/schedule';
import { useHabitStore, type Habit } from '@/src/store/useHabitStore';
import { fonts, useAppTheme } from '@/src/theme';

const STREAK_MILESTONES = [3, 7, 14, 30, 60, 100];

export default function TodayScreen() {
  const { colors, toggle } = useAppTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const habits = useHabitStore((s) => s.habits);
  const completedIds = useHabitStore((s) => s.completedIds);
  const hero = useHabitStore((s) => s.hero);
  const fetchHabits = useHabitStore((s) => s.fetchHabits);
  const fetchCompletions = useHabitStore((s) => s.fetchCompletions);
  const fetchHero = useHabitStore((s) => s.fetchHero);
  const toggleCompletion = useHabitStore((s) => s.toggleCompletion);

  const { dateKey } = getToday();
  const db = useSQLiteContext();
  // Pe telefoane înguste cifrele mari se micșorează, ca „3/7” să încapă pe un rând lângă Fluffy.
  const { width } = useWindowDimensions();
  const numScale = width < 420 ? 0.72 : 1;
  const [streakMessage, setStreakMessage] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);

  useEffect(() => {
    if (!streakMessage) return;
    const t = setTimeout(() => setStreakMessage(null), 3500);
    return () => clearTimeout(t);
  }, [streakMessage]);

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
      fetchCompletions(dateKey);
      fetchHero();
      getRoomState(db).then(setRoom);
    }, [fetchHabits, fetchCompletions, fetchHero, dateKey, db]),
  );

  const dueHabits = habits.filter((h) => isDueOn(h, dateKey));
  const doneCount = dueHabits.filter((h) => completedIds.includes(h.id)).length;
  const total = dueHabits.length;
  const need = xpNeeded(hero.level);

  const onToggle = async (h: Habit) => {
    const willBeDone = !completedIds.includes(h.id);
    if (willBeDone && Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await toggleCompletion(h.id, dateKey);
    if (!willBeDone) return;
    const dates = await getHabitCompletionDates(db, h.id);
    const { current } = computeStreaks(h, dates, dateKey);
    if (STREAK_MILESTONES.includes(current)) {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setStreakMessage(`🔥 ${current} zile la rând la „${h.name}”!`);
    }
  };

  const header = (
    <View>
      <StatusBar style={colors.mode === 'dark' ? 'light' : 'dark'} />
      <View style={styles.titleRow}>
        <Text style={[styles.brand, { color: colors.display, fontFamily: fonts.display }]}>FocusForge</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable
          accessibilityRole="button"
          accessibilityLabel="Schimbă tema"
          onPress={toggle}
          style={[styles.themeBtn, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={{ fontSize: 16 }}>{colors.mode === 'dark' ? '🌙' : '☀️'}</Text>
        </Pressable>
        </View>
      </View>

      <Text style={[styles.today, { color: colors.text, fontFamily: fonts.body }]}>Astăzi</Text>

      <View style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text
            numberOfLines={1}
            style={[styles.bigNum, { color: colors.display, fontFamily: fonts.display, fontSize: 96 * numScale, lineHeight: 104 * numScale }]}>
            {doneCount}/<Text style={{ fontSize: 76 * numScale }}>{total}</Text>
          </Text>
          <Text style={[styles.sub, { color: colors.text, fontFamily: fonts.display }]}>obiceiuri bifate</Text>
        </View>
        <View style={styles.pipWrap}>
          <Pip done={doneCount} total={total} size={150} />
        </View>
      </View>

      <View style={[styles.levelCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
        <View style={styles.levelRow}>
          <Text style={[styles.levelText, { color: colors.text, fontFamily: fonts.body }]}>Nivel {hero.level}</Text>
          <Text style={[styles.levelText, { color: colors.text, fontFamily: fonts.body }]}>{hero.xp} / {need} XP</Text>
        </View>
        <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
          <View
            style={{ height: 12, width: `${Math.min(100, (hero.xp / need) * 100)}%`, backgroundColor: colors.bar, borderRadius: 6 }}
          />
        </View>
      </View>

      {room ? (
        <View style={{ marginTop: 12 }}>
          <HouseCard room={room} onPress={() => router.push('/shop' as any)} />
        </View>
      ) : null}

      {streakMessage ? (
        <View style={[styles.levelCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder, marginTop: 10 }]}>
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15, textAlign: 'center' }}>{streakMessage}</Text>
        </View>
      ) : null}

      <View style={styles.sectionRow}>
        <Text style={[styles.section, { color: colors.text, fontFamily: fonts.body }]}>Obiceiurile de azi</Text>
        <Text style={{ color: colors.textSub, fontFamily: fonts.body, fontSize: 15 }}>{todayLabel()}</Text>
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
        onPress={() => onToggle(h)}
        style={[styles.row, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View
          style={[
            styles.check,
            {
              borderColor: done ? colors.check : colors.checkBorder,
              backgroundColor: done ? colors.check : 'transparent',
            },
          ]}>
          {done ? <Text style={{ color: colors.onCheck, fontWeight: '800', fontSize: 14 }}>✓</Text> : null}
        </View>
        <HabitIcon icon={h.icon} color={h.color} size={22} />
        <Text
          key={done ? 'done' : 'todo'}
          style={[
            styles.name,
            { color: colors.text, fontFamily: fonts.body },
          ]}
          numberOfLines={1}>
          {h.name}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <FlatList
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 130, paddingHorizontal: 20, gap: 6 }}
        data={dueHabits}
        extraData={completedIds}
        keyExtractor={(h) => String(h.id)}
        renderItem={renderItem}
        ListHeaderComponent={<View style={{ marginBottom: 6 }}>{header}</View>}
        ListEmptyComponent={<Text style={{ color: colors.textSub, padding: 16 }}>Niciun obicei programat pentru azi.</Text>}
      />
    </View>
  );
}

const ZILE = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const LUNI = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** „Joi, 26 nov” — data de azi. */
function todayLabel() {
  const d = new Date();
  return `${ZILE[d.getDay()]}, ${d.getDate()} ${LUNI[d.getMonth()]}`;
}

const styles = StyleSheet.create({
  pipWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontSize: 38, letterSpacing: 0.5 },
  themeBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  today: { fontSize: 26, marginTop: 14 },
  hero: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 0, marginBottom: 16 },
  bigNum: { fontSize: 150, lineHeight: 160, letterSpacing: 2 },
  sub: { fontSize: 24, letterSpacing: 1, marginTop: -6 },
  levelCard: { borderRadius: 22, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 18, gap: 12 },
  levelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  levelText: { fontSize: 18 },
  track: { height: 12, borderRadius: 6, overflow: 'hidden' },
  sectionRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 22, marginBottom: 6 },
  section: { fontSize: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, height: 50, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1 },
  check: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { flex: 1, fontSize: 17 },
});
