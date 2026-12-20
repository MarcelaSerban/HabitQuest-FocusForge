/**
 * Drumeția lui Fluffy (jocul obiceiului de sport): la fiecare 7 bifări de sport Fluffy ajunge într-un loc nou.
 * Sus: fereastra mare cu locul în care e acum. Jos: albumul cu vederi (12 locuri, cele neatinse au „?”).
 * Toate locurile sunt desenate din forme simple, fără imagini de pe internet.
 */
import { useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { B, Dot } from '@/src/components/Greenhouse';
import { PLACES, STEPS_PER_PLACE, type PlaceId } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

// Fiecare loc e desenat într-o cutie de 120×72 și apoi mărit sau micșorat.
const W = 120;
const H = 72;

/** Triunghi (munte, brad, acoperiș): colțul din stânga-sus al cutiei lui e (x, y). `down` = cu vârful în jos. */
function T({ x, y, w, h, c, down }: { x: number; y: number; w: number; h: number; c: string; down?: boolean }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: 0,
        height: 0,
        borderLeftWidth: w / 2,
        borderRightWidth: w / 2,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        ...(down ? { borderTopWidth: h, borderTopColor: c } : { borderBottomWidth: h, borderBottomColor: c }),
      }}
    />
  );
}

const Sky = ({ c }: { c: string }) => <B x={0} y={0} w={W} h={H} c={c} />;
const Sun = ({ x = 98, y = 13, c = '#F2C95C' }: { x?: number; y?: number; c?: string }) => <Dot x={x} y={y} d={12} c={c} />;
const Cloud = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <>
    <B x={x} y={y + 3 * s} w={20 * s} h={6 * s} r={3 * s} c="#FFFFFF" />
    <Dot x={x + 8 * s} y={y + 3 * s} d={8 * s} c="#FFFFFF" />
  </>
);
const Pine = ({ x, y, s = 1, c = '#3E8E5A' }: { x: number; y: number; s?: number; c?: string }) => (
  <>
    <B x={x + 5 * s} y={y + 18 * s} w={2 * s} h={4 * s} c="#7A5636" />
    <T x={x} y={y + 6 * s} w={12 * s} h={13 * s} c={c} />
    <T x={x + 1.5 * s} y={y} w={9 * s} h={10 * s} c={c} />
  </>
);
const Flower = ({ x, y, c }: { x: number; y: number; c: string }) => (
  <>
    <B x={x - 0.5} y={y} w={1} h={4} c="#4E9F5D" />
    <Dot x={x} y={y} d={3.5} c={c} />
  </>
);
const Waves = ({ y, c = 'rgba(255,255,255,0.7)' }: { y: number; c?: string }) => (
  <>
    {[10, 34, 60, 86, 106].map((x, k) => (
      <B key={k} x={x} y={y + (k % 2) * 4} w={9} h={1.6} r={1} c={c} />
    ))}
  </>
);

/** Casa lui Fluffy (startul, înainte de primul loc). */
function Home() {
  return (
    <>
      <Sky c="#DCEFF5" />
      <Sun />
      <Cloud x={14} y={8} />
      <B x={0} y={50} w={W} h={22} c="#A8D9A0" />
      <B x={44} y={30} w={30} h={22} c="#F4E3C9" />
      <T x={40} y={16} w={38} h={15} c="#E0848F" />
      <B x={55} y={39} w={8} h={13} r={2} c="#9C7552" />
      <B x={47} y={35} w={6} h={6} r={1} c="#BFE3F1" />
      <Flower x={30} y={50} c="#F4A6C0" />
      <Flower x={86} y={51} c="#F2C24A" />
    </>
  );
}

