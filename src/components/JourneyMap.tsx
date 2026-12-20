import { useMemo, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { Box, Tri } from '@/src/components/worlds';
import { LOCKIN_DAYS, MEDALS, STAMP_DAYS, type buildChallenge } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

type Challenge = ReturnType<typeof buildChallenge>;

const STAMP_COLOR = '#D9668A';
const X_COLOR = '#D9534F';
const PANELS = 5;
const RATIO = 0.62; // înălțimea hărții raportată la lățime
const WAVES = 2.5;
const SAMPLES = 240;
const FOLD = 0.08; // cât din înălțime urcă și coboară marginea la un pliu

/** Cele trei ținuturi, ca pe harta mare: pădure, dealuri, castel (tente peste hârtie). */
const TINTS = [
  'rgba(123,191,138,0.26)',
  'rgba(123,191,138,0.26)',
  'rgba(232,190,120,0.28)',
  'rgba(170,150,215,0.26)',
  'rgba(170,150,215,0.26)',
];

/** Drumul șerpuiește de la stânga-jos la dreapta-sus: x și y sunt fracții din lățimea și înălțimea hărții. */
function routePoints(w: number, h: number) {
  const pts: { x: number; y: number }[] = [];
  for (let k = 0; k <= SAMPLES; k++) {
    const t = k / SAMPLES;
    pts.push({
      x: (0.07 + 0.86 * t) * w,
      y: (0.5 - 0.24 * Math.sin(t * Math.PI * 2 * WAVES - Math.PI / 2)) * h,
    });
  }
  return pts;
}

/** Câte un punct pe drum pentru fiecare zi, la distanțe egale pe lungimea drumului. */
function dayPositions(w: number, h: number) {
  const pts = routePoints(w, h);
  const seg: number[] = [];
  let total = 0;
  for (let k = 0; k < pts.length - 1; k++) {
    const len = Math.hypot(pts[k + 1].x - pts[k].x, pts[k + 1].y - pts[k].y);
    seg.push(len);
    total += len;
  }
  return Array.from({ length: LOCKIN_DAYS }, (_, i) => {
    let d = (i / (LOCKIN_DAYS - 1)) * total;
    let k = 0;
    while (k < seg.length - 1 && d > seg[k]) {
      d -= seg[k];
      k++;
    }
    const t = seg[k] ? d / seg[k] : 0;
    return { x: pts[k].x + (pts[k + 1].x - pts[k].x) * t, y: pts[k].y + (pts[k + 1].y - pts[k].y) * t };
  });
}

/**
 * Harta pliată a celor 90 de zile: drumul punctat are câte un punct pe zi, Fluffy e pin-ul zilei de azi,
 * ștampilele și medaliile sunt popasuri, iar „X” marchează ziua 90. Apăsarea duce la fila „90 zile”.
 */
export function JourneyMap({
  c,
  title,
  hint,
  onPress,
  footer,
}: {
  c: Challenge | null;
  title: string;
  hint: string;
  onPress?: () => void;
  footer?: ReactNode;
}) {
  const { colors } = useAppTheme();
  const [w, setW] = useState(0);
  const isDark = colors.mode === 'dark';

  const h = w * RATIO;
  const pw = w / PANELS;
  // Fâșiile se înclină alternativ (+/−), deci marginile de sus și de jos fac zig-zag, ca la o hartă pliată.
  const tilt = Math.atan((FOLD * h) / pw);
  const tanA = Math.tan(tilt);
  const panelH = h - FOLD * h;
  const sign = (i: number) => (i % 2 === 0 ? 1 : -1);
  const offAt = (x: number) => {
    const i = Math.min(PANELS - 1, Math.max(0, Math.floor(x / pw)));
    return sign(i) * tanA * (x - (i + 0.5) * pw);
  };
  const topAt = (x: number) => h / 2 - panelH / 2 + offAt(x);
  const botAt = (x: number) => h / 2 + panelH / 2 + offAt(x);
  const pos = useMemo(() => (w > 0 ? dayPositions(w, h) : []), [w, h]);

  const line = colors.text;
  const paper = isDark ? ['rgba(255,255,255,0.10)', 'rgba(255,255,255,0.05)'] : ['#FFFDF6', '#F8F1E2'];

  const here = c ? Math.max(0, Math.min(LOCKIN_DAYS - 1, c.finished ? LOCKIN_DAYS - 1 : c.todayIdx)) : 0;
  const stampAt = (i: number) => STAMP_DAYS.indexOf(i + 1);
  const medalAt = (i: number) => MEDALS.findIndex((m) => m.day === i + 1);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Harta celor 90 de zile"
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>{title}</Text>
          <Text style={{ color: colors.textSub, fontFamily: fonts.body, fontSize: 13 }}>{hint}</Text>
        </View>
        <Text style={{ color: colors.textSub, fontSize: 20 }}>›</Text>
      </View>

      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: w > 0 ? h : 160 }}>
        {w > 0 ? (
          <>
            {/* Hârtia: cinci fâșii înclinate care se frâng la fiecare pliu */}
            {Array.from({ length: PANELS }, (_, i) => (
              <View
                key={i}
                style={{
                  position: 'absolute',
                  left: i * pw,
                  top: h / 2 - panelH / 2,
                  width: pw + 1,
                  height: panelH,
                  backgroundColor: paper[i % 2],
                  borderWidth: 2,
                  borderColor: line,
                  borderTopLeftRadius: i === 0 ? 8 : 0,
                  borderBottomLeftRadius: i === 0 ? 8 : 0,
                  borderTopRightRadius: i === PANELS - 1 ? 8 : 0,
                  borderBottomRightRadius: i === PANELS - 1 ? 8 : 0,
                  overflow: 'hidden',
                  transform: [{ skewY: `${sign(i) * (tilt * 180) / Math.PI}deg` }],
                }}>
                <View style={[StyleSheet.absoluteFill, { backgroundColor: TINTS[i] }]} />
              </View>
            ))}

            {/* Busola */}
            <View style={[styles.compass, { left: w * 0.035, top: topAt(w * 0.05) + 12, borderColor: line }]}>
              <Text style={{ color: STAMP_COLOR, fontSize: 14, lineHeight: 16 }}>✦</Text>
            </View>

            {/* Brazi în pădure */}
            {[0.07, 0.14, 0.21].map((x, k) => {
              const base = botAt(w * x) - 10;
              return (
                <View key={x}>
                  <Tri left={w * x - 6} top={base - (k === 1 ? 16 : 13)} w={12} h={k === 1 ? 16 : 13} color="#5FA675" />
                  <Box left={w * x - 1} top={base} w={2} h={5} color="#9C7A55" />
                </View>
              );
            })}

            {/* Dealuri */}
            {[0.42, 0.52].map((x, k) => (
              <View
                key={x}
                style={{
                  position: 'absolute',
                  left: w * x - 19,
                  top: botAt(w * x) - 8 - (k ? 10 : 15),
                  width: 38,
                  height: k ? 10 : 15,
                  borderTopLeftRadius: 19,
                  borderTopRightRadius: 19,
                  backgroundColor: k ? '#E9C68B' : '#D9A85E',
                }}
              />
            ))}

            {/* Valuri */}
            {[[0.3, 0.8], [0.66, 0.84], [0.74, 0.18]].map(([x, y], k) => (
              <Text key={k} style={{ position: 'absolute', left: w * x, top: h * y, fontSize: 12, color: line, opacity: 0.35 }}>
                ﹏
              </Text>
            ))}

            {/* Castelul de la capătul drumului */}
            {(() => {
              const t = topAt(w * 0.9) + 14;
              return (
                <>
                  <Box left={w * 0.855} top={t + 6} w={26} h={14} color="#9C88CC" />
                  <Box left={w * 0.84} top={t} w={9} h={20} color="#9C88CC" />
                  <Box left={w * 0.855 + 19} top={t} w={9} h={20} color="#9C88CC" />
                  <Tri left={w * 0.84 - 1} top={t - 7} w={11} h={7} color={STAMP_COLOR} />
                  <Tri left={w * 0.855 + 18} top={t - 7} w={11} h={7} color={STAMP_COLOR} />
                </>
              );
            })()}

            {/* Drumul: un punct pe zi */}
            {pos.map((p, i) => {
              if (i === here || stampAt(i) >= 0 || medalAt(i) >= 0) return null;
              const d = c?.days[i];
              const past = !!c && (i < c.lastIdx || (i === c.lastIdx && c.finished));
              let size = 4;
              let bg = colors.text;
              let opacity = 0.32;
              if (d?.good) {
                [size, bg, opacity] = [6, colors.check, 1];
              } else if (d && d.done > 0 && (past || i === c?.lastIdx)) {
                [size, bg, opacity] = [5, '#F0B8C8', 1];
              } else if (past) {
                [size, bg, opacity] = [4, colors.textSub, 0.6];
              }
              return (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    left: p.x - size / 2,
                    top: p.y - size / 2,
                    width: size,
                    height: size,
                    borderRadius: size / 2,
                    backgroundColor: bg,
                    opacity,
                    borderWidth: d?.good ? 1 : 0,
                    borderColor: colors.checkBorder,
                  }}
                />
              );
            })}

            {/* Ștampilele și medaliile */}
            {pos.map((p, i) => {
              const sIdx = stampAt(i);
              const mIdx = medalAt(i);
              if (sIdx < 0 && mIdx < 0) return null;
              if (i === here && !(c?.finished)) return null;
              if (mIdx >= 0) {
                const won = !!c?.medals[mIdx];
                const m = MEDALS[mIdx];
                if (i === LOCKIN_DAYS - 1 && !won) {
                  return (
                    <Text key={i} style={[styles.x, { left: p.x - 12, top: p.y - 15, color: X_COLOR }]}>
                      ✕
                    </Text>
                  );
                }
                return (
                  <View
                    key={i}
                    style={[
                      styles.medal,
                      { left: p.x - 12, top: p.y - 12, borderColor: m.color, backgroundColor: won ? m.color : colors.card },
                    ]}>
                    <Text style={{ color: won ? '#FFFFFF' : m.color, fontFamily: fonts.bold, fontSize: 9 }}>{m.day}</Text>
                  </View>
                );
              }
              const won = !!c?.stamps[sIdx];
              return (
                <View
                  key={i}
                  style={[
                    styles.stamp,
                    {
                      left: p.x - 9,
                      top: p.y - 9,
                      backgroundColor: won ? STAMP_COLOR : colors.card,
                      borderStyle: won ? 'solid' : 'dashed',
                      transform: won ? [{ rotate: '-12deg' }] : undefined,
                    },
                  ]}>
                  <Text style={{ color: won ? '#FFFFFF' : STAMP_COLOR, fontSize: 10, lineHeight: 12, fontFamily: fonts.bold }}>★</Text>
                </View>
              );
            })}

            {/* Fluffy: pin-ul zilei de azi */}
            {pos[here] ? (
              <View style={[styles.pin, { left: pos[here].x - 18, top: pos[here].y - 46 }]}>
                <View style={[styles.pinHead, { borderColor: colors.display }]}>
                  <Image source={require('../../assets/images/pip.png')} style={{ width: 30, height: 30 }} resizeMode="contain" />
                </View>
                <Tri left={13} top={35} w={10} h={9} color={colors.display} />
              </View>
            ) : null}
          </>
        ) : null}
      </View>
      {footer ? <View style={[styles.footer, { borderTopColor: colors.glassBorder }]}>{footer}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  footer: { borderTopWidth: 1, paddingTop: 12, gap: 8 },
  card: { borderRadius: 22, borderWidth: 1, paddingVertical: 14, paddingHorizontal: 14, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4 },
  compass: { position: 'absolute', width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  stamp: { position: 'absolute', width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: STAMP_COLOR, alignItems: 'center', justifyContent: 'center' },
  medal: { position: 'absolute', width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  x: { position: 'absolute', width: 24, textAlign: 'center', fontSize: 24, lineHeight: 28, fontFamily: fonts.bold },
  pin: { position: 'absolute', width: 36, height: 46 },
  pinHead: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
});
