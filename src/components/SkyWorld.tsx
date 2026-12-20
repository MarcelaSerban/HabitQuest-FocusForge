/**
 * Cerul lui Fluffy (jocul obiceiului de somn): fiecare seară de somn la timp aprinde o stea;
 * 7 stele = o constelație descoperită, care intră în „Atlasul cerului”.
 * Sus: fereastra cu cerul de noapte, Fluffy pe deal cu telescopul. Totul e desenat din forme simple.
 */
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { B, Dot } from '@/src/components/Greenhouse';
import { Line } from '@/src/components/worlds';
import { CONSTELLATIONS, STARS_PER_CONSTELLATION, type Pt } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

const NIGHT = '#1D2A4A';
const STAR = '#FFF4C2';

// Steluțe mici, fixe, pe fundal (0…1).
const DUST: Pt[] = [
  [0.05, 0.12], [0.13, 0.5], [0.3, 0.08], [0.24, 0.3], [0.62, 0.86], [0.9, 0.78], [0.97, 0.1],
  [0.42, 0.62], [0.08, 0.36], [0.5, 0.04], [0.78, 0.92], [0.33, 0.48],
];

/** O constelație desenată în cutia w×h: primele `lit` stele aprinse și liniile dintre ele. */
function Constellation({ i, w, h, lit, star = 8, line = 'rgba(255,244,194,0.55)' }: { i: number; w: number; h: number; lit: number; star?: number; line?: string }) {
  const c = CONSTELLATIONS[i];
  const P = ([x, y]: Pt) => ({ x: x * w, y: y * h });
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: w, height: h }}>
      {c.edges
        .filter(([a, b]) => a < lit && b < lit)
        .map(([a, b], k) => (
          <Line key={k} x1={P(c.pts[a]).x} y1={P(c.pts[a]).y} x2={P(c.pts[b]).x} y2={P(c.pts[b]).y} color={line} />
        ))}
      {c.pts.map((p, k) => {
        const on = k < lit;
        const size = on ? star : Math.max(3, star * 0.45);
        return (
          <View
            key={k}
            style={{
              position: 'absolute',
              left: P(p).x - size / 2,
              top: P(p).y - size / 2,
              width: size,
              height: size,
              borderRadius: size,
              backgroundColor: on ? STAR : 'rgba(255,255,255,0.28)',
              boxShadow: on && star >= 6 ? '0px 0px 8px 2px rgba(255,236,160,0.7)' : undefined,
            }}
          />
        );
      })}
    </View>
  );
}

/** Fereastra mare: cer de noapte, lună, dealul cu Fluffy și telescopul, constelația de acum. */
function NightWindow({ width, i, lit, name }: { width: number; i: number; lit: number; name: string }) {
  const h = width * 0.62;
  const box = { left: width * 0.36, top: h * 0.05, w: width * 0.6, h: h * 0.64 };
  return (
    <View style={{ width, height: h, backgroundColor: NIGHT, overflow: 'hidden' }}>
      <B x={0} y={h * 0.55} w={width} h={h * 0.45} c="rgba(70,90,140,0.25)" />
      {DUST.map(([x, y], k) => (
        <Dot key={k} x={x * width} y={y * h} d={k % 3 ? 2 : 3} c="rgba(255,255,255,0.5)" />
      ))}
      {/* luna */}
      <Dot x={width * 0.14} y={h * 0.2} d={h * 0.17} c="#F7E7B0" />
      <Dot x={width * 0.14 + h * 0.05} y={h * 0.2 - h * 0.03} d={h * 0.15} c={NIGHT} />
      <View style={{ position: 'absolute', left: box.left, top: box.top, width: box.w, height: box.h }}>
        <Constellation i={i} w={box.w} h={box.h} lit={lit} star={9} />
      </View>
      {/* dealul */}
      <B x={-width * 0.15} y={h * 0.72} w={width * 0.8} h={h * 0.6} r={width * 0.4} c="#2E4468" />
      <B x={width * 0.45} y={h * 0.84} w={width * 0.7} h={h * 0.5} r={width * 0.35} c="#273A5A" />
      {/* telescopul: un tub înclinat spre cer, pe trei picioare */}
      <B x={width * 0.3} y={h * 0.62} w={width * 0.13} h={h * 0.055} r={h * 0.03} c="#C9D3E6" rot={-35} />
      <B x={width * 0.4} y={h * 0.565} w={h * 0.035} h={h * 0.07} r={h * 0.02} c="#9FB0CC" rot={-35} />
      <B x={width * 0.345} y={h * 0.67} w={1.6} h={h * 0.1} c="#9FB0CC" rot={14} />
      <B x={width * 0.37} y={h * 0.67} w={1.6} h={h * 0.1} c="#9FB0CC" rot={-14} />
      <Image
        source={require('../../assets/images/pip.png')}
        style={{ position: 'absolute', left: width * 0.14, top: h * 0.56, width: h * 0.32, height: h * 0.32 }}
        resizeMode="contain"
      />
      <View style={styles.badge}>
        <Text style={{ color: STAR, fontFamily: fonts.bold, fontSize: 12 }}>{name}</Text>
      </View>
    </View>
  );
}