function Scene({ id }: { id: PlaceId | 'home' }) {
  switch (id) {
    case 'home':
      return <Home />;
    case 'meadow':
      return (
        <>
          <Sky c="#D6EEF8" />
          <Sun />
          <Cloud x={12} y={9} />
          <B x={-20} y={40} w={90} h={50} r={45} c="#B5DFA8" />
          <B x={50} y={44} w={90} h={50} r={45} c="#9ED39A" />
          {[
            [20, 50, '#F4A6C0'],
            [34, 56, '#FFFFFF'],
            [52, 60, '#F2C24A'],
            [70, 54, '#9B7BD4'],
            [88, 59, '#F4A6C0'],
            [102, 52, '#FFFFFF'],
          ].map(([x, y, c], k) => (
            <Flower key={k} x={x as number} y={y as number} c={c as string} />
          ))}
          {/* fluture */}
          <Dot x={64} y={26} d={5} c="#F28B6B" />
          <Dot x={69} y={26} d={5} c="#F28B6B" />
          <B x={66} y={24} w={1.4} h={5} c="#5C4A3A" />
        </>
      );
    case 'forest':
      return (
        <>
          <Sky c="#CFEBD6" />
          <Sun x={20} y={12} c="#F5DC8A" />
          <B x={0} y={56} w={W} h={16} c="#6FB47A" />
          <Pine x={2} y={22} s={1.6} c="#4E9F5D" />
          <Pine x={28} y={14} s={2} />
          <Pine x={58} y={26} s={1.4} c="#5DA36A" />
          <Pine x={78} y={12} s={2.1} />
          <Pine x={104} y={28} s={1.3} c="#4E9F5D" />
          <Dot x={52} y={60} d={5} c="#E2475A" />
          <B x={51} y={61} w={2} h={4} c="#FFFFFF" />
        </>
      );
    case 'waterfall':
      return (
        <>
          <Sky c="#DCEFF5" />
          <B x={0} y={8} w={46} h={64} r={8} c="#9C8F7E" />
          <B x={74} y={8} w={46} h={64} r={8} c="#9C8F7E" />
          <B x={44} y={6} w={32} h={50} c="#7FC4E8" />
          {[48, 55, 62, 69].map((x) => (
            <B key={x} x={x} y={8} w={2} h={46} r={1} c="rgba(255,255,255,0.75)" />
          ))}
          <B x={20} y={54} w={80} h={18} r={9} c="#5FA8D9" />
          {[42, 52, 64, 76].map((x, k) => (
            <Dot key={k} x={x} y={55 + (k % 2) * 2} d={5} c="#FFFFFF" />
          ))}
          <Pine x={4} y={-2} s={0.9} c="#4E9F5D" />
          <Pine x={100} y={-4} s={1} c="#4E9F5D" />
        </>
      );
    case 'lake':
      return (
        <>
          <Sky c="#DDF0F8" />
          <Sun x={92} y={14} />
          <T x={-10} y={14} w={60} h={30} c="#9FC6B4" />
          <T x={30} y={20} w={56} h={24} c="#B4D6C4" />
          <T x={74} y={18} w={60} h={26} c="#9FC6B4" />
          <B x={0} y={40} w={W} h={32} c="#9ED39A" />
          <B x={14} y={44} w={92} h={22} r={11} c="#5FA8D9" />
          <Waves y={50} />
          {[8, 11, 108, 111].map((x, k) => (
            <B key={k} x={x} y={44 + (k % 2) * 3} w={1.5} h={14} r={1} c="#5C8F4E" />
          ))}
        </>
      );
    case 'bridge':
      return (
        <>
          <Sky c="#E4F2F7" />
          <Cloud x={80} y={8} />
          <B x={0} y={42} w={W} h={30} c="#9ED39A" />
          <B x={0} y={52} w={W} h={12} c="#5FA8D9" />
          <Waves y={55} />
          {/* podul de piatră: un arc, cu apa care curge pe dedesubt */}
          <View style={{ position: 'absolute', left: 22, top: 30, width: 76, height: 26, borderTopLeftRadius: 38, borderTopRightRadius: 38, backgroundColor: '#B07446' }} />
          <View style={{ position: 'absolute', left: 36, top: 42, width: 48, height: 14, borderTopLeftRadius: 24, borderTopRightRadius: 24, backgroundColor: '#5FA8D9' }} />
          {[30, 44, 58, 72, 86].map((x, k) => (
            <B key={x} x={x} y={k === 0 || k === 4 ? 44 : k === 2 ? 33 : 36} w={6} h={3} r={1.5} c="#C98A5A" />
          ))}
        </>
      );
    case 'cave':
      return (
        <>
          <Sky c="#E6E2EF" />
          <B x={0} y={58} w={W} h={14} c="#A8B48C" />
          <B x={6} y={10} w={108} h={62} r={40} c="#8F8A99" />
          <B x={34} y={30} w={52} h={44} r={26} c="#3B3646" />
          {[40, 50, 62, 74].map((x, k) => (
            <T key={x} x={x} y={30} w={6} h={k % 2 ? 6 : 9} c="#8F8A99" down />
          ))}
          {/* lanterna */}
          <Dot x={60} y={56} d={16} c="rgba(242,201,92,0.35)" />
          <Dot x={60} y={56} d={6} c="#F2C95C" />
          <B x={14} y={22} w={8} h={4} r={2} c="#A39EAD" />
          <B x={92} y={40} w={10} h={4} r={2} c="#A39EAD" />
        </>
      );
    case 'mountain':
      return (
        <>
          <Sky c="#E3EEF8" />
          <Cloud x={8} y={10} />
          <T x={-8} y={24} w={64} h={48} c="#A9B7C6" />
          <T x={26} y={8} w={78} h={64} c="#8A9BB0" />
          <T x={54} y={8} w={22} h={18} c="#FFFFFF" />
          <T x={74} y={28} w={56} h={44} c="#9CAABB" />
          <B x={0} y={62} w={W} h={10} c="#9ED39A" />
          <Pine x={6} y={48} s={0.7} />
          <Pine x={100} y={50} s={0.6} />
        </>
      );
    case 'peak':
      return (
        <>
          <Sky c="#CFE3F5" />
          <Sun x={20} y={14} />
          <T x={20} y={12} w={80} h={60} c="#8A9BB0" />
          <T x={46} y={12} w={28} h={21} c="#FFFFFF" />
          {/* steagul de pe vârf */}
          <B x={59} y={0} w={1.6} h={14} c="#5C4A3A" />
          <B x={60.5} y={1} w={12} h={7} c="#F4A6C0" />
          <Cloud x={0} y={48} s={1.4} />
          <Cloud x={82} y={52} s={1.4} />
          <Cloud x={40} y={60} s={1.2} />
        </>
      );
    case 'beach':
      return (
        <>
          <Sky c="#D6EEF8" />
          <Sun x={30} y={14} />
          <B x={0} y={30} w={W} h={20} c="#4FA3C7" />
          <Waves y={36} />
          <B x={-10} y={46} w={140} h={40} r={20} c="#F3DDA8" />
          {/* umbrela */}
          <B x={83} y={34} w={1.6} h={26} c="#8A6243" />
          <B x={70} y={28} w={28} h={14} r={14} c="#E0848F" />
          <B x={70} y={36} w={28} h={7} c="#F3DDA8" />
          <B x={81} y={28} w={6} h={8} c="#FFFFFF" />
          {/* scoici */}
          <Dot x={30} y={60} d={5} c="#F4A6C0" />
          <Dot x={48} y={64} d={4} c="#FFFFFF" />
        </>
      );
    case 'lighthouse':
      return (
        <>
          <Sky c="#DCE8F5" />
          <B x={0} y={42} w={W} h={30} c="#4F8FC7" />
          <Waves y={50} />
          <B x={58} y={20} w={60} h={10} c="rgba(242,201,92,0.4)" rot={-8} />
          <B x={40} y={52} w={44} h={20} r={10} c="#7E7A72" />
          <B x={52} y={16} w={18} h={40} r={2} c="#FFFFFF" />
          <B x={52} y={24} w={18} h={6} c="#E0505F" />
          <B x={52} y={38} w={18} h={6} c="#E0505F" />
          <B x={54} y={9} w={14} h={8} r={2} c="#F2C95C" />
          <T x={51} y={1} w={20} h={9} c="#E0505F" />
        </>
      );
    case 'island':
      return (
        <>
          <Sky c="#D6EEF8" />
          <Sun x={98} y={14} />
          <B x={0} y={36} w={W} h={36} c="#4FA3C7" />
          <Waves y={60} />
          <B x={28} y={44} w={64} h={18} r={9} c="#F3DDA8" />
          {/* palmierul */}
          <B x={57} y={18} w={3} h={30} r={1.5} c="#9C7552" rot={8} />
          <B x={44} y={14} w={18} h={5} r={3} c="#4E9F5D" rot={-25} />
          <B x={58} y={14} w={18} h={5} r={3} c="#5DA36A" rot={25} />
          <B x={48} y={10} w={16} h={5} r={3} c="#5DA36A" rot={-55} />
          <B x={56} y={10} w={16} h={5} r={3} c="#4E9F5D" rot={55} />
          <Dot x={60} y={21} d={4} c="#7A5636" />
        </>
      );
    case 'castle':
      return (
        <>
          <Sky c="#E8E0F5" />
          {[
            [12, 10],
            [26, 20],
            [96, 8],
            [108, 22],
          ].map(([x, y], k) => (
            <Text key={k} style={{ position: 'absolute', left: x, top: y, fontSize: 7, color: '#E8B84A' }}>✦</Text>
          ))}
          <B x={-10} y={54} w={140} h={36} r={18} c="#B8DDA8" />
          <B x={36} y={30} w={48} h={28} c="#B9A6D9" />
          <B x={28} y={18} w={14} h={40} c="#9B8AD9" />
          <B x={78} y={18} w={14} h={40} c="#9B8AD9" />
          <T x={26} y={6} w={18} h={13} c="#E0848F" />
          <T x={76} y={6} w={18} h={13} c="#E0848F" />
          {[38, 48, 58, 68].map((x) => (
            <B key={x} x={x} y={26} w={6} h={5} c="#B9A6D9" />
          ))}
          <B x={53} y={42} w={14} h={16} r={7} c="#5B4A82" />
          <B x={34} y={0} w={1.4} h={8} c="#5C4A3A" />
          <B x={35} y={0} w={8} h={5} c="#F2C95C" />
        </>
      );
  }
}

