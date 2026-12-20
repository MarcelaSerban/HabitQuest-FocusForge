import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { Garden } from '@/src/components/Greenhouse';
import { HikeWorld } from '@/src/components/HikeWorld';
import { HouseWorld } from '@/src/components/HouseWorld';
import { SkyWorld } from '@/src/components/SkyWorld';
import { LibraryWorld } from '@/src/components/worlds';
import { getLockinStart } from '@/src/database/lockin';
import { getAllCompletions } from '@/src/database/queries';
import { countFinished } from '@/src/database/reading';
import { getToday } from '@/src/lib/dates';
import { WORLDS, buildChallenge, worldFor } from '@/src/lib/lockin';
import { useHabitStore, type Habit } from '@/src/store/useHabitStore';
import { fonts, useAppTheme } from '@/src/theme';

/**
 * Jocul lui Fluffy pentru un obicei (pe pagina obiceiului): sera pentru 💧, drumeția pentru 🏃 etc.
 * Nu arată nimic dacă iconița obiceiului nu are un joc.
 */
export function HabitWorld({ habit }: { habit: Habit }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useAppTheme();
  const habits = useHabitStore((s) => s.habits);
  const id = worldFor(habit.icon);

  const [start, setStart] = useState<string | null | undefined>(undefined);
  const [completions, setCompletions] = useState<{ habit_id: number; completion_date: string }[]>([]);
  const [finishedBooks, setFinishedBooks] = useState(0);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        setStart(await getLockinStart(db));
        setCompletions(await getAllCompletions(db));
        setFinishedBooks(await countFinished(db));
      })();
    }, [db]),
  );

  if (!id || start === undefined) return null;
  const world = WORLDS.find((w) => w.id === id)!;
  const card = [styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }];

  if (start === null) {
    return (
      <View style={card}>
        <Text style={[styles.h, { color: colors.text }]}>{world.title}</Text>
        <Text style={{ color: colors.textSub, fontSize: 13 }}>
          Pornește aventura de 90 de zile și obiceiul acesta va construi o parte din lumea lui Fluffy.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate('/lockin' as any)}
          style={[styles.btn, { backgroundColor: colors.accent }]}>
          <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 14 }}>🏁 Mergi la „90 zile”</Text>
        </Pressable>
      </View>
    );
  }

  const count = buildChallenge(start, getToday().dateKey, habits, completions).worlds[id].count;
  return (
    <View style={card}>
      <Text style={[styles.h, { color: colors.text }]}>{world.title}</Text>
      {id === 'garden' ? <Garden count={count} /> : null}
      {id === 'hike' ? <HikeWorld count={count} /> : null}
      {id === 'piggy' ? <HouseWorld /> : null}
      {id === 'sky' ? <SkyWorld count={count} /> : null}
      {id === 'library' ? (
        <LibraryWorld count={count} finishedBooks={finishedBooks} onOpen={() => router.push('/library' as any)} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  h: { fontSize: 18, fontFamily: fonts.bold },
  btn: { alignSelf: 'flex-start', paddingHorizontal: 14, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
