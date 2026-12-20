import { Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { GradientBg } from '@/src/components/GradientBg';
import { ReadingFluffy } from '@/src/components/ReadingFluffy';
import { completeReadingHabit } from '@/src/database/lockin';
import { awardReading, countFinished } from '@/src/database/reading';
import { BOOKMARK_THEMES, type BookmarkTheme, buildBookmarkHtml } from '@/src/lib/bookmarkHtml';
import { getToday } from '@/src/lib/dates';
import { XP_PER_BOOK, sessionXp } from '@/src/lib/game';
import { fonts, useAppTheme } from '@/src/theme';

type Book = { id: number; title: string; pages: number; pages_read: number; color: string; finished_at: string | null };
type Phase = 'idle' | 'running' | 'paused' | 'ask' | 'saved';

const DURATIONS = [15, 25, 45];
const mmss = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
type Finished = { title: string; color: string; finished_at: string };
type LogRow = { title: string; log_date: string; pages: number };

// Culoarea semnului se ține minte în browser (doar pe web; dacă nu merge, pornim de la roz).
const THEME_KEY = 'focusforge.bookmark.theme';
const readPref = (key: string) => {
  try {
    return Platform.OS === 'web' ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};
const writePref = (key: string, value: string) => {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(key, value);
  } catch {}
};

export default function ReadingScreen() {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [book, setBook] = useState<Book | null>(null);
  const [finishedBooks, setFinishedBooks] = useState(0);
  const [minutes, setMinutes] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [phase, setPhase] = useState<Phase>('idle');
  const [pageText, setPageText] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ xp: number; page: number; done: boolean; date: string } | null>(null);
  const [finishedList, setFinishedList] = useState<Finished[]>([]);
  const [startDate, setStartDate] = useState('');
  const [readingLog, setReadingLog] = useState<LogRow[]>([]);
  const [bmTheme, setBmTheme] = useState<BookmarkTheme>(() => {
    const saved = readPref(THEME_KEY);
    return saved && saved in BOOKMARK_THEMES ? (saved as BookmarkTheme) : 'roz';
  });
  const endAt = useRef(0);

  const load = useCallback(async () => {
    const b = await db.getFirstAsync<Book>(
      'SELECT id, title, pages, pages_read, color, finished_at FROM books WHERE id = ?',
      Number(id),
    );
    setBook(b ?? null);
    setFinishedBooks(await countFinished(db));
    setFinishedList(
      await db.getAllAsync<Finished>(
        'SELECT title, color, finished_at FROM books WHERE finished_at IS NOT NULL ORDER BY finished_at, id',
      ),
    );
    setReadingLog(
      await db.getAllAsync<LogRow>(
        // Un rând pentru fiecare sesiune de citit: ce carte, în ce zi și câte pagini în sesiunea aceea.
        `SELECT b.title AS title, l.log_date AS log_date, l.pages AS pages
           FROM reading_log l JOIN books b ON b.id = l.book_id
          ORDER BY l.log_date, l.id`,
      ),
    );
    const first = await db.getFirstAsync<{ d: string | null }>('SELECT MIN(created_at) AS d FROM books');
    setStartDate(first?.d ? first.d.slice(0, 10) : getToday().dateKey);
  }, [db, id]);

  useEffect(() => {
    load();
  }, [load]);

  const finishSession = useCallback(() => {
    setPhase('ask');
    setRemaining(0);
  }, []);

  // Cronometrul: calculăm din ora de final, ca să fie corect chiar dacă aplicația întârzie.
  useEffect(() => {
    if (phase !== 'running') return;
    const t = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) finishSession();
    }, 250);
    return () => clearInterval(t);
  }, [phase, finishSession]);

  useEffect(() => {
    if (phase === 'ask' && book) setPageText(String(book.pages_read));
  }, [phase, book]);

  const start = () => {
    endAt.current = Date.now() + remaining * 1000;
    setPhase('running');
  };
  const pause = () => setPhase('paused');
  const pickMinutes = (m: number) => {
    setMinutes(m);
    setRemaining(m * 60);
  };

  const save = async () => {
    if (!book) return;
    const page = parseInt(pageText, 10);
    if (!Number.isFinite(page) || page < 0) return setError('Scrie pagina la care ai rămas.');
    setError('');
    const clamped = Math.min(book.pages, page);
    const done = clamped >= book.pages;
    const date = getToday().dateKey;
    await db.runAsync(
      'UPDATE books SET pages_read = ?, finished_at = ? WHERE id = ?',
      clamped,
      done ? date : null,
      book.id,
    );
    const delta = clamped - book.pages_read;
    if (delta > 0) {
      await db.runAsync('INSERT INTO reading_log (book_id, log_date, pages) VALUES (?, ?, ?)', book.id, date, delta);
    }
    const xp = sessionXp(minutes) + (done && !book.finished_at ? XP_PER_BOOK : 0);
    await awardReading(db, xp);
    // O sesiune de citit bifează singură obiceiul de citit (📖) de azi.
    await completeReadingHabit(db, date);
    setResult({ xp, page: clamped, done, date });
    setPhase('saved');
    load();
  };

  const bookmarkText = () =>
    book && result ? `🔖 ${book.title} · pagina ${result.page} din ${book.pages} · ${result.date}` : '';

  const bookmarkHtml = (preview: boolean) =>
    book && result
      ? buildBookmarkHtml(
          {
            theme: bmTheme,
            startDate,
            finished: finishedList,
            log: readingLog,
            current: { title: book.title, done: result.done },
          },
          { preview },
        )
      : '';

  const changeTheme = (v: BookmarkTheme) => {
    setBmTheme(v);
    writePref(THEME_KEY, v);
  };

  const printBookmark = () => {
    if (!book || !result) return;
    if (Platform.OS !== 'web') {
      Share.share({ message: bookmarkText() });
      return;
    }
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(bookmarkHtml(false));
    w.document.close();
    w.focus();
    // Lăsăm emoji-urile și fonturile să se încarce înainte de printare.
    setTimeout(() => w.print(), 300);
  };

  if (!book) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <Stack.Screen
        options={{
          title: 'Sesiune de citit',
          headerStyle: { backgroundColor: colors.gradient[0] },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 28, color: colors.display },
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 16, alignItems: 'center' }}>
        <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18, textAlign: 'center' }}>{book.title}</Text>

        {/* Scena: Fluffy în fotoliu, cu cartea în brațe */}
        <View style={styles.scene}>
          <View style={styles.glow} />
          <View style={[styles.chairBack]} />
          <View style={[styles.chairArm, { left: 6 }]} />
          <View style={[styles.chairArm, { right: 6 }]} />
          <View style={styles.chairSeat} />
          <View style={{ position: 'absolute', bottom: 38 }}>
            <ReadingFluffy finished={finishedBooks} size={160} />
          </View>
          <View style={[styles.bookInHands, { backgroundColor: book.color }]}>
            <View style={styles.bookLine} />
            <View style={[styles.bookLine, { marginTop: 5 }]} />
          </View>
        </View>

        {phase !== 'ask' && phase !== 'saved' && (
          <>
            <Text style={{ color: colors.display, fontFamily: fonts.display, fontSize: 84, lineHeight: 92 }}>
              {mmss(remaining)}
            </Text>

            {phase === 'idle' && (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {DURATIONS.map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => pickMinutes(m)}
                    style={[
                      styles.chip,
                      { backgroundColor: minutes === m ? colors.accent : colors.glass, borderColor: colors.glassBorder },
                    ]}>
                    <Text style={{ color: minutes === m ? colors.onAccent : colors.text, fontFamily: fonts.bold }}>{m} min</Text>
                  </Pressable>
                ))}
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              {phase === 'running' ? (
                <Pressable onPress={pause} style={[styles.big, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>⏸ Pauză</Text>
                </Pressable>
              ) : (
                <Pressable onPress={start} style={[styles.big, { backgroundColor: colors.accent }]}>
                  <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>
                    {phase === 'paused' ? '▶ Continuă' : '▶ Start'}
                  </Text>
                </Pressable>
              )}
              {phase !== 'idle' && (
                <Pressable onPress={finishSession} style={[styles.big, { backgroundColor: colors.glass, borderWidth: 1, borderColor: colors.glassBorder }]}>
                  <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>Termină acum</Text>
                </Pressable>
              )}
            </View>
          </>
        )}

        {phase === 'ask' && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18 }}>Bravo! 🎉</Text>
            <Text style={{ color: colors.textSub }}>La ce pagină ai rămas? (cartea are {book.pages} pagini)</Text>
            <TextInput
              value={pageText}
              onChangeText={setPageText}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, fontFamily: fonts.body }]}
            />
            {!!error && <Text style={{ color: '#EF4444' }}>{error}</Text>}
            <Pressable onPress={save} style={[styles.big, { backgroundColor: colors.accent, alignSelf: 'stretch' }]}>
              <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>
                Salvează · +{sessionXp(minutes)} XP
              </Text>
            </Pressable>
          </View>
        )}

        {phase === 'saved' && result && (
          <>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18, textAlign: 'center' }}>
              +{result.xp} XP{result.done ? ' · carte terminată! 📚' : ''}
            </Text>

            {/* Semnul de carte: pe web, față + verso după model; pe telefon, varianta scurtă */}
            {Platform.OS === 'web' ? (
              <>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
                  {(Object.keys(BOOKMARK_THEMES) as BookmarkTheme[]).map((key) => {
                    const th = BOOKMARK_THEMES[key];
                    const on = key === bmTheme;
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => changeTheme(key)}
                        style={[styles.chip, { backgroundColor: th.bg, borderColor: on ? th.ink : 'transparent', borderWidth: 2 }]}>
                        <Text style={{ color: th.ink, fontFamily: fonts.bold, fontSize: 13 }}>{th.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {/* iframe-ul arată exact pagina care se printează */}
                <iframe
                  title="Semn de carte"
                  srcDoc={bookmarkHtml(true)}
                  style={{ width: 320, height: 500, border: 'none', background: 'transparent' }}
                />
              </>
            ) : (
              <View style={styles.bookmark}>
                <View style={[styles.bmBand, { backgroundColor: book.color }]}>
                  <View style={styles.bmHole} />
                </View>
                <Text style={styles.bmTitle} numberOfLines={3}>
                  {book.title}
                </Text>
                <Text style={styles.bmSmall}>Am rămas la pagina</Text>
                <Text style={styles.bmPage}>{result.page}</Text>
                <Text style={styles.bmSmall}>din {book.pages}</Text>
                <Text style={[styles.bmSmall, { marginTop: 8 }]}>{result.date}</Text>
              </View>
            )}

            <Pressable onPress={printBookmark} style={[styles.big, { backgroundColor: colors.accent }]}>
              <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>
                {Platform.OS === 'web' ? '🖨️ Tipărește semnul de carte' : '🔖 Trimite semnul de carte'}
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: 270, height: 250, alignItems: 'center', justifyContent: 'flex-end' },
  glow: {
    position: 'absolute',
    top: 10,
    width: 120,
    height: 60,
    borderRadius: 60,
    backgroundColor: 'rgba(255,255,255,0.35)',
    boxShadow: '0px 0px 60px 30px rgba(255,255,255,0.35)',
  },
  chairBack: { position: 'absolute', bottom: 40, width: 214, height: 200, borderRadius: 54, backgroundColor: '#E9A3BE' },
  chairArm: { position: 'absolute', bottom: 22, width: 50, height: 104, borderRadius: 26, backgroundColor: '#D987A8' },
  chairSeat: { position: 'absolute', bottom: 8, width: 236, height: 62, borderRadius: 28, backgroundColor: '#F2B8CE' },
  bookInHands: {
    position: 'absolute',
    bottom: 54,
    width: 92,
    height: 62,
    borderRadius: 6,
    padding: 10,
    borderWidth: 2,
    borderColor: 'rgba(0,0,0,0.22)',
    transform: [{ rotate: '-5deg' }],
  },
  bookLine: { height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.6)' },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 14, borderWidth: 1 },
  big: { height: 48, paddingHorizontal: 22, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  card: { alignSelf: 'stretch', borderRadius: 18, borderWidth: 1, padding: 16, gap: 10 },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 18 },
  bookmark: {
    width: 150,
    minHeight: 300,
    backgroundColor: '#FFFDF7',
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#3D2B26',
    overflow: 'hidden',
    alignItems: 'center',
    paddingBottom: 18,
  },
  bmBand: { height: 78, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'flex-end' },
  bmHole: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFDF7', borderWidth: 2, borderColor: '#3D2B26', marginBottom: 8 },
  bmTitle: { fontFamily: 'Oswald_300Light', fontSize: 22, color: '#3D2B26', textAlign: 'center', marginTop: 16, marginHorizontal: 10 },
  bmSmall: { fontSize: 13, color: '#6B5A52', marginTop: 6 },
  bmPage: { fontFamily: 'Oswald_300Light', fontSize: 52, color: '#3D2B26', lineHeight: 58, marginTop: 8 },
});
