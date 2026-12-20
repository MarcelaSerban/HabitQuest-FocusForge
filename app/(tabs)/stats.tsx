import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getLockinStart } from '@/src/database/lockin';
import { getStatsSummary, type StatsSummary } from '@/src/database/queries';
import { toDateKey, weekdayOf } from '@/src/lib/dates';
import { GradientBg } from '@/src/components/GradientBg';
import { Text } from '@/src/components/AppText';
import { HabitIcon } from '@/src/components/HabitIcon';
import { fonts, useAppTheme } from '@/src/theme';

type HabitRow = {
  id: number;
  name: string;
  icon: string;
  color: string;
  frequency_type: 'every_day' | 'specific_weekdays';
  target_days: string;
  created_at: string;
};

type Day = { key: string; n: number; future: boolean; inRange: boolean; isToday: boolean };
type Series = { id: number; name: string; color: string; weeks: number[] };
const CHALLENGE_DAYS = 90;
const CHART_H = 170;

function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2, 12).getTime() - new Date(y1, m1 - 1, d1, 12).getTime()) / 86400000);
}

type Rate = { id: number; name: string; icon: string; color: string; due: number; done: number };

function addDays(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + n, 12));
}

function isDue(h: HabitRow, key: string): boolean {
  if (h.frequency_type === 'every_day') return true;
  try {
    return (JSON.parse(h.target_days) as number[]).includes(weekdayOf(key));
  } catch {
    return false;
  }
}

