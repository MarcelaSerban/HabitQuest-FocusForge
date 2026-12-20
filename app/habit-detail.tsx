import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HabitWorld } from '@/src/components/HabitWorld';
import { getHabitCompletionDates } from '@/src/database/queries';
import { getToday } from '@/src/lib/dates';
import { computeStreaks } from '@/src/lib/streaks';
import { frequencyText, useHabitStore } from '@/src/store/useHabitStore';
import { HabitIcon } from '@/src/components/HabitIcon';
import { useAppTheme } from '@/src/theme';

const ZILE = ['Duminică', 'Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă'];
const LUNI = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** „2026-11-26” -> „Joi, 26 nov 2026” */
function prettyDate(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  const weekday = new Date(y, m - 1, d, 12).getDay();
  return `${ZILE[weekday]}, ${d} ${LUNI[m - 1]} ${y}`;
}

export default function HabitDetailScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const habitId = Number(id);

  const habits = useHabitStore((s) => s.habits);
  const loaded = useHabitStore((s) => s.loaded);
  const fetchHabits = useHabitStore((s) => s.fetchHabits);
  const habit = habits.find((h) => h.id === habitId);

  const [dates, setDates] = useState<string[]>([]);

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
      getHabitCompletionDates(db, habitId).then(setDates);
    }, [db, habitId, fetchHabits]),
  );

  // Dacă obiceiul a fost șters (din formular), ne întoarcem.
  useEffect(() => {
    if (loaded && !habit) router.back();
  }, [loaded, habit, router]);

  if (!habit) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  const { current, best } = computeStreaks(habit, dates, getToday().dateKey);

  const header = (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Înapoi" onPress={() => router.back()} hitSlop={10}>
          <Text style={{ color: colors.text, fontSize: 28 }}>←</Text>
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>Detalii obicei</Text>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={[styles.badge, { backgroundColor: habit.color + '33', borderColor: habit.color }]}>
          <HabitIcon icon={habit.icon} color={habit.color} size={30} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: colors.text }]}>{habit.name}</Text>
          <Text style={{ color: colors.textSub, marginTop: 2 }}>{frequencyText(habit)}</Text>
        </View>
      </View>

      <View style={styles.streakRow}>
        <View style={[styles.streakBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.streakLabel, { color: colors.textSub }]}>Zile la rând acum</Text>
          <Text style={[styles.streakValue, { color: colors.accent }]}>🔥 {current}</Text>
        </View>
        <View style={[styles.streakBox, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={[styles.streakLabel, { color: colors.textSub }]}>Cel mai lung șir</Text>
          <Text style={[styles.streakValue, { color: colors.text }]}>🏆 {best}</Text>
        </View>
      </View>

      <HabitWorld habit={habit} />

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/habit-form', params: { id: String(habit.id) } })}
        style={[styles.editBtn, { backgroundColor: colors.accent }]}>
        <Text style={{ color: colors.onAccent, fontWeight: '800', fontSize: 16 }}>Editează</Text>
      </Pressable>

      <Text style={[styles.section, { color: colors.text }]}>
        Istoric ({dates.length} {dates.length === 1 ? 'bifare' : 'bifări'})
      </Text>
    </View>
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <FlatList
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 40, gap: 6 }}
        data={dates}
        keyExtractor={(d) => d}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <Text style={{ color: colors.textSub, paddingVertical: 12 }}>Nicio bifare încă.</Text>
        }
        renderItem={({ item }) => (
          <View style={[styles.historyRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={{ color: colors.accent, fontWeight: '800' }}>✓</Text>
            <Text style={{ color: colors.text, fontSize: 15 }}>{prettyDate(item)}</Text>
          </View>
        )}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 18, borderWidth: 1 },
  badge: { width: 56, height: 56, borderRadius: 16, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 20, fontWeight: '800' },
  streakRow: { flexDirection: 'row', gap: 12 },
  streakBox: { flex: 1, padding: 14, borderRadius: 18, borderWidth: 1, gap: 4 },
  streakLabel: { fontSize: 13, fontWeight: '700' },
  streakValue: { fontSize: 30, fontWeight: '900' },
  editBtn: { height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  section: { fontSize: 18, fontWeight: '800', marginTop: 6 },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
});
