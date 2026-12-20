/**
 * Sera lui Fluffy (jocul obiceiului 💧 apă): la fiecare 7 zile de udat înflorește o plantă nouă,
 * de alt fel, și urcă pe raftul serei. Locurile încă blocate apar ca umbre cu „?”.
 * Toate plantele sunt desenate din forme simple (cercuri, dreptunghiuri), fără imagini de pe internet.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { PLANTS, WATER_PER_PLANT, type PlantId } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

const GREEN = '#4E9F5D';
const LEAF = '#6DBA7A';
const WOOD = '#8A6243';
const POT_TOP = 29; // desenele sunt într-o cutie de 40×44; ghiveciul începe la y = 29

/* ---------- Forme mici (în coordonatele cutiei de 40×44) ---------- */

export function B({ x, y, w, h, c, r = 0, rot, bc }: { x: number; y: number; w: number; h: number; c: string; r?: number; rot?: number; bc?: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        borderRadius: r,
        backgroundColor: c,
        borderWidth: bc ? 0.6 : 0,
        borderColor: bc,
        transform: rot ? [{ rotate: `${rot}deg` }] : undefined,
      }}
    />
  );
}

/** Cerc cu centrul în (x, y). */
export const Dot = ({ x, y, d, c, bc }: { x: number; y: number; d: number; c: string; bc?: string }) => (
  <B x={x - d / 2} y={y - d / 2} w={d} h={d} r={d / 2} c={c} bc={bc} />
);

/** Tulpină verticală de la `top` până la ghiveci. */
const Stem = ({ x = 20, top }: { x?: number; top: number }) => <B x={x - 1} y={top} w={2} h={POT_TOP - top} r={1} c={GREEN} />;

/** Frunză ovală. */
const Leaf = ({ x, y, rot, len = 10, c = LEAF }: { x: number; y: number; rot: number; len?: number; c?: string }) => (
  <B x={x} y={y} w={len} h={5} r={3} c={c} rot={rot} />
);

/** Petale așezate în cerc în jurul lui (cx, cy). */
function Ring({ cx, cy, n, rad, d, colors, bc }: { cx: number; cy: number; n: number; rad: number; d: number; colors: string[]; bc?: string }) {
  return (
    <>
      {Array.from({ length: n }, (_, k) => {
        const a = (k / n) * Math.PI * 2;
        return <Dot key={k} x={cx + Math.cos(a) * rad} y={cy + Math.sin(a) * rad} d={d} c={colors[k % colors.length]} bc={bc} />;
      })}
    </>
  );
}

/** Frunze sau petale în evantai, pornind din (cx, cy). */
function Fan({ cx, cy, angles, w, h, c, dist }: { cx: number; cy: number; angles: number[]; w: number; h: number; c: string | string[]; dist: number }) {
  return (
    <>
      {angles.map((deg, k) => {
        const a = (deg * Math.PI) / 180;
        const mx = cx + Math.sin(a) * dist;
        const my = cy - Math.cos(a) * dist;
        return <B key={k} x={mx - w / 2} y={my - h / 2} w={w} h={h} r={w / 2} c={Array.isArray(c) ? c[k % c.length] : c} rot={deg} />;
      })}
    </>
  );
}

function Pot() {
  return (
    <>
      <B x={10} y={POT_TOP + 3} w={20} h={11} r={3} c="#C98A5A" />
      <B x={8} y={POT_TOP} w={24} h={4.5} r={2} c="#B07446" />
    </>
  );
}

/* ---------- Cele 13 plante ---------- */

