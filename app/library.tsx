import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/src/components/AppText';
import { ReadingFluffy } from '@/src/components/ReadingFluffy';
import { ScoreHero } from '@/src/components/ScoreHero';
import { getOwnedReadingItems } from '@/src/database/room';
import { awardReading } from '@/src/database/reading';
import { getHero } from '@/src/database/queries';
import { getCoins } from '@/src/database/rewards';
import { XP_PER_BOOK, xpNeeded, type Hero } from '@/src/lib/game';
import { GradientBg } from '@/src/components/GradientBg';
import { getToday, toDateKey } from '@/src/lib/dates';
import { CASES, CASE_SIZES, CASE_STARTS, YEAR_GOAL, currentCaseFor, type CaseStyle, yearBooks } from '@/src/lib/bookcases';
import { confirmDelete } from '@/src/lib/confirm';
import { FLUFFY_ITEMS, READING_ITEMS, type ReadingItemId } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

type Book = {
  id: number;
  title: string;
  pages: number;
  pages_read: number;
  color: string;
  finished_at: string | null;
};

const BOOK_COLORS = ['#E8838F', '#F4A6C0', '#7FC8CE', '#5FA8B0', '#F2C879', '#9B8AD9', '#8CCB9B', '#E69A6B'];

/**
 * Bibliotecile lui Fluffy, desenate de noi (nu copiate după altă imagine).
 * Rafturi pline cu cărți albe; cele marcate 'c'/'k' se colorează, câte una pentru fiecare carte terminată.
 * Obiectele 'u:N' sunt premiile din colțul lui Fluffy: apar pe raft când le deblochezi.
 */
/** Înălțimi aproape egale, ca să arate ordonat. */
const NEAT_HEIGHTS = [94, 98, 90, 96, 92, 88];
/** Toate bibliotecile au aceeași înălțime și se termină la aceeași linie. */
const CASE_H = 360;
const PAPER = '#FBF9F4';
const EDGE = 'rgba(0,0,0,0.22)';

/** Plăcuța cu numele lui Fluffy, pusă pe fiecare bibliotecă. */
function Plaque({ color }: { color: string }) {
  return (
    <View style={{ alignSelf: 'center', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: '#FFFDF8', borderWidth: 1.5, borderColor: color, boxShadow: '0px 1px 2px rgba(0,0,0,0.15)' }}>
      <Text style={{ fontSize: 9, fontFamily: fonts.bold, color }}>🐾 Fluffy</Text>
    </View>
  );
}

/** Partea de sus a fiecărei biblioteci: acoperiș, cer cu lună sau turnuleț în trepte. */
function CaseTop({ cs, width }: { cs: CaseStyle; width: number }) {
  if (cs.shape === 'house') {
    // Acoperiș în două ape, cu horn și plăcuța lui Fluffy
    const roofH = Math.round(width * 0.5);
    const half = width / 2;
    return (
      <View style={{ height: roofH, flexShrink: 0, marginBottom: -1 }}>
        <View style={{ position: 'absolute', left: width * 0.66, top: roofH * 0.12, width: 12, height: roofH * 0.45, backgroundColor: cs.frame, borderRadius: 1 }}>
          <View style={{ position: 'absolute', top: -3, left: -2, width: 16, height: 4, borderRadius: 1, backgroundColor: cs.frame }} />
        </View>
        <View style={{ position: 'absolute', left: 0, bottom: 0, width: 0, height: 0, borderLeftWidth: half, borderRightWidth: half, borderBottomWidth: roofH, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: cs.frame }} />
        <View style={{ position: 'absolute', left: 8, bottom: 0, width: 0, height: 0, borderLeftWidth: half - 8, borderRightWidth: half - 8, borderBottomWidth: roofH - 10, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: cs.roof }} />
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 6 }}>
          <Plaque color={cs.ink} />
        </View>
      </View>
    );
  }
  if (cs.shape === 'moon') {
    // Bolta de sus e o fereastră spre cerul de noapte, cu lună și stele
    const skyH = Math.round(width * 0.72);
    const stars = [
      [0.22, 0.55], [0.35, 0.3], [0.62, 0.22], [0.78, 0.5], [0.5, 0.62], [0.28, 0.78], [0.72, 0.75],
    ];
    return (
      <View style={{ height: skyH, flexShrink: 0, backgroundColor: cs.roof, borderBottomWidth: 3, borderColor: cs.frame }}>
        {stars.map(([x, y], i) => (
          <View key={i} style={{ position: 'absolute', left: x * width - 1.5, top: y * skyH, width: i % 2 ? 2 : 3, height: i % 2 ? 2 : 3, borderRadius: 2, backgroundColor: '#FFF6C9' }} />
        ))}
        <Text style={{ position: 'absolute', left: width * 0.42, top: skyH * 0.2, fontSize: 18, lineHeight: 22 }}>🌙</Text>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 5 }}>
          <Plaque color={cs.ink} />
        </View>
      </View>
    );
  }
  return null;
}

