import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/src/components/AppText';
import { GradientBg } from '@/src/components/GradientBg';
import { LineIcon, UI_SYMBOLS } from '@/src/components/HabitIcon';
import { JourneyMap } from '@/src/components/JourneyMap';
import { LockinFluffy } from '@/src/components/LockinFluffy';
import { ScoreHero } from '@/src/components/ScoreHero';
import { getLockinStart, startLockin } from '@/src/database/lockin';
import { getAllCompletions } from '@/src/database/queries';
import { countFinished } from '@/src/database/reading';
import { getRoomState, type RoomState } from '@/src/database/room';
import { confirmDelete } from '@/src/lib/confirm';
import { getToday } from '@/src/lib/dates';
import {
  ROOM_ITEMS,
  LOCKIN_DAYS,
  STAMP_DAYS,
  WORLDS,
  accessoryFor,
  buildChallenge,
  dayIndex,
} from '@/src/lib/lockin';
import { useHabitStore } from '@/src/store/useHabitStore';
import { fonts, useAppTheme } from '@/src/theme';

const ZILE_SCURT = ['D', 'L', 'Ma', 'Mi', 'J', 'V', 'S'];
function weekdayShort(key: string) {
  const [y, m, d] = key.split('-').map(Number);
  return ZILE_SCURT[new Date(y, m - 1, d, 12).getDay()];
}