function PlantArt({ id }: { id: PlantId }) {
  switch (id) {
    case 'daisy':
      return (
        <>
          <Stem top={10} />
          <Leaf x={9} y={20} rot={-30} />
          <Leaf x={21} y={17} rot={30} />
          <Ring cx={20} cy={9} n={8} rad={5} d={6} colors={['#FFFFFF']} bc="#E3D9C6" />
          <Dot x={20} y={9} d={5.5} c="#F2C24A" />
        </>
      );
    case 'tulip':
      return (
        <>
          <Stem top={12} />
          <B x={12} y={14} w={4} h={15} r={2} c={LEAF} rot={-18} />
          <B x={24} y={14} w={4} h={15} r={2} c={LEAF} rot={18} />
          <B x={14} y={4} w={12} h={11} r={5} c="#E0505F" />
          <B x={13.5} y={2} w={5} h={7} r={2.5} c="#E0505F" rot={-15} />
          <B x={21.5} y={2} w={5} h={7} r={2.5} c="#E0505F" rot={15} />
          <B x={17.5} y={1} w={5} h={8} r={2.5} c="#C63D4E" />
        </>
      );
    case 'cactus':
      return (
        <>
          <B x={15} y={7} w={10} h={23} r={5} c="#5DA36A" />
          <B x={9} y={12} w={4} h={10} r={2} c="#5DA36A" />
          <B x={9} y={19} w={8} h={3.5} r={1.7} c="#5DA36A" />
          <B x={27} y={9} w={4} h={10} r={2} c="#5DA36A" />
          <B x={23} y={16} w={8} h={3.5} r={1.7} c="#5DA36A" />
          {[[18, 12], [22, 16], [18, 20], [22, 24], [11, 15], [29, 12]].map(([x, y], k) => (
            <Dot key={k} x={x} y={y} d={1.3} c="#2F6B3A" />
          ))}
          <Ring cx={20} cy={6} n={5} rad={2} d={3.5} colors={['#F28BB0']} />
          <Dot x={20} y={6} d={2} c="#F7E08A" />
        </>
      );
    case 'lavender':
      return (
        <>
          {[
            [13, 9],
            [20, 4],
            [27, 9],
          ].map(([x, top], k) => (
            <View key={k}>
              <Stem x={x} top={top} />
              {[0, 1, 2, 3].map((j) => (
                <Dot key={j} x={x + (j % 2 ? 1 : -1)} y={top + 1 + j * 2.6} d={3.6} c={j % 2 ? '#B79BE6' : '#9B7BD4'} />
              ))}
            </View>
          ))}
          <Leaf x={9} y={24} rot={-25} len={8} />
          <Leaf x={23} y={24} rot={25} len={8} />
        </>
      );
    case 'sunflower':
      return (
        <>
          <Stem top={12} />
          <Leaf x={8} y={20} rot={-30} len={12} />
          <Leaf x={21} y={18} rot={30} len={12} />
          <Ring cx={20} cy={10} n={11} rad={7} d={6} colors={['#F2C24A', '#F5D36B']} />
          <Dot x={20} y={10} d={9} c="#7A5636" />
          <Dot x={19} y={9} d={2} c="#9C7552" />
        </>
      );
    case 'rose':
      return (
        <>
          <Stem top={12} />
          <Leaf x={9} y={19} rot={-30} />
          <Leaf x={21} y={16} rot={30} />
          <B x={15} y={12} w={4} h={4} r={2} c={GREEN} rot={-30} />
          <B x={21} y={12} w={4} h={4} r={2} c={GREEN} rot={30} />
          <Dot x={20} y={9} d={14} c="#E0505F" />
          <Dot x={20.5} y={8.5} d={9} c="#C63D4E" />
          <Dot x={19.5} y={8} d={5} c="#E0505F" />
          <Dot x={20} y={8} d={2.2} c="#A82F3F" />
        </>
      );
    case 'strawberry':
      return (
        <>
          <Dot x={14} y={19} d={11} c={LEAF} />
          <Dot x={26} y={19} d={11} c={LEAF} />
          <Dot x={20} y={14} d={11} c={GREEN} />
          {[
            [10, 23],
            [24, 24],
            [17, 25],
          ].map(([x, y], k) => (
            <View key={k}>
              <B x={x} y={y} w={7} h={7} r={3.5} c="#E2475A" />
              <B x={x + 1.5} y={y - 1} w={4} h={2} r={1} c={GREEN} />
              <Dot x={x + 2.5} y={y + 3} d={1} c="#F7E08A" />
              <Dot x={x + 4.5} y={y + 4.5} d={1} c="#F7E08A" />
            </View>
          ))}
        </>
      );
    case 'lemon':
      return (
        <>
          <B x={19} y={14} w={3} h={15} r={1} c={WOOD} />
          <Dot x={20} y={10} d={20} c="#5DA36A" />
          <Dot x={12} y={14} d={12} c={GREEN} />
          <Dot x={28} y={14} d={12} c={GREEN} />
          {[
            [14, 8],
            [24, 12],
            [18, 16],
            [28, 6],
          ].map(([x, y], k) => (
            <B key={k} x={x - 2.5} y={y - 2} w={5} h={4} r={2} c="#F2D04A" />
          ))}
        </>
      );
    case 'orchid':
      return (
        <>
          <Stem x={14} top={7} />
          <B x={14} y={6} w={14} h={2} r={1} c={GREEN} />
          {[
            [27, 9],
            [20, 11],
          ].map(([x, y], k) => (
            <View key={k}>
              <Ring cx={x} cy={y} n={5} rad={3} d={5} colors={['#E79BD0', '#F2B8DF']} />
              <Dot x={x} y={y} d={2.5} c="#F7E08A" />
            </View>
          ))}
          <B x={8} y={24} w={13} h={5} r={3} c={LEAF} rot={-12} />
          <B x={19} y={24} w={13} h={5} r={3} c={GREEN} rot={12} />
        </>
      );
    case 'bonsai':
      return (
        <>
          <B x={18} y={13} w={4} h={17} r={1.5} c={WOOD} rot={12} />
          <B x={12} y={14} w={10} h={3} r={1.5} c={WOOD} rot={-22} />
          <B x={4} y={9} w={15} h={7} r={4} c={GREEN} />
          <B x={18} y={3} w={16} h={8} r={4} c="#5DA36A" />
          <B x={22} y={13} w={12} h={6} r={3} c={GREEN} />
        </>
      );
    case 'lotus':
      return (
        <>
          <B x={4} y={25} w={13} h={4} r={2} c={LEAF} />
          <B x={23} y={25} w={13} h={4} r={2} c={GREEN} />
          <Fan cx={20} cy={25} angles={[-60, -30, 0, 30, 60]} w={7} h={15} c="#F4A6C0" dist={7} />
          <Fan cx={20} cy={25} angles={[-25, 0, 25]} w={6} h={11} c="#F9CADA" dist={6} />
          <Dot x={20} y={21} d={4} c="#F7E08A" />
        </>
      );
    case 'fluffy':
      return (
        <>
          <Stem top={12} />
          <Leaf x={8} y={20} rot={-30} />
          <Leaf x={22} y={18} rot={30} />
          <Ring cx={20} cy={10} n={6} rad={6.5} d={8} colors={['#F4A6C0', '#88D8DE']} />
          <Dot x={20} y={10} d={9} c="#FFF6E0" />
          <Dot x={18.3} y={9.5} d={1.8} c="#3A3A3A" />
          <Dot x={21.7} y={9.5} d={1.8} c="#3A3A3A" />
          <Text style={{ position: 'absolute', left: 1, top: -1, fontSize: 8, color: '#E8B84A' }}>✦</Text>
          <Text style={{ position: 'absolute', left: 32, top: 4, fontSize: 7, color: '#E8B84A' }}>✦</Text>
        </>
      );
  }
}