const UNLOCKS = FLUFFY_ITEMS;

/** Un obiect câștigat (ceai, plantă, ochelari...). Până îl deblochezi, rămâne un loc gol cu „?”. */
function Prize({ index, owned }: { index: number; owned: number }) {
  const u = UNLOCKS[index];
  const on = owned >= u.at;
  if (on) {
    return <Text style={{ width: 24, fontSize: 19, lineHeight: 23, textAlign: 'center' }}>{u.icon}</Text>;
  }
  return (
    <View style={{ width: 22, height: 22, marginHorizontal: 1, borderRadius: 11, borderWidth: 1.5, borderStyle: 'dashed', borderColor: 'rgba(255,255,255,0.55)', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)', fontFamily: fonts.bold }}>?</Text>
    </View>
  );
}

function BookStack() {
  return (
    <View style={{ width: 18, alignItems: 'center', marginHorizontal: 1 }}>
      {[16, 18, 14, 17].map((w, j) => (
        <View key={j} style={{ width: w, height: 4, marginTop: 0.5, backgroundColor: PAPER, borderWidth: 0.5, borderColor: EDGE }} />
      ))}
    </View>
  );
}

function CaseView({
  cs,
  books,
  locked,
  owned,
  selectedId,
  onSelect,
  textColor,
}: {
  cs: CaseStyle;
  books: Book[];
  locked: boolean;
  owned: number;
  selectedId?: number;
  onSelect: (b: Book) => void;
  textColor: string;
}) {
  const [width, setWidth] = useState(0);
  let k = 0; // a câta carte colorabilă
  let n = 0; // a câta carte de pe raft
  const round = cs.shape === 'moon' ? 999 : 3;
  return (
    <View
      style={{ flex: 1, backgroundColor: cs.bg, borderRadius: 16, paddingHorizontal: 7, paddingTop: 10, paddingBottom: 10, overflow: 'hidden', boxShadow: '0px 4px 12px rgba(60,40,40,0.14)' }}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 14)}>
      {cs.shape === 'steps' && (
        // Scărița: plăcuța în stânga, iar în dreapta un turnuleț mai înalt, cu premiul cel mare deasupra
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 62 }}>
          <View style={{ flex: 1, paddingBottom: 8 }}>
            <Plaque color={cs.ink} />
          </View>
          <View style={{ width: '46%', height: 46, borderWidth: 4, borderBottomWidth: 0, borderColor: cs.frame, backgroundColor: cs.inner, borderTopLeftRadius: 3, borderTopRightRadius: 3, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 2 }}>
            <Prize index={cs.topPrize ?? 5} owned={owned} />
          </View>
        </View>
      )}
      {width > 0 && cs.shape === 'house' && <CaseTop cs={cs} width={width} />}
      <View
        style={{
          flex: 1,
          borderWidth: 5,
          borderColor: cs.frame,
          backgroundColor: cs.inner,
          borderRadius: 3,
          borderTopLeftRadius: cs.shape === 'house' ? 0 : round,
          borderTopRightRadius: cs.shape === 'house' || cs.shape === 'steps' ? 0 : round,
          overflow: 'hidden',
        }}>
        {width > 0 && cs.shape === 'moon' && <CaseTop cs={cs} width={width - 10} />}
        {cs.rows.map((row, r) => (
          <View
            key={r}
            style={{
              flexDirection: 'row',
              alignItems: 'flex-end',
              flex: 1,
              paddingHorizontal: 3,
              paddingTop: 4,
              gap: 1,
              borderBottomWidth: r < cs.rows.length - 1 ? 3 : 0,
              borderBottomColor: cs.frame,
            }}>
            {row.map((slot, c) => {
              if (slot.startsWith('u:')) return <Prize key={c} index={Number(slot.slice(2))} owned={owned} />;
              if (slot === 's') return <BookStack key={c} />;
              if (slot === '|') {
                return <View key={c} style={{ width: 3, alignSelf: 'stretch', marginTop: -4, marginHorizontal: 1, backgroundColor: cs.frame }} />;
              }
              if (slot !== 'c' && slot !== 'k' && slot !== 'w' && slot !== 'l') {
                return (
                  <Text key={c} style={{ width: 22, fontSize: 18, lineHeight: 22, textAlign: 'center' }}>
                    {slot}
                  </Text>
                );
              }
              const shape = n++;
              const colourable = slot === 'c' || slot === 'k';
              const bk = colourable && !locked ? books[k] : undefined;
              if (colourable) k++;
              const picked = !!bk && selectedId === bk.id;
              return (
                <Pressable
                  key={c}
                  disabled={!bk}
                  accessibilityLabel={bk ? bk.title : undefined}
                  onPress={() => bk && onSelect(bk)}
                  style={{
                    flex: 7,
                    minWidth: 8,
                    height: `${NEAT_HEIGHTS[(shape + r) % NEAT_HEIGHTS.length]}%`,
                    borderTopLeftRadius: 1.5,
                    borderTopRightRadius: 1.5,
                    borderWidth: picked ? 1.5 : 0.5,
                    borderColor: picked ? textColor : EDGE,
                    backgroundColor: bk ? bk.color : PAPER,
                    transform: slot === 'l' || slot === 'k' ? [{ rotate: '10deg' }, { translateX: -1 }] : undefined,
                  }}
                />
              );
            })}
          </View>
        ))}
      </View>
      {/* Picioare (căsuța), soclu (luna) */}
      {cs.shape === 'house' && (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 5 }}>
          <View style={{ width: 6, height: 7, backgroundColor: cs.frame, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
          <View style={{ width: 6, height: 7, backgroundColor: cs.frame, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 }} />
        </View>
      )}
      {cs.shape === 'moon' && <View style={{ height: 6, marginHorizontal: -3, borderRadius: 3, backgroundColor: cs.frame }} />}
      {locked && (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(120,130,130,0.4)' }]}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#FFF8F0', alignItems: 'center', justifyContent: 'center', boxShadow: '0px 2px 6px rgba(0,0,0,0.18)' }}>
            <Text style={{ fontSize: 20 }}>🔒</Text>
          </View>
        </View>
      )}
    </View>
  );
}

