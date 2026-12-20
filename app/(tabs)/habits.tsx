import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { frequencyText, useHabitStore, type Habit } from '@/src/store/useHabitStore';
import { HabitIcon } from '@/src/components/HabitIcon';
import { confirmDelete as askDelete } from '@/src/lib/confirm';
import { worldFor } from '@/src/lib/lockin';
import { useAppTheme } from '@/src/theme';

export default function HabitsScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const habits = useHabitStore((s) => s.habits);
  const fetchHabits = useHabitStore((s) => s.fetchHabits);
  const deleteHabit = useHabitStore((s) => s.deleteHabit);

  useFocusEffect(
    useCallback(() => {
      fetchHabits();
    }, [fetchHabits]),
  );

  const openForm = () => router.push('/habit-form');
  const openDetail = (h: Habit) =>
    worldFor(h.icon) === 'library'
      ? router.push('/library' as any)
      : router.push({ pathname: '/habit-detail', params: { id: String(h.id) } });

  // Confirmarea merge și în browser (window.confirm), și pe telefon (Alert).
  const confirmDelete = (h: Habit) =>
    askDelete('Ștergi obiceiul?', `„${h.name}” și tot istoricul lui vor fi șterse definitiv.`, () => deleteHabit(h.id));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={habits}
        keyExtractor={(h) => String(h.id)}
        contentContainerStyle={{ padding: 12, paddingTop: 12, paddingBottom: 110, gap: 10, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={{ fontSize: 56 }}>🦉</Text>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Niciun obicei încă</Text>
            <Text style={{ color: colors.textSub, textAlign: 'center' }}>
              Apasă „+ Adaugă un obicei” ca să-l adaugi pe primul.
            </Text>
          </View>
        }
        ListFooterComponent={
          (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Adaugă obicei"
              onPress={() => openForm()}
              style={[styles.addRow, { borderColor: colors.accent }]}>
              <Text style={{ color: colors.accent, fontSize: 24, lineHeight: 26, fontWeight: '600' }}>+</Text>
              <Text style={{ color: colors.accent, fontSize: 16, fontWeight: '700' }}>Adaugă un obicei</Text>
            </Pressable>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => openDetail(item)}
            style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.badge, { backgroundColor: item.color + '33', borderColor: item.color }]}>
              <HabitIcon icon={item.icon} color={item.color} size={24} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
              <View style={styles.freqRow}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={{ color: colors.textSub, fontSize: 13 }}>{frequencyText(item)}</Text>
              </View>
            </View>
            <Pressable
              hitSlop={10}
              accessibilityLabel={`Șterge ${item.name}`}
              onPress={() => confirmDelete(item)}
              style={styles.trash}>
              <Text style={{ fontSize: 20 }}>🗑️</Text>
            </Pressable>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1 },
  badge: { width: 46, height: 46, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '700' },
  freqRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  trash: { padding: 6 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 30, paddingTop: 60 },
  emptyTitle: { fontSize: 20, fontWeight: '800' },
  addRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 60, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed' },
});