/** O plantă în ghiveci, desenată la mărimea `size` (lățimea). */
function Potted({ size, children }: { size: number; children: ReactNode }) {
  const k = size / 40;
  return (
    <View style={{ width: size, height: size * 1.1 }}>
      <View style={{ position: 'absolute', left: (size - 40) / 2, top: (size * 1.1 - 44) / 2, width: 40, height: 44, transform: [{ scale: k }] }}>
        {children}
        <Pot />
      </View>
    </View>
  );
}

/** Planta care crește acum: sămânță → răsad → boboc în culoarea plantei. */
function Growing({ stage, bud }: { stage: number; bud: string }) {
  if (stage === 0)
    return (
      <>
        <B x={13} y={POT_TOP - 3} w={14} h={5} r={3} c="#7A5636" />
        <B x={17} y={POT_TOP - 6} w={6} h={5} r={3} c="#C9A26B" />
      </>
    );
  const top = POT_TOP - 4 - stage * 3.2;
  const len = stage === 1 ? 6 : 9; // răsadul are la început două frunzulițe mici, în „V”
  return (
    <>
      <Stem top={top} />
      <Leaf x={20 - len + 0.5} y={top - 1} rot={30} len={len} />
      <Leaf x={19.5} y={top - 1} rot={-30} len={len} />
      {stage >= 3 ? <Leaf x={11} y={top + 7} rot={-25} len={9} /> : null}
      {stage >= 4 ? <Leaf x={20} y={top + 11} rot={25} len={9} /> : null}
      {stage >= 5 ? <Dot x={20} y={top - 3} d={stage >= 6 ? 8 : 6} c={stage >= 6 ? bud : '#8FC79A'} bc={bud === '#FFFFFF' ? '#E3D9C6' : undefined} /> : null}
    </>
  );
}

/* ---------- Sera ---------- */

const PER_SHELF = 4;