const PER_ROW = 4;

export function SkyWorld({ count }: { count: number }) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const found = Math.min(Math.floor(count / STARS_PER_CONSTELLATION), CONSTELLATIONS.length);
  const allDone = found >= CONSTELLATIONS.length;
  const lit = allDone ? STARS_PER_CONSTELLATION : count % STARS_PER_CONSTELLATION;
  const left = STARS_PER_CONSTELLATION - lit;
  const current = allDone ? CONSTELLATIONS.length - 1 : found;

  const gap = 8;
  const cardW = width > 0 ? (width - gap * (PER_ROW - 1)) / PER_ROW : 0;
  const cardH = cardW * 0.8;

  let info = 'Atinge o constelație ca să vezi ce e.';
  if (picked !== null) {
    const c = CONSTELLATIONS[picked];
    info =
      picked < found
        ? `${c.name}: descoperită după ${(picked + 1) * STARS_PER_CONSTELLATION} seri de somn la timp.`
        : `Constelație surpriză: o descoperi după ${(picked + 1) * STARS_PER_CONSTELLATION} seri de somn la timp.`;
  }

  return (
    <View style={{ gap: 10 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          <View style={[styles.frame, { borderColor: colors.cardBorder }]}>
            <NightWindow
              width={width - 4}
              i={current}
              lit={lit}
              name={allDone ? `${CONSTELLATIONS[current].name} · cerul e plin` : `Constelația ${current + 1} din ${CONSTELLATIONS.length}`}
            />
          </View>

          {/* Stelele din seara asta */}
          {allDone ? (
            <Text style={{ color: colors.text, fontSize: 15 }}>Ai descoperit toate cele {CONSTELLATIONS.length} constelații! ✨</Text>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15 }}>
                {lit >= 5 ? `Aproape: ${CONSTELLATIONS[current].name}` : 'Se aprinde o constelație nouă'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 5 }}>
                {Array.from({ length: STARS_PER_CONSTELLATION }, (_, k) => (
                  <Text key={k} style={{ fontSize: 17, lineHeight: 20, color: k < lit ? '#E8B84A' : colors.checkBorder, opacity: k < lit ? 1 : 0.5 }}>
                    {k < lit ? '★' : '☆'}
                  </Text>
                ))}
              </View>
              <Text style={{ color: colors.textSub, fontSize: 13 }}>
                Încă {left} {left === 1 ? 'seară' : 'seri'} de somn la timp.
              </Text>
            </View>
          )}

          {/* Atlasul cerului */}
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15, marginTop: 4 }}>Atlasul cerului</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {CONSTELLATIONS.map((c, i) => {
              const open = i < found;
              return (
                <Pressable
                  key={c.name}
                  accessibilityRole="button"
                  accessibilityLabel={open ? c.name : 'Constelație nedescoperită'}
                  onPress={() => setPicked(picked === i ? null : i)}
                  style={{ width: cardW, gap: 3, alignItems: 'center' }}>
                  <View
                    style={[
                      styles.card,
                      {
                        height: cardH,
                        borderColor: picked === i ? colors.display : colors.cardBorder,
                        borderWidth: picked === i ? 2 : 1,
                        backgroundColor: open ? NIGHT : colors.barTrack,
                      },
                    ]}>
                    {open ? (
                      <View style={{ position: 'absolute', left: cardW * 0.08, top: cardH * 0.08, width: cardW * 0.84, height: cardH * 0.84 }}>
                        <Constellation i={i} w={cardW * 0.84} h={cardH * 0.84} lit={STARS_PER_CONSTELLATION} star={4} line="rgba(255,244,194,0.6)" />
                      </View>
                    ) : (
                      <Text style={{ color: colors.textSub, fontFamily: fonts.bold, fontSize: 16, opacity: 0.6 }}>?</Text>
                    )}
                  </View>
                  <Text style={{ fontSize: 10, color: open ? colors.text : colors.textSub }} numberOfLines={1}>
                    {open ? c.name : `${(i + 1) * STARS_PER_CONSTELLATION} seri`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.textSub, fontSize: 13 }}>{info}</Text>
          <Text style={{ color: colors.textSub, fontSize: 13 }}>
            {found} din {CONSTELLATIONS.length} constelații · o seară la timp = o stea, 7 stele = o constelație
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 16, borderWidth: 2, overflow: 'hidden' },
  badge: { position: 'absolute', left: 8, top: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.14)' },
  card: { width: '100%', borderRadius: 8, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
});
