import type { ReactNode } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { fonts, useAppTheme } from '@/src/theme';

type Props = { value: number; total: number; label: string; children: ReactNode };

/** Cifra mare cu eticheta dedesubt și Fluffy în dreapta; la fel pe Astăzi, 90 zile și Bibliotecă. */
export function ScoreHero({ value, total, label, children }: Props) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const numScale = width < 420 ? 0.72 : 1;
  return (
    <View style={styles.hero}>
      <View style={{ flex: 1 }}>
        <Text
          numberOfLines={1}
          style={[styles.bigNum, { color: colors.display, fontFamily: fonts.display, fontSize: 96 * numScale, lineHeight: 104 * numScale }]}>
          {value}/<Text style={{ fontSize: 76 * numScale }}>{total}</Text>
        </Text>
        <Text style={[styles.sub, { color: colors.text, fontFamily: fonts.display }]}>{label}</Text>
      </View>
      <View style={styles.pipWrap}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 0, marginBottom: 16 },
  pipWrap: { width: 150, height: 150, alignItems: 'center', justifyContent: 'center', marginRight: 6 },
  bigNum: { fontSize: 150, lineHeight: 160, letterSpacing: 2 },
  sub: { fontSize: 24, letterSpacing: 1, marginTop: -6 },
});