export function Garden({ count }: { count: number }) {
  const { colors } = useAppTheme();
  const [picked, setPicked] = useState<number | null>(null);
  const done = Math.min(Math.floor(count / WATER_PER_PLANT), PLANTS.length);
  const allDone = done >= PLANTS.length;
  const stage = count % WATER_PER_PLANT;
  const left = WATER_PER_PLANT - stage;
  const next = PLANTS[done];

  const shelves: number[][] = [];
  for (let i = 0; i < PLANTS.length; i += PER_SHELF) shelves.push(PLANTS.slice(i, i + PER_SHELF).map((_, k) => i + k));

  let info = 'Atinge o plantă ca să vezi ce e.';
  if (picked !== null) {
    const p = PLANTS[picked];
    info =
      picked < done
        ? `${p.name} a înflorit după ${(picked + 1) * WATER_PER_PLANT} zile de apă.`
        : `O plantă surpriză: înflorește după ${(picked + 1) * WATER_PER_PLANT} zile de apă.`;
  }

  return (
    <View style={{ gap: 10 }}>
      {/* Acoperișul de sticlă și rafturile */}
      <View>
        <View style={styles.roof}>
          {[0.25, 0.5, 0.75].map((x) => (
            <View key={x} style={[styles.bar, { left: `${x * 100}%` }]} />
          ))}
        </View>
        <View style={styles.glass}>
          {shelves.map((row, r) => (
            <View key={r} style={{ marginBottom: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end' }}>
                {row.map((i) => (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityLabel={i < done ? PLANTS[i].name : 'Plantă blocată'}
                    onPress={() => setPicked(picked === i ? null : i)}
                    style={[styles.slot, picked === i && { backgroundColor: 'rgba(255,255,255,0.7)' }]}>
                    {i < done ? (
                      <Potted size={58}>
                        <PlantArt id={PLANTS[i].id} />
                      </Potted>
                    ) : (
                      <View style={{ opacity: 0.45 }}>
                        <Potted size={58}>
                          <Dot x={20} y={15} d={20} c="rgba(120,140,140,0.25)" />
                          <Text style={{ position: 'absolute', left: 16, top: 5, fontSize: 15, fontFamily: fonts.bold, color: '#5C7676' }}>?</Text>
                        </Potted>
                      </View>
                    )}
                  </Pressable>
                ))}
              </View>
              <View style={styles.shelf} />
            </View>
          ))}
        </View>
      </View>
      <Text style={{ color: colors.textSub, fontSize: 13 }}>{info}</Text>

      {/* Planta care crește acum */}
      <View style={[styles.table, { borderColor: colors.cardBorder }]}>
        {allDone ? (
          <Text style={{ color: colors.text, fontSize: 15, flex: 1 }}>Sera e plină! Ai crescut toate cele {PLANTS.length} plante 🌸</Text>
        ) : (
          <>
            <Potted size={64}>
              <Growing stage={stage} bud={next.bud} />
            </Potted>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15 }}>
                {stage >= 5 ? `Aproape: ${next.name}` : 'Acum crește o plantă surpriză'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 4 }}>
                {Array.from({ length: WATER_PER_PLANT }, (_, k) => (
                  <View key={k} style={[styles.drop, { backgroundColor: k < stage ? '#5FA8D9' : 'transparent', borderColor: '#5FA8D9' }]} />
                ))}
              </View>
              <Text style={{ color: colors.textSub, fontSize: 13 }}>
                Mai are nevoie de {left} {left === 1 ? 'zi' : 'zile'} cu apa bifată.
              </Text>
            </View>
          </>
        )}
      </View>
      <Text style={{ color: colors.textSub, fontSize: 13 }}>
        {done} din {PLANTS.length} plante în seră · 7 zile de apă = o plantă nouă
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  roof: {
    height: 26,
    marginHorizontal: 18,
    borderTopLeftRadius: 60,
    borderTopRightRadius: 60,
    borderWidth: 3,
    borderBottomWidth: 0,
    borderColor: '#9CC9C4',
    backgroundColor: 'rgba(214,238,236,0.8)',
  },
  bar: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: '#B6DAD6' },
  glass: {
    borderWidth: 3,
    borderColor: '#9CC9C4',
    borderRadius: 12,
    backgroundColor: 'rgba(225,244,242,0.75)',
    paddingTop: 8,
    paddingHorizontal: 4,
  },
  slot: { borderRadius: 10, paddingHorizontal: 2 },
  shelf: { height: 6, borderRadius: 3, backgroundColor: '#C9A06B', marginHorizontal: 4, marginTop: -2 },
  table: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 10 },
  drop: { width: 12, height: 12, borderTopLeftRadius: 1, borderRadius: 6, borderWidth: 1.5, transform: [{ rotate: '45deg' }] },
});
