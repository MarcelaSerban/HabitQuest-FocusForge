import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { Room } from '@/src/components/HouseWorld';
import type { RoomState } from '@/src/database/room';
import { COINS_PER_ITEM, ROOM_ITEMS } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

function statusText({ owned, balance }: RoomState) {
  if (owned.length >= ROOM_ITEMS.length) return 'Camera lui Fluffy e gata! 🏠';
  if (balance >= COINS_PER_ITEM) return `Ai ${balance} monede: poți cumpăra ceva din magazin 🛒`;
  return `${owned.length} din ${ROOM_ITEMS.length} lucruri · încă ${COINS_PER_ITEM - balance} monede`;
}

/** Prima pagină: camera lui Fluffy, goală la început, care se umple cu ce cumperi din magazin. La fereastră cresc florile. */
export function HouseCard({ room, onPress }: { room: RoomState; onPress?: () => void }) {
  const { colors } = useAppTheme();
  const [w, setW] = useState(0);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Camera lui Fluffy"
      onPress={onPress}
      style={[styles.card, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
      <View style={styles.head}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16 }}>Camera lui Fluffy</Text>
          <Text style={{ color: colors.textSub, fontSize: 13 }}>{statusText(room)}</Text>
        </View>
        <Text style={{ color: colors.display, fontFamily: fonts.bold, fontSize: 14 }}>🛒 Magazin ›</Text>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.frame, { borderColor: colors.cardBorder }]}>
        {w > 0 ? <Room width={w - 4} owned={room.owned} flowers={room.flowers} /> : <View style={{ height: 120 }} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, borderWidth: 1, padding: 8, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 6, paddingTop: 4 },
  frame: { borderRadius: 16, borderWidth: 2, overflow: 'hidden' },
});