export default function LockinScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const today = getToday().dateKey;

  const habits = useHabitStore((s) => s.habits);
  const fetchHabits = useHabitStore((s) => s.fetchHabits);

  const [start, setStart] = useState<string | null | undefined>(undefined); // undefined = se încarcă
  const [completions, setCompletions] = useState<{ habit_id: number; completion_date: string }[]>([]);
  const [finishedBooks, setFinishedBooks] = useState(0);
  const [room, setRoom] = useState<RoomState>({ owned: [], reading: [], balance: 0, flowers: 0 });

  const load = useCallback(async () => {
    await fetchHabits();
    setStart(await getLockinStart(db));
    setCompletions(await getAllCompletions(db));
    setFinishedBooks(await countFinished(db));
    setRoom(await getRoomState(db));
  }, [db, fetchHabits]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const begin = async () => {
    await startLockin(db, today);
    await load();
  };
  const restart = () =>
    confirmDelete(
      'Reîncepi provocarea?',
      'Azi devine ziua 1. Bifele rămân în istoric, dar ștampilele, medaliile și lumea lui Fluffy pornesc de la zero.',
      begin,
    );
  const openToday = () => router.navigate('/' as any);

  const card = [styles.card, { backgroundColor: colors.glass, borderColor: colors.glassBorder }];
  const title = [styles.title, { color: colors.display, fontFamily: fonts.display }];
  const page = (children: React.ReactNode) => (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 130, paddingHorizontal: 20, gap: 14 }}>
        {children}
      </ScrollView>
    </View>
  );

  if (start === undefined) return page(null);

  /* ---------- Încă n-a început ---------- */
  if (start === null) {
    return page(
      <>
        <Text style={title}>90 de zile</Text>
        <View style={[card, { alignItems: 'center', gap: 10 }]}>
          <LockinFluffy size={170} finishedBooks={0} accessory={null} mood="ok" />
          <Text style={[styles.h2, { color: colors.text }]}>Aventura lui Fluffy</Text>
          <Text style={[styles.body, { color: colors.textSub, textAlign: 'center' }]}>
            90 de zile în care obiceiurile tale îi construiesc lui Fluffy o lume întreagă.{'\n'}
            Bifezi pe „Astăzi”, fiecare bifă = 1 punct.
          </Text>
          <View style={{ alignSelf: 'stretch', gap: 6, marginTop: 4 }}>
            {RULES.map((r) => (
              <Text key={r} style={[styles.small, { color: colors.text, lineHeight: 19 }]}>
                {r}
              </Text>
            ))}
          </View>
          <Pressable accessibilityRole="button" onPress={begin} style={[styles.bigBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 17 }}>Începe aventura de azi</Text>
          </Pressable>
        </View>
      </>,
    );
  }

  /* ---------- Calcule ---------- */
  const c = buildChallenge(start, today, habits, completions);
  const day = c.days[c.lastIdx];
  const library = WORLDS.find((w) => w.id === 'library');
  const libraryHabit = library ? habits.find((h) => library.icons.includes(h.icon)) : undefined;
  const week = c.weeks[Math.floor(c.lastIdx / 7)];
  const stampsWon = c.stamps.filter(Boolean).length;
  const { current: accessory, next: nextAccessory } = accessoryFor(stampsWon);
  const mood = day.good ? 'happy' : day.done > 0 ? 'ok' : 'sleepy';
  const wearing = [
    ...(accessory ? [`${accessory.name} (de la ștampile)`] : []),
  ];

  const left = day.target - day.done;
  const dayMessage =
    day.due === 0
      ? 'Azi n-ai niciun obicei programat. Zi liberă! 🌴'
      : day.done === 0
        ? 'Fluffy doarme… bifează primul obicei ca să-l trezești 😴'
        : left > 0
          ? `Încă ${left} ${left === 1 ? 'bifă' : 'bife'} și ziua e reușită 🔥`
          : day.done < day.due
            ? 'Zi reușită! Fluffy sare de bucurie 🎉'
            : 'Zi perfectă, toate bifate! ⭐';
  // O ștampilă câștigată în cele 10 zile de acum (sau chiar ieri, la final) → Fluffy se laudă.
  const freshStamp = STAMP_DAYS.findIndex((end, k) => c.stamps[k] && c.todayIdx >= end - 10 && c.todayIdx <= end);
  const special = c.finished || (freshStamp >= 0 && mood !== 'sleepy');
  const bubble = c.finished
    ? 'Am terminat cele 90 de zile împreună! 💖'
    : freshStamp >= 0 && mood !== 'sleepy'
      ? `Am primit ștampila zilei ${STAMP_DAYS[freshStamp]} pe hartă! ⭐${accessory && accessory.at === stampsWon ? ` Am primit și ${accessory.name}!` : ' O vezi la „Progres”.'}`
      : mood === 'happy'
      ? 'Yay! Azi am reușit! 🎉'
      : mood === 'ok'
        ? 'Hai, mai puțin și am reușit!'
        : 'Zzz… mă trezești cu o bifă?';

  return page(
    <>
      {/* Titlu, ziua și flăcările */}
      <View style={styles.titleRow}>
        <Text style={title}>90 de zile</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={[styles.pill, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
            <LineIcon sym={UI_SYMBOLS.fire} color={colors.display} size={20} />
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>{c.flames}</Text>
          </View>
        </View>
      </View>
      <Text style={[styles.body, { color: colors.textSub, marginTop: -10 }]}>
        {c.finished ? 'Provocare terminată 🏁' : `Ziua ${c.todayIdx + 1} din ${LOCKIN_DAYS}`} · {c.flames}{' '}
        {c.flames === 1 ? 'zi reușită' : 'zile reușite'} la rând
      </Text>

      {/* Ziua de azi: direct pe fundal, ca pe Astăzi */}
      <View>
        <Text style={{ color: colors.text, fontFamily: fonts.body, fontSize: 26 }}>{c.finished ? 'Ultima zi' : 'Astăzi'}</Text>
        <ScoreHero value={day.done} total={day.due} label="puncte bifate">
          <LockinFluffy size={150} finishedBooks={0} accessory={accessory?.id ?? null} mood={mood} />
        </ScoreHero>
        <View style={card}>
        <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
          <View style={{ height: 10, width: `${day.due ? (day.done / day.due) * 100 : 0}%`, backgroundColor: colors.bar, borderRadius: 5 }} />
          {day.due ? (
            <View style={[styles.targetMark, { left: `${(day.target / day.due) * 100}%`, backgroundColor: colors.text }]} />
          ) : null}
        </View>
        <Text style={[styles.body, { color: colors.text }]}>{special ? bubble : dayMessage}</Text>
        {wearing.length > 0 ? (
          <Text style={[styles.small, { color: colors.textSub }]}>Poartă: {wearing.join(' și ')}</Text>
        ) : null}
        {!c.finished ? (
          <Pressable accessibilityRole="button" onPress={openToday} style={[styles.smallBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 14 }}>✓ Bifează pe „Astăzi”</Text>
          </Pressable>
        ) : null}
        </View>
      </View>

      <JourneyMap
        c={c}
        title={c.finished ? 'Aventura de 90 de zile s-a terminat 🎉' : `Drumul de 90 de zile · ziua ${c.todayIdx + 1}`}
        hint={`${c.flames} ${c.flames === 1 ? 'zi reușită' : 'zile reușite'} la rând 🔥`}
        footer={
          <>
            <View style={styles.rowBetween}>
              <Text style={[styles.h2, { color: colors.text, fontSize: 18 }]}>Săptămâna {Math.floor(c.lastIdx / 7) + 1}</Text>
              <Text style={[styles.body, { color: colors.text, fontFamily: fonts.bold }]}>
                {week.pts} {week.pts === 1 ? 'bifă' : 'bife'}
              </Text>
            </View>
            <View style={styles.weekRow}>
              {week.days.map((d) => {
                const future = dayIndex(start, d.date) > c.lastIdx;
                const isToday = d.date === today;
                return (
                  <View
                    key={d.date}
                    style={[
                      styles.dayPill,
                      {
                        backgroundColor: isToday ? colors.tabActive : colors.card,
                        borderColor: isToday ? colors.display : colors.cardBorder,
                        opacity: future ? 0.45 : 1,
                      },
                    ]}>
                    <Text style={[styles.small, { color: colors.textSub }]}>{weekdayShort(d.date)}</Text>
                    <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 14 }}>{future ? '·' : d.done}</Text>
                    <Text style={{ fontSize: 10, height: 12 }}>{d.good ? '🔥' : ' '}</Text>
                  </View>
                );
              })}
            </View>
            <Text style={[styles.small, { color: colors.textSub }]}>
              {nextAccessory
                ? `⭐ Următorul accesoriu: ${nextAccessory.name}, la ${nextAccessory.at === 1 ? 'prima ștampilă' : `a ${nextAccessory.at}-a ștampilă`} de pe hartă.`
                : '⭐ Fluffy are toate accesoriile! 👑'}
            </Text>
                </>
        }
      />

      {/* Lumea lui Fluffy: rezumat; jocul întreg e pe pagina fiecărui obicei */}
      <View style={card}>
        <Text style={[styles.h2, { color: colors.text }]}>Lumea lui Fluffy</Text>
        <Text style={[styles.small, { color: colors.textSub }]}>Bifezi obiceiuri, strângi monede și cumperi lucruri pentru camera lui.</Text>
        {library ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={library.title}
            onPress={() => router.push('/library' as any)}
            style={[styles.worldRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <LineIcon sym={UI_SYMBOLS.library} color={colors.display} size={26} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.body, { color: colors.text, fontFamily: fonts.bold }]}>{library.title}</Text>
              <Text style={[styles.small, { color: colors.textSub }]}>
                {libraryHabit
                  ? `${finishedBooks} ${finishedBooks === 1 ? 'carte terminată' : 'cărți terminate'} · ${c.worlds.library.count} ${c.worlds.library.count === 1 ? 'zi' : 'zile'} de citit`
                  : `Adaugă un obicei cu ${library.icons[0]}`}
              </Text>
            </View>
            <Text style={{ color: colors.textSub, fontSize: 20 }}>›</Text>
          </Pressable>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Magazinul lui Fluffy"
          onPress={() => router.push('/shop' as any)}
          style={[styles.worldRow, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <LineIcon sym={UI_SYMBOLS.shop} color={colors.display} size={26} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.body, { color: colors.text, fontFamily: fonts.bold }]}>Magazinul lui Fluffy</Text>
            <Text style={[styles.small, { color: colors.textSub }]}>
              {room.owned.length} din {ROOM_ITEMS.length} lucruri în cameră · 🪙 {room.balance} monede
            </Text>
          </View>
          <Text style={{ color: colors.textSub, fontSize: 20 }}>›</Text>
        </Pressable>
      </View>

      {/* Regulile, pe scurt */}
      <View style={card}>
        <Text style={[styles.h2, { color: colors.text }]}>Cum se joacă</Text>
        {RULES.map((r) => (
          <Text key={r} style={[styles.small, { color: colors.text, lineHeight: 19 }]}>
            {r}
          </Text>
        ))}
      </View>

      <Pressable accessibilityRole="button" onPress={restart} style={{ alignSelf: 'center', padding: 10 }}>
        <Text style={[styles.small, { color: colors.textSub, textDecorationLine: 'underline' }]}>
          {c.finished ? 'Începe o nouă provocare' : 'Reîncepe provocarea'}
        </Text>
      </Pressable>
    </>,
  );
}