export default function StatsScreen() {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();
  const [rates, setRates] = useState<Rate[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [grid, setGrid] = useState<Day[][]>([]);
  const [series, setSeries] = useState<Series[]>([]);
  const [habitCount, setHabitCount] = useState(0);
  const [gridW, setGridW] = useState(0);
  const [chartW, setChartW] = useState(0);
  const [chartDays, setChartDays] = useState<string[]>([]);
  const [dayNo, setDayNo] = useState<number | null>(null);

  const load = useCallback(async () => {
    const habits = await db.getAllAsync<HabitRow>('SELECT * FROM habits ORDER BY id');
    const comps = await db.getAllAsync<{ habit_id: number; completion_date: string }>(
      'SELECT habit_id, completion_date FROM completions',
    );
    const doneSet = new Set(comps.map((c) => `${c.habit_id}|${c.completion_date}`));
    const today = toDateKey();

    // Rata de completare pentru fiecare obicei, de la crearea lui până azi.
    const r: Rate[] = habits.map((h) => {
      let due = 0;
      let done = 0;
      for (let k = h.created_at.slice(0, 10); k <= today; k = addDays(k, 1)) {
        if (!isDue(h, k)) continue;
        due++;
        if (doneSet.has(`${h.id}|${k}`)) done++;
      }
      return { id: h.id, name: h.name, icon: h.icon, color: h.color, due, done };
    });
    setRates(r);
    setTotal(comps.length);
    setSummary(await getStatsSummary(db, addDays(today, -29)));

    // Calendarul celor 90 de zile ale provocării (sau ultimele 90 de zile, dacă n-a pornit): o coloană pe săptămână.
    const start = await getLockinStart(db);
    const base = start ?? addDays(today, -(CHALLENGE_DAYS - 1));
    const offset = (weekdayOf(base) + 6) % 7;
    const firstMonday = addDays(base, -offset);
    const nWeeks = Math.ceil((offset + CHALLENGE_DAYS) / 7);
    const perDay = new Map<string, number>();
    comps.forEach((c) => perDay.set(c.completion_date, (perDay.get(c.completion_date) ?? 0) + 1));
    const cols: Day[][] = [];
    for (let w = 0; w < nWeeks; w++) {
      cols.push(Array.from({ length: 7 }, (_, d) => {
        const key = addDays(firstMonday, w * 7 + d);
        const idx = daysBetween(base, key);
        return { key, n: perDay.get(key) ?? 0, future: key > today, inRange: idx >= 0 && idx < CHALLENGE_DAYS, isToday: key === today };
      }));
    }
    setGrid(cols);
    setDayNo(start ? Math.min(daysBetween(start, today) + 1, CHALLENGE_DAYS) : null);
    setHabitCount(habits.length);
    // Graficul pornește din prima zi în care ai bifat sau ai creat un obicei; liniile cresc cu fiecare bifare, de la 0.
    const firstDay = [...habits.map((h) => h.created_at.slice(0, 10)), ...comps.map((c) => c.completion_date)].sort()[0] ?? today;
    const startDay = daysBetween(firstDay, today) > 119 ? addDays(today, -119) : firstDay;
    const nDays = Math.max(2, daysBetween(startDay, today) + 1);
    const dayKeys = Array.from({ length: nDays }, (_, i) => addDays(startDay, i));
    setChartDays(dayKeys);
    setSeries(habits.map((h) => {
      let run = [...doneSet].filter((k) => k.startsWith(`${h.id}|`) && k.slice(k.indexOf('|') + 1) < startDay).length;
      return {
        id: h.id,
        name: h.name,
        color: h.color,
        weeks: dayKeys.map((key) => {
          if (doneSet.has(`${h.id}|${key}`)) run++;
          return run;
        }),
      };
    }));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <ScrollView style={{ backgroundColor: 'transparent' }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 120 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.card, styles.big, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ fontFamily: fonts.display, fontSize: 52, lineHeight: 56, color: colors.display }}>{summary?.total ?? 0}</Text>
          <Text style={{ color: colors.textSub, fontSize: 12, textAlign: 'center' }}>obiceiuri bifate în total</Text>
        </View>
        <View style={[styles.card, styles.big, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ fontFamily: fonts.display, fontSize: 52, lineHeight: 56, color: colors.display }}>{summary?.score ?? 0}%</Text>
          <Text style={{ color: colors.textSub, fontSize: 12, textAlign: 'center' }}>
            scor de consecvență{'\n'}({summary?.activeDays ?? 0} din 30 de zile)
          </Text>
        </View>
      </View>
      {summary?.top && (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
          <Text style={{ color: colors.textSub, fontSize: 12 }}>Cel mai bifat obicei</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <HabitIcon icon={summary.top.icon} color={colors.display} size={22} />
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 18, flex: 1 }}>
              {summary.top.name} · {summary.top.n}×
            </Text>
          </View>
        </View>
      )}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={[styles.h, { color: colors.text }]}>Cele 90 de zile</Text>
          {dayNo !== null && <Text style={{ color: colors.display, fontFamily: fonts.bold, fontSize: 15 }}>Ziua {dayNo} din {CHALLENGE_DAYS}</Text>}
        </View>
        <Text style={{ color: colors.textSub, fontSize: 12, marginBottom: 8 }}>cu cât mai închis, cu atât ai bifat mai multe obiceiuri · ziua de azi are chenar</Text>
        <View onLayout={(e) => setGridW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', gap: 4 }}>
          {grid.map((col, ci) => {
            const size = gridW > 0 && grid.length > 0 ? (gridW - 4 * (grid.length - 1)) / grid.length : 0;
            return (
              <View key={ci} style={{ gap: 4 }}>
                {col.map((d) => (
                  <View
                    key={d.key}
                    style={{
                      width: size,
                      height: size,
                      borderRadius: 4,
                      borderWidth: d.isToday ? 2 : 0,
                      borderColor: colors.text,
                      backgroundColor: d.n > 0 && d.inRange && !d.future ? colors.accent : colors.barTrack,
                      opacity: !d.inRange ? 0.12 : d.future ? 0.3 : d.n > 0 ? 0.35 + 0.65 * Math.min(1, d.n / Math.max(1, habitCount)) : 0.7,
                    }}
                  />
                ))}
              </View>
            );
          })}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.h, { color: colors.text }]}>Obiceiuri, de la prima zi</Text>
        <Text style={{ color: colors.textSub, fontSize: 12, marginBottom: 8 }}>câte bifări a strâns fiecare obicei, zi cu zi</Text>
        <View onLayout={(e) => setChartW(e.nativeEvent.layout.width)} style={{ height: CHART_H + 24 }}>
          {chartW > 0 && series.length > 0 && series[0].weeks.length > 1 && (() => {
            const lines = series.map((sr) => ({ ...sr, weeks: [0, ...sr.weeks] }));
            const count = series[0].weeks.length + 1;
            const left = 22;
            const right = 86;
            const w = chartW - left - right;
            const xs = (i: number) => left + (i / (count - 1)) * w;
            const yMax = Math.max(3, ...lines.flatMap((sr) => sr.weeks));
            const every = Math.max(1, Math.ceil(count / 8));
            const step = Math.max(1, Math.ceil(yMax / 4));
            const ticks: number[] = [];
            for (let v = 0; v <= yMax; v += step) ticks.push(v);
            const ys = (n: number) => CHART_H - (n / yMax) * (CHART_H - 8) - 4;
            const off = (si: number) => (si - (lines.length - 1) / 2) * 2.6;
            return (
              <>
                {ticks.map((v) => (
                  <View key={v} style={{ position: 'absolute', left, right: 0, top: ys(v), height: 1, backgroundColor: colors.barTrack }}>
                    <Text style={{ position: 'absolute', left: -left, top: -8, width: left - 4, textAlign: 'right', color: colors.textSub, fontSize: 10 }}>{v}</Text>
                  </View>
                ))}
                {lines.map((sr, si) =>
                  sr.weeks.map((n, i) => {
                    if (i === 0) return null;
                    const th = 2;
                    const x1 = xs(i - 1), y1 = ys(sr.weeks[i - 1]) + off(si), x2 = xs(i), y2 = ys(n) + off(si);
                    const len = Math.hypot(x2 - x1, y2 - y1);
                    const ang = Math.atan2(y2 - y1, x2 - x1);
                    return (
                      <View
                        key={`${sr.id}-${i}`}
                        style={{
                          position: 'absolute',
                          left: (x1 + x2) / 2 - len / 2,
                          top: (y1 + y2) / 2 - th / 2,
                          width: len,
                          height: th,
                          borderRadius: th / 2,
                          backgroundColor: sr.color,
                          transform: [{ rotate: `${ang}rad` }],
                        }}
                      />
                    );
                  }),
                )}
                {lines.map((sr, si) =>
                  sr.weeks.map((n, i) => {
                    if (i !== sr.weeks.length - 1) return null;
                    const d = 6;
                    return <View key={`d-${sr.id}-${i}`} style={{ position: 'absolute', left: xs(i) - d / 2, top: ys(n) + off(si) - d / 2, width: d, height: d, borderRadius: d / 2, backgroundColor: sr.color }} />;
                  }),
                )}
                {(() => {
                  const sorted = lines
                    .map((sr, si) => ({ sr, y: ys(sr.weeks[sr.weeks.length - 1]) + off(si) }))
                    .sort((a, b) => a.y - b.y);
                  const placed: number[] = [];
                  sorted.forEach((it, k) => {
                    placed[k] = k === 0 ? it.y : Math.max(it.y, placed[k - 1] + 14);
                  });
                  return sorted.map((it, k) => (
                    <Text
                      key={`n-${it.sr.id}`}
                      numberOfLines={1}
                      style={{ position: 'absolute', left: xs(count - 1) + 8, width: right - 10, top: placed[k] - 8, color: it.sr.color, fontFamily: fonts.bold, fontSize: 11 }}>
                      {it.sr.name.split(/[ /:(]/)[0]} {it.sr.weeks[it.sr.weeks.length - 1]}
                    </Text>
                  ));
                })()}
                {Array.from({ length: count }, (_, i) =>
                  i % every === 0 ? (
                    <Text key={`x-${i}`} style={{ position: 'absolute', left: xs(i) - 18, width: 36, textAlign: 'center', top: CHART_H + 4, color: colors.textSub, fontSize: 10 }} numberOfLines={1}>
                      {i === 0 ? 'start' : `${chartDays[i - 1].slice(8, 10)}.${chartDays[i - 1].slice(5, 7)}`}
                    </Text>
                  ) : null,
                )}
              </>
            );
          })()}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 4 }}>
          {series.map((sr) => (
            <View key={sr.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: sr.color }} />
              <Text style={{ color: colors.text, fontSize: 12 }}>{sr.name}</Text>
            </View>
          ))}
        </View>
      </View>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
        <Text style={[styles.h, { color: colors.text }]}>Rata de completare</Text>
        <Text style={{ color: colors.textSub, fontSize: 12, marginBottom: 6 }}>{total} bifări în total</Text>
        {rates.length === 0 && <Text style={{ color: colors.textSub }}>Nu ai încă niciun obicei.</Text>}
        {rates.map((r) => {
          const pct = r.due === 0 ? 0 : Math.round((r.done / r.due) * 100);
          return (
            <View key={r.id} style={{ marginTop: 10 }}>
              <View style={styles.rateTop}>
                <HabitIcon icon={r.icon} color={r.color} size={18} />
                <Text style={{ color: colors.text, fontFamily: fonts.bold, flex: 1 }} numberOfLines={1}>
                  {r.name}
                </Text>
                <Text style={{ color: colors.textSub, fontFamily: fonts.bold }}>
                  {r.done}/{r.due} · {pct}%
                </Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
                <View style={{ width: `${pct}%`, height: '100%', backgroundColor: r.color, borderRadius: 6 }} />
              </View>
            </View>
          );
        })}
      </View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 14 },
  big: { flex: 1, alignItems: 'center', paddingVertical: 16 },
  h: { fontSize: 17, fontFamily: fonts.bold },
  rateTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 },
  track: { height: 12, borderRadius: 6, overflow: 'hidden' },
});
