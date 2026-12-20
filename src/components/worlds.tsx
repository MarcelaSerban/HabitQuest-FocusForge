/**
 * Ajutoare de desen (Tri, Box) și Biblioteca din lumea lui Fluffy.
 * Celelalte jocuri au fișierele lor: Greenhouse (sera), HikeWorld (drumeția), HouseWorld (căsuța), SkyWorld (cerul).
 */
import { Pressable, View, type DimensionValue } from 'react-native';

import { Text } from '@/src/components/AppText';
import { ReadingFluffy } from '@/src/components/ReadingFluffy';
import { scarfFor } from '@/src/lib/game';
import { fonts, useAppTheme } from '@/src/theme';

/* ---------- Ajutoare de desen ---------- */

type Pos = { left?: DimensionValue; right?: DimensionValue; top?: DimensionValue; bottom?: DimensionValue };

/** Triunghi cu vârful în sus (din borduri). */
export function Tri({ w, h, color, ...pos }: Pos & { w: number; h: number; color: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        ...pos,
        width: 0,
        height: 0,
        borderLeftWidth: w / 2,
        borderRightWidth: w / 2,
        borderBottomWidth: h,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: color,
      }}
    />
  );
}

export function Box({ w, h, color, r = 0, ...pos }: Pos & { w: DimensionValue; h: DimensionValue; color: string; r?: number }) {
  return <View style={{ position: 'absolute', ...pos, width: w, height: h, borderRadius: r, backgroundColor: color }} />;
}

/** Linie între două puncte (în pixeli). */
export function Line({ x1, y1, x2, y2, color }: { x1: number; y1: number; x2: number; y2: number; color: string }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  const angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <View
      style={{
        position: 'absolute',
        left: (x1 + x2) / 2 - len / 2,
        top: (y1 + y2) / 2 - 0.75,
        width: len,
        height: 1.5,
        backgroundColor: color,
        transform: [{ rotate: `${angle}deg` }],
      }}
    />
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  const { colors } = useAppTheme();
  return <Text style={{ color: colors.textSub, fontSize: 13, lineHeight: 19 }}>{children}</Text>;
}

/* ---------- 📖 Biblioteca: cărțile terminate îi aduc eșarfe ---------- */

export function LibraryWorld({ count, finishedBooks, onOpen }: { count: number; finishedBooks: number; onOpen: () => void }) {
  const { colors } = useAppTheme();
  const scarf = scarfFor(finishedBooks);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <ReadingFluffy finished={finishedBooks} size={76} />
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ color: colors.text, fontSize: 15, lineHeight: 22 }}>
          {finishedBooks} {finishedBooks === 1 ? 'carte terminată' : 'cărți terminate'} · {count} {count === 1 ? 'zi' : 'zile'} de citit
        </Text>
        <Caption>
          {scarf.next ? `Eșarfa nouă la ${scarf.next} ${scarf.next === 1 ? 'carte' : 'cărți'}.` : 'Fluffy are toate eșarfele!'} O sesiune de
          citit bifează singură obiceiul.
        </Caption>
        <Pressable
          accessibilityRole="button"
          onPress={onOpen}
          style={{ alignSelf: 'flex-start', paddingHorizontal: 14, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent }}>
          <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 14 }}>📚 Deschide Biblioteca</Text>
        </Pressable>
      </View>
    </View>
  );
}