/** Un loc desenat la lățimea `w`. */
function Place({ id, w, children }: { id: PlaceId | 'home'; w: number; children?: ReactNode }) {
  const k = w / W;
  return (
    <View style={{ width: w, height: H * k, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: (w - W) / 2, top: (H * k - H) / 2, width: W, height: H, transform: [{ scale: k }] }}>
        <Scene id={id} />
      </View>
      {children}
    </View>
  );
}

const PER_ROW = 4;

export function HikeWorld({ count }: { count: number }) {
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const reached = Math.min(Math.floor(count / STEPS_PER_PLACE), PLACES.length);
  const allDone = reached >= PLACES.length;
  const steps = allDone ? STEPS_PER_PLACE : count % STEPS_PER_PLACE;
  const left = STEPS_PER_PLACE - steps;
  const here = reached === 0 ? 'home' : PLACES[reached - 1].id;
  const next = PLACES[reached];

  const gap = 8;
  const cardW = width > 0 ? (width - gap * (PER_ROW - 1)) / PER_ROW : 0;
  // Fluffy merge pe potecă de la stânga la dreapta, cu fiecare bifă de sport.
  const fluffyX = width > 0 ? 0.04 * width + (steps / STEPS_PER_PLACE) * 0.7 * width : 0;

  let info = 'Atinge o vedere ca să vezi locul.';
  if (picked !== null) {
    const p = PLACES[picked];
    info =
      picked < reached
        ? `${p.name}: Fluffy a ajuns aici după ${(picked + 1) * STEPS_PER_PLACE} bifări de sport.`
        : `Loc surpriză: Fluffy ajunge aici după ${(picked + 1) * STEPS_PER_PLACE} bifări de sport.`;
  }

  return (
    <View style={{ gap: 10 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          {/* Fereastra mare: locul în care e Fluffy acum */}
          <View style={[styles.window, { borderColor: colors.cardBorder }]}>
            <Place id={here} w={width - 4}>
              <View style={styles.path} />
              <Image
                source={require('../../assets/images/pip.png')}
                style={{ position: 'absolute', left: fluffyX, bottom: 6, width: 58, height: 58 }}
                resizeMode="contain"
              />
              <View style={styles.badge}>
                <Text style={{ color: '#2D4A4D', fontFamily: fonts.bold, fontSize: 12 }}>
                  {reached === 0 ? 'Acasă, la start' : PLACES[reached - 1].name}
                </Text>
              </View>
            </Place>
          </View>

          {/* Urmele de pași până la locul următor */}
          {allDone ? (
            <Text style={{ color: colors.text, fontSize: 15 }}>Fluffy a ajuns la castel! Drumeția e gata 🏰</Text>
          ) : (
            <View style={{ gap: 6 }}>
              <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15 }}>Spre: {next.name}</Text>
              <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                {Array.from({ length: STEPS_PER_PLACE }, (_, k) => (
                  <View
                    key={k}
                    style={[
                      styles.step,
                      {
                        backgroundColor: k < steps ? colors.display : 'transparent',
                        borderColor: colors.display,
                        marginTop: k % 2 ? 6 : 0,
                        transform: [{ rotate: k % 2 ? '12deg' : '-12deg' }],
                      },
                    ]}
                  />
                ))}
              </View>
              <Text style={{ color: colors.textSub, fontSize: 13 }}>
                Încă {left} {left === 1 ? 'bifă' : 'bifări'} de sport până acolo.
              </Text>
            </View>
          )}

          {/* Albumul cu vederi */}
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15, marginTop: 4 }}>Albumul cu vederi</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap }}>
            {PLACES.map((p, i) => {
              const open = i < reached;
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityLabel={open ? p.name : 'Loc blocat'}
                  onPress={() => setPicked(picked === i ? null : i)}
                  style={{ width: cardW, gap: 3, alignItems: 'center' }}>
                  <View
                    style={[
                      styles.card,
                      {
                        borderColor: picked === i ? colors.display : colors.cardBorder,
                        borderWidth: picked === i ? 2 : 1,
                        backgroundColor: colors.barTrack,
                      },
                    ]}>
                    {open ? (
                      <Place id={p.id} w={cardW - 6} />
                    ) : (
                      <View style={{ width: cardW - 6, height: ((cardW - 6) * H) / W, alignItems: 'center', justifyContent: 'center', opacity: 0.6 }}>
                        <Text style={{ color: colors.textSub, fontFamily: fonts.bold, fontSize: 16 }}>?</Text>
                      </View>
                    )}
                  </View>
                  <Text style={{ fontSize: 10, color: open ? colors.text : colors.textSub }} numberOfLines={1}>
                    {open ? p.name : `${(i + 1) * STEPS_PER_PLACE} bifări`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ color: colors.textSub, fontSize: 13 }}>{info}</Text>
          <Text style={{ color: colors.textSub, fontSize: 13 }}>
            {reached} din {PLACES.length} locuri · 7 bifări de sport = un loc nou
          </Text>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  window: { borderRadius: 16, borderWidth: 2, overflow: 'hidden', padding: 0 },
  path: { position: 'absolute', left: 0, right: 0, bottom: 4, height: 8, borderRadius: 4, backgroundColor: 'rgba(240,222,190,0.95)' },
  badge: {
    position: 'absolute',
    left: 8,
    top: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  step: { width: 13, height: 18, borderRadius: 7, borderWidth: 1.5 },
  card: { borderRadius: 8, padding: 2, overflow: 'hidden' },
});