const RULES = [
  '✓ Fiecare bifă pe „Astăzi” = 1 punct și XP pentru nivelul lui Fluffy.',
  '🔥 Ziua e reușită când bifezi 80% din obiceiurile zilei.',
  '🪙 Fiecare obicei bifat aduce o monedă, o sesiune de citit încă 2, iar o carte terminată încă 10. Cu monedele Fluffy își cumpără din magazin lucruri pentru cameră.',
  '⭐ La fiecare 10 zile primești o ștampilă pe hartă, dacă ai 7 zile reușite din cele 10. Ștampilele îi aduc lui Fluffy accesorii: căciulița (prima), ochelarii (a 3-a) și coroana (a 6-a).',
  '🏅 La ziua 30, 60 și 90 te așteaptă câte o medalie.',
];

const styles = StyleSheet.create({
  title: { fontSize: 38, letterSpacing: 0.5 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, height: 38, borderRadius: 19, borderWidth: 1 },
  card: { borderRadius: 22, borderWidth: 1, padding: 16, gap: 10 },
  section: { fontSize: 22, marginTop: 6 },
  h2: { fontSize: 18 },
  body: { fontSize: 15, lineHeight: 22 },
  small: { fontSize: 13 },
  bigBtn: { marginTop: 10, alignSelf: 'stretch', height: 52, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  smallBtn: { alignSelf: 'flex-start', paddingHorizontal: 14, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  bigNum: { fontSize: 72, lineHeight: 80 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden', justifyContent: 'center' },
  targetMark: { position: 'absolute', width: 2, height: 10, opacity: 0.5 },
  weekRow: { flexDirection: 'row', gap: 5 },
  dayPill: { flex: 1, alignItems: 'center', paddingVertical: 3, borderRadius: 12, borderWidth: 1, gap: 1 },
  worldRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
});