/** Obiectele din colțul lui Fluffy: le cumperi din magazin și apar pe rafturi. */

export default function LibraryScreen() {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [books, setBooks] = useState<Book[]>([]);
  const [hero, setHero] = useState<Hero | null>(null);
  const [coins, setCoins] = useState(0);
  const [selected, setSelected] = useState<Book | null>(null);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [pagesText, setPagesText] = useState('');
  const [color, setColor] = useState(BOOK_COLORS[0]);
  const [error, setError] = useState('');
  const [readDays, setReadDays] = useState<string[]>([]);
  const [readingItems, setReadingItems] = useState<ReadingItemId[]>([]);

  const load = useCallback(async () => {
    setBooks(
      await db.getAllAsync<Book>('SELECT id, title, pages, pages_read, color, finished_at FROM books ORDER BY id'),
    );
    setHero(await getHero(db));
    setReadingItems(await getOwnedReadingItems(db));
    const rows = await db.getAllAsync<{ completion_date: string }>(
      "SELECT DISTINCT c.completion_date FROM completions c JOIN habits h ON h.id = c.habit_id WHERE h.icon = '📖'",
    );
    setReadDays(rows.map((r) => r.completion_date));
    setCoins((await getCoins(db)).balance);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const addBook = async () => {
    const pages = parseInt(pagesText, 10);
    if (!title.trim()) return setError('Scrie titlul cărții.');
    if (!Number.isFinite(pages) || pages <= 0) return setError('Scrie numărul de pagini (un număr mai mare ca 0).');
    setError('');
    await db.runAsync('INSERT INTO books (title, pages, color) VALUES (?, ?, ?)', title.trim(), pages, color);
    setTitle('');
    setPagesText('');
    setAdding(false);
    load();
  };

  const addPages = async (b: Book, n: number) => {
    const next = Math.min(b.pages, b.pages_read + n);
    const done = next >= b.pages;
    await db.runAsync(
      'UPDATE books SET pages_read = ?, finished_at = ? WHERE id = ?',
      next,
      done ? getToday().dateKey : null,
      b.id,
    );
    if (next > b.pages_read) {
      await db.runAsync('INSERT INTO reading_log (book_id, log_date, pages) VALUES (?, ?, ?)', b.id, getToday().dateKey, next - b.pages_read);
    }
    if (done) await awardReading(db, XP_PER_BOOK); // bonus pentru o carte terminată
    load();
  };

  const removeBook = (b: Book) =>
    confirmDelete('Ștergi cartea?', `„${b.title}” va fi ștearsă din bibliotecă.`, async () => {
      await db.runAsync('DELETE FROM books WHERE id = ?', b.id);
      setSelected(null);
      load();
    });

  const finished = books.filter((b) => b.finished_at);
  const reading = books.filter((b) => !b.finished_at);
  // Provocarea anului: 52 de cărți în 3 biblioteci (18 + 17 + 17), deblocate pe rând; în ianuarie începe de la zero.
  const year = getToday().dateKey.slice(0, 4);
  const inOrder = yearBooks(finished, year);
  const currentCase = currentCaseFor(inOrder.length);
  const inCurrent = Math.min(CASE_SIZES[currentCase], inOrder.length - CASE_STARTS[currentCase]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 60, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Înapoi" onPress={() => router.back()} hitSlop={10}>
            <Text style={{ color: colors.text, fontSize: 30 }}>←</Text>
          </Pressable>
          <Text style={{ color: colors.display, fontFamily: fonts.display, fontSize: 38, letterSpacing: 0.5 }}>Biblioteca</Text>
        </View>
        {/* Raftul de lectură: fiecare carte terminată colorează o carte numerotată */}
        <View style={styles.scene}>
          <View>
            <ScoreHero value={inCurrent} total={CASE_SIZES[currentCase]} label="cărți citite">
              <ReadingFluffy finished={finished.length} size={150} />
              {readingItems.length > 0 && (
                <Text style={{ position: 'absolute', right: 0, bottom: 0, fontSize: 24 }}>
                  {READING_ITEMS.filter((it) => readingItems.includes(it.id)).map((it) => it.icon).join('')}
                </Text>
              )}
            </ScoreHero>
          </View>
          <View style={{ borderRadius: 22, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 18, gap: 10, backgroundColor: colors.glass, borderColor: colors.glassBorder }}>
            <View style={styles.titleRow}>
              <Text style={{ color: colors.text, fontSize: 18 }}>Nivel {hero?.level ?? 1}</Text>
              <Text style={{ color: colors.text, fontSize: 18 }}>
                {hero?.xp ?? 0} / {xpNeeded(hero?.level ?? 1)} XP
              </Text>
            </View>
            <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
              <View
                style={{
                  width: `${Math.min(100, ((hero?.xp ?? 0) / xpNeeded(hero?.level ?? 1)) * 100)}%`,
                  height: '100%',
                  backgroundColor: colors.bar,
                  borderRadius: 6,
                }}
              />
            </View>
            <Text style={{ color: colors.textSub, fontSize: 14 }}>
              Provocarea {year}: {inOrder.length} / {YEAR_GOAL} cărți
            </Text>
          </View>
          {/* Cele 3 biblioteci, una lângă alta, la fel de înalte; următoarea se deblochează când o umpli pe cea curentă */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingHorizontal: 8 }}>
            {CASES.map((cs, ci) => {
              const locked = ci > currentCase;
              const size = CASE_SIZES[ci];
              const start = CASE_STARTS[ci];
              const count = Math.max(0, Math.min(size, inOrder.length - start));
              return (
                <View key={cs.name} style={{ flex: 1, minWidth: 0, gap: 4 }}>
                  <View style={{ height: CASE_H }}>
                    <CaseView
                      cs={cs}
                      books={inOrder.slice(start, start + size)}
                      locked={locked}
                      owned={finished.length}
                      selectedId={selected?.id}
                      onSelect={setSelected}
                      textColor={colors.text}
                    />
                  </View>
                  <Text style={{ textAlign: 'center', color: colors.text, fontSize: 12, fontFamily: fonts.bold }}>Biblioteca {cs.name}</Text>
                  <Text style={{ textAlign: 'center', color: colors.textSub, fontSize: 11 }}>
                    {locked ? `🔒 la ${start} cărți` : count >= size ? '✓ plină' : `în lucru · ${count}/${size}`}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        <Text style={{ color: colors.textSub, textAlign: 'center', fontSize: 14 }}>
          {selected
            ? `„${selected.title}” · ${selected.pages} pagini · terminată ${selected.finished_at}`
            : finished.length === 0
              ? 'Cărțile terminate apar aici, pe raft.'
              : `${finished.length} ${finished.length === 1 ? 'carte terminată' : 'cărți terminate'}. Apasă pe o carte ca să vezi titlul.`}
        </Text>

        {/* În curs de citit */}
        <View style={styles.titleRow}>
          <Text style={{ color: colors.text, fontSize: 22 }}>Citesc acum</Text>
          <Pressable
            accessibilityLabel="Adaugă carte"
            onPress={() => setAdding((v) => !v)}
            style={[styles.addBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontSize: 22, lineHeight: 24 }}>{adding ? '×' : '+'}</Text>
          </Pressable>
        </View>

        {adding && (
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="Titlul cărții"
              placeholderTextColor={colors.textSub}
              style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, fontFamily: fonts.body }]}
            />
            <TextInput
              value={pagesText}
              onChangeText={setPagesText}
              placeholder="Număr de pagini"
              placeholderTextColor={colors.textSub}
              keyboardType="number-pad"
              style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, fontFamily: fonts.body }]}
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {BOOK_COLORS.map((c) => (
                <Pressable
                  key={c}
                  accessibilityLabel={`Culoare ${c}`}
                  onPress={() => setColor(c)}
                  style={[styles.colorDot, { backgroundColor: c, borderColor: color === c ? colors.text : 'transparent' }]}
                />
              ))}
            </View>
            {!!error && <Text style={{ color: '#EF4444' }}>{error}</Text>}
            <Pressable onPress={addBook} style={[styles.save, { backgroundColor: colors.accent }]}>
              <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>Adaugă cartea</Text>
            </Pressable>
          </View>
        )}

        {reading.length === 0 && !adding && (
          <Text style={{ color: colors.textSub }}>Nicio carte în curs. Apasă + ca să adaugi una.</Text>
        )}

        {reading.map((b) => {
          const pct = Math.round((b.pages_read / b.pages) * 100);
          return (
            <View key={b.id} style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
              <View style={styles.titleRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                  <View style={{ width: 14, height: 38, borderRadius: 3, backgroundColor: b.color }} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }} numberOfLines={1}>
                      {b.title}
                    </Text>
                    <Text style={{ color: colors.textSub, fontSize: 13 }}>
                      {b.pages_read} / {b.pages} pagini · {pct}%
                    </Text>
                  </View>
                </View>
                <Pressable hitSlop={10} accessibilityLabel={`Șterge ${b.title}`} onPress={() => removeBook(b)}>
                  <Text style={{ fontSize: 18 }}>🗑️</Text>
                </Pressable>
              </View>
              <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
                <View style={{ width: `${pct}%`, height: '100%', backgroundColor: b.color, borderRadius: 6 }} />
              </View>
              <Pressable
                onPress={() => router.push({ pathname: '/reading', params: { id: String(b.id) } } as any)}
                style={[styles.save, { backgroundColor: colors.accent }]}>
                <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 15 }}>▶ Citește 25 min cu Fluffy</Text>
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {[10, 25, 50].map((n) => (
                  <Pressable
                    key={n}
                    onPress={() => addPages(b, n)}
                    style={[styles.chip, { backgroundColor: colors.tabActive, borderColor: colors.cardBorder }]}>
                    <Text style={{ color: colors.text, fontFamily: fonts.bold }}>+{n} pag.</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          );
        })}

        {/* Zilele de citit: un pătrățel pe zi, umplut când ai citit */}
        <View style={[styles.card, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18 }}>Zilele de citit</Text>
            <Text style={{ color: colors.textSub, fontSize: 13 }}>ultimele 5 săptămâni · {readDays.length} în total</Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
              <Text key={i} style={{ flex: 1, textAlign: 'center', color: colors.textSub, fontSize: 12 }}>
                {d}
              </Text>
            ))}
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {Array.from({ length: 35 }, (_, i) => {
              const today = new Date();
              const mondayOffset = (today.getDay() + 6) % 7;
              const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - mondayOffset - 28 + i);
              const key = toDateKey(day);
              const done = readDays.includes(key);
              const future = key > toDateKey(today);
              return (
                <View
                  key={key}
                  style={{
                    width: '12.4%',
                    aspectRatio: 1,
                    borderRadius: 8,
                    borderWidth: 1,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: future ? 0.4 : 1,
                    backgroundColor: done ? colors.accent : colors.card,
                    borderColor: done ? colors.accent : colors.cardBorder,
                  }}>
                  <Text style={{ color: done ? colors.onAccent : colors.textSub, fontSize: 12, fontFamily: done ? fonts.bold : fonts.body }}>
                    {day.getDate()}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Monedele de citit și magazinul */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Magazinul tău"
          onPress={() => router.push('/rewards' as any)}
          style={[styles.heroCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={{ fontSize: 30 }}>🪙</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>{coins} monede</Text>
            <Text style={{ color: colors.textSub, fontSize: 13 }}>Citești, câștigi monede și îți iei recompense.</Text>
          </View>
          <Text style={{ color: colors.textSub, fontSize: 20 }}>›</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heroCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, borderWidth: 1 },
  scene: { borderRadius: 24, overflow: 'hidden', paddingBottom: 14, gap: 10 },
  shelf: { marginHorizontal: 12, borderRadius: 18, borderWidth: 1, padding: 10 },
  shelfRow: { flexDirection: 'row', alignItems: 'flex-end', gap: 6, minHeight: 82 },
  slot: { flex: 1, borderRadius: 4, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', gap: 2 },
  slotBand: { width: '55%', height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.7)' },
  step: { position: 'absolute', height: 22, borderRadius: 5, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepBand: { width: '60%', height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.7)' },
  cloud: { position: 'absolute', borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.75)' },
  book: { borderRadius: 5, borderWidth: 1.5, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, marginTop: -1 },
  bookBand: { width: 4, height: '70%', borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.6)' },
  bookPages: { position: 'absolute', right: 0, top: 3, bottom: 3, width: 10, borderRadius: 3, backgroundColor: 'rgba(255,253,247,0.85)' },
  cliff: { width: 150, height: 14, borderRadius: 7, marginTop: 2, opacity: 0.6 },
  plank: { height: 10, borderRadius: 3, marginBottom: 10 },
  spine: { borderRadius: 3, borderWidth: 1.5, paddingTop: 12, alignItems: 'center' },
  stripe: { width: '70%', height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.55)' },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  addBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 3 },
  save: { height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  track: { height: 12, borderRadius: 6, overflow: 'hidden' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
});
