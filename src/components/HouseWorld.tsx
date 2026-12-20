/**
 * Camera lui Fluffy: cu monedele câștigate din obiceiurile bifate îți iei din magazin lucruri la alegere,
 * care apar la locul lor în cameră.
 * Locurile goale din cameră au „?”.
 * Totul e desenat din forme simple, fără imagini de pe internet.
 */
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { B, Dot } from '@/src/components/Greenhouse';
import { getRoomState, type RoomState } from '@/src/database/room';
import { COINS_PER_ITEM, ROOM_ITEMS, type ItemId } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

// Camera e desenată într-o cutie de 120×80 și apoi mărită.
const RW = 120;
const RH = 80;
const FLOOR = 58;

/** Locul fiecărui lucru în cameră (în coordonatele camerei). Desenul lui e făcut în cutia lui de w×h. */
const SPOTS: Record<ItemId, { x: number; y: number; w: number; h: number }> = {
  garland: { x: 4, y: 1, w: 112, h: 7 },
  clock: { x: 6, y: 10, w: 12, h: 12 },
  painting: { x: 22, y: 12, w: 22, h: 16 },
  window: { x: 50, y: 10, w: 26, h: 24 },
  shelf: { x: 82, y: 12, w: 32, h: 11 },
  lamp: { x: 4, y: 28, w: 12, h: 40 },
  armchair: { x: 16, y: 44, w: 28, h: 24 },
  plant: { x: 58, y: 44, w: 14, h: 24 },
  bed: { x: 78, y: 44, w: 40, h: 24 },
  teddy: { x: 84, y: 41, w: 12, h: 13 },
  rug: { x: 24, y: 67, w: 60, h: 10 },
  cushion: { x: 23, y: 50, w: 14, h: 8 },
};

/** Desenul unui lucru, în cutia lui (0…w, 0…h). */
const FLOWER_COLORS = ['#F4A6C0', '#F2C24A', '#FFFFFF', '#B79BE0', '#F28B82'];

function ItemArt({ id, flowers = 0 }: { id: ItemId; flowers?: number }) {
  switch (id) {
    case 'rug':
      return (
        <>
          <B x={0} y={0} w={60} h={10} r={5} c="#6FA8C4" />
          <B x={4} y={2} w={52} h={6} r={3} c="#9CCBDC" />
          <B x={14} y={4.3} w={32} h={1.4} r={1} c="#6FA8C4" />
        </>
      );
    case 'lamp':
      return (
        <>
          <Dot x={6} y={7} d={16} c="rgba(242,201,92,0.3)" />
          <B x={5.3} y={10} w={1.4} h={28} c="#5C4A3A" />
          <B x={2} y={37} w={8} h={3} r={1.5} c="#5C4A3A" />
          <B x={0} y={0} w={12} h={11} r={3} c="#F2C879" />
          <B x={0} y={9} w={12} h={2} r={1} c="#E0A84A" />
        </>
      );
    case 'armchair':
      return (
        <>
          <B x={3} y={0} w={22} h={16} r={6} c="#5FA8B0" />
          <B x={3} y={12} w={22} h={8} r={3} c="#4E949C" />
          <B x={0} y={8} w={6} h={13} r={3} c="#5FA8B0" />
          <B x={22} y={8} w={6} h={13} r={3} c="#5FA8B0" />
          <B x={4} y={20} w={2} h={4} c="#5C4A3A" />
          <B x={22} y={20} w={2} h={4} c="#5C4A3A" />
        </>
      );
    case 'painting':
      return (
        <>
          <B x={0} y={0} w={22} h={16} r={1.5} c="#B07446" />
          <B x={2} y={2} w={18} h={12} c="#D6EEF8" />
          <View style={{ position: 'absolute', left: 4, top: 5, width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#7FA88E' }} />
          <Dot x={16} y={6} d={4} c="#F2C95C" />
        </>
      );
    case 'plant':
      return (
        <>
          <B x={1} y={3} w={6} h={13} r={3} c="#4E9F5D" rot={-25} />
          <B x={7} y={1} w={6} h={14} r={3} c="#6DBA7A" rot={22} />
          <B x={4} y={0} w={5} h={14} r={2.5} c="#5DA36A" />
          <B x={3} y={15} w={8} h={9} r={2} c="#C98A5A" />
          <B x={2} y={14} w={10} h={2.5} r={1} c="#B07446" />
        </>
      );
    case 'shelf':
      return (
        <>
          {[
            [1, 6, '#E0848F'],
            [5, 8, '#5FA8B0'],
            [9, 7, '#F2C24A'],
            [13, 8, '#9B8AD9'],
            [17, 6, '#6DBA7A'],
          ].map(([x, h, c], k) => (
            <B key={k} x={x as number} y={8.5 - (h as number)} w={3.5} h={h as number} r={0.6} c={c as string} />
          ))}
          <B x={22} y={3} w={3.5} h={7} r={0.6} c="#E0848F" rot={20} />
          <Dot x={29} y={6} d={4} c="#88D8DE" />
          <B x={0} y={8.5} w={32} h={2.5} r={1} c="#8A6243" />
        </>
      );
    case 'cushion':
      return (
        <>
          <B x={0} y={0} w={14} h={8} r={4} c="#F2C24A" />
          <Dot x={7} y={4} d={2} c="#D9A83A" />
        </>
      );
    case 'clock':
      return (
        <>
          <Dot x={6} y={6} d={12} c="#5C4A3A" />
          <Dot x={6} y={6} d={10} c="#FFFFFF" />
          <B x={5.4} y={2.5} w={1.2} h={4} r={0.6} c="#3A3A3A" />
          <B x={6} y={5.4} w={3} h={1.2} r={0.6} c="#3A3A3A" />
          <Dot x={6} y={6} d={1.6} c="#E0505F" />
        </>
      );
    case 'window':
      return (
        <>
          <B x={2} y={2} w={22} h={21} c="#FFFFFF" />
          <B x={4} y={4} w={18} h={17} c="#BFE3F1" />
          <Dot x={17} y={9} d={5} c="#FFFFFF" />
          <B x={12.4} y={4} w={1.2} h={17} c="#FFFFFF" />
          <B x={4} y={11.9} w={18} h={1.2} c="#FFFFFF" />
          {Array.from({ length: Math.min(flowers, 5) }, (_, k) => (
            <View key={k}>
              <B x={8.2 + k * 2.4} y={15.5} w={0.7} h={5} c="#5DA36A" />
              <Dot x={8.55 + k * 2.4} y={15} d={2.6} c={FLOWER_COLORS[k % FLOWER_COLORS.length]} />
            </View>
          ))}
          <B x={7.5} y={19.8} w={11} h={1.8} r={0.6} c="#8A6243" />
          <B x={0} y={1} w={7} h={23} r={2} c="#E0848F" />
          <B x={19} y={1} w={7} h={23} r={2} c="#E0848F" />
          <B x={-1} y={0} w={28} h={2} r={1} c="#8A6243" />
        </>
      );
    case 'bed':
      return (
        <>
          <B x={34} y={0} w={6} h={24} r={2} c="#8A6243" />
          <B x={0} y={12} w={36} h={8} r={2} c="#B07446" />
          <B x={0} y={8} w={36} h={6} r={2} c="#FFFFFF" />
          <B x={0} y={9} w={25} h={8} r={2} c="#7FB3C8" />
          <B x={4} y={12} w={17} h={1.2} r={0.6} c="#9CCBDC" />
          <B x={27} y={5} w={7} h={5} r={2} c="#F3E9DD" />
          <B x={1} y={20} w={2.5} h={4} c="#5C4A3A" />
          <B x={31} y={20} w={2.5} h={4} c="#5C4A3A" />
        </>
      );
    case 'teddy':
      return (
        <>
          <Dot x={2.6} y={1.9} d={3.6} c="#B87E4E" />
          <Dot x={2.6} y={1.9} d={1.9} c="#E8C9A0" />
          <Dot x={9.4} y={1.9} d={3.6} c="#B87E4E" />
          <Dot x={9.4} y={1.9} d={1.9} c="#E8C9A0" />
          <B x={1.4} y={10.3} w={4.2} h={2.7} r={1.4} c="#B87E4E" />
          <B x={6.4} y={10.3} w={4.2} h={2.7} r={1.4} c="#B87E4E" />
          <B x={2.5} y={11.2} w={2} h={1.3} r={0.65} c="#E8C9A0" />
          <B x={7.5} y={11.2} w={2} h={1.3} r={0.65} c="#E8C9A0" />
          <B x={0.1} y={6.6} w={3} h={4.2} r={1.5} rot={18} c="#B87E4E" />
          <B x={8.9} y={6.6} w={3} h={4.2} r={1.5} rot={-18} c="#B87E4E" />
          <B x={2.3} y={6.2} w={7.4} h={6.6} r={3.4} c="#C98A5A" />
          <B x={3.9} y={7.9} w={4.2} h={4} r={2} c="#E8C9A0" />
          <B x={1.8} y={1} w={8.4} h={6.6} r={3.3} c="#C98A5A" />
          <B x={4.2} y={4} w={3.6} h={2.7} r={1.35} c="#E8C9A0" />
          <Dot x={4.3} y={3.3} d={1.1} c="#3A3A3A" />
          <Dot x={7.7} y={3.3} d={1.1} c="#3A3A3A" />
          <Dot x={6} y={4.6} d={1.4} c="#3A3A3A" />
          <Dot x={5} y={7.3} d={1.6} c="#D9668A" />
          <Dot x={7} y={7.3} d={1.6} c="#D9668A" />
          <Dot x={6} y={7.3} d={0.9} c="#B0466F" />
        </>
      );
    case 'garland':
      return (
        <>
          <B x={0} y={2} w={112} h={0.8} c="#5C4A3A" />
          {Array.from({ length: 13 }, (_, k) => (
            <Dot key={k} x={4 + k * 8.7} y={4 + (k % 2) * 1.2} d={3.4} c={['#F2C95C', '#E0848F', '#88D8DE', '#9B8AD9'][k % 4]} />
          ))}
        </>
      );
  }
}

/** Un lucru desenat micșorat, ca să încapă în `maxW`×`maxH` (pentru lista din magazin). */
export function Fit({ id, maxW, maxH }: { id: ItemId; maxW: number; maxH: number }) {
  const { w, h } = SPOTS[id];
  const k = Math.min(maxW / w, maxH / h);
  return (
    <View style={{ width: w * k, height: h * k }}>
      <View style={{ position: 'absolute', left: (w * k - w) / 2, top: (h * k - h) / 2, width: w, height: h, transform: [{ scale: k }] }}>
        <ItemArt id={id} />
      </View>
    </View>
  );
}

/** Camera lui Fluffy, cu lucrurile cumpărate până acum și conturul celor care urmează. */
export function Room({ width, owned: ownedIds, flowers = 0 }: { width: number; owned: ItemId[]; flowers?: number }) {
  const k = width / RW;
  const owned = new Set<ItemId>(ownedIds);
  return (
    <View style={{ width, height: RH * k, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', left: (width - RW) / 2, top: (RH * k - RH) / 2, width: RW, height: RH, transform: [{ scale: k }] }}>
        {/* perete și podea */}
        <B x={0} y={0} w={RW} h={FLOOR} c="#F3E9DD" />
        <B x={0} y={FLOOR - 2} w={RW} h={2} c="#E2D2BC" />
        <B x={0} y={FLOOR} w={RW} h={RH - FLOOR} c="#D8B98F" />
        {[64, 71].map((y) => (
          <B key={y} x={0} y={y} w={RW} h={0.6} c="#C9A77A" />
        ))}
        {ROOM_ITEMS.map((it) => {
          const s = SPOTS[it.id];
          return owned.has(it.id) ? (
            <View key={it.id} style={{ position: 'absolute', left: s.x, top: s.y, width: s.w, height: s.h }}>
              <ItemArt id={it.id} flowers={flowers} />
            </View>
          ) : (
            <View key={it.id} style={[styles.empty, { left: s.x, top: s.y, width: s.w, height: s.h }]}>
              {s.h >= 8 ? <Text style={{ fontSize: Math.min(6, s.h * 0.6), lineHeight: Math.min(7, s.h * 0.8), color: 'rgba(110,90,70,0.6)', fontFamily: fonts.bold }}>?</Text> : null}
            </View>
          );
        })}
      </View>
      <Image
        source={require('../../assets/images/pip.png')}
        style={{ position: 'absolute', left: width * 0.33, bottom: RH * k * 0.08, width: width * 0.2, height: width * 0.2 }}
        resizeMode="contain"
      />
    </View>
  );
}

/** Purcelușul-pușculiță. */
export function PiggyBank({ size = 56 }: { size?: number }) {
  const k = size / 40;
  return (
    <View style={{ width: size, height: size * 0.8 }}>
      <View style={{ position: 'absolute', left: (size - 40) / 2, top: (size * 0.8 - 32) / 2, width: 40, height: 32, transform: [{ scale: k }] }}>
        <B x={9} y={24} w={5} h={7} r={2} c="#E08AA4" />
        <B x={25} y={24} w={5} h={7} r={2} c="#E08AA4" />
        <B x={4} y={6} w={32} h={22} r={11} c="#F4A6C0" />
        <View style={{ position: 'absolute', left: 9, top: 2, width: 0, height: 0, borderLeftWidth: 4, borderRightWidth: 4, borderBottomWidth: 7, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: '#E08AA4' }} />
        <B x={32} y={13} w={7} h={8} r={3.5} c="#E08AA4" />
        <Dot x={35} y={16} d={1.4} c="#B0566F" />
        <Dot x={35} y={18.5} d={1.4} c="#B0566F" />
        <Dot x={27} y={12} d={2} c="#3A3A3A" />
        <B x={14} y={7.5} w={9} h={2} r={1} c="#B0566F" />
        <B x={0} y={14} w={5} h={2} r={1} c="#E08AA4" rot={-30} />
      </View>
    </View>
  );
}

/** Camera lui Fluffy și drumul spre magazin: fiecare obicei bifat aduce o monedă. */
export function HouseWorld() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { colors } = useAppTheme();
  const [width, setWidth] = useState(0);
  const [room, setRoom] = useState<RoomState>({ owned: [], reading: [], balance: 0, flowers: 0 });

  useFocusEffect(
    useCallback(() => {
      getRoomState(db).then(setRoom);
    }, [db]),
  );

  const allDone = room.owned.length >= ROOM_ITEMS.length;

  return (
    <View style={{ gap: 10 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <>
          <View style={[styles.frame, { borderColor: colors.cardBorder }]}>
            <Room width={width - 4} owned={room.owned} flowers={room.flowers} />
          </View>

          <View style={[styles.bank, { borderColor: colors.cardBorder }]}>
            <PiggyBank />
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 15 }}>
                {allDone ? 'Camera lui Fluffy e gata! 🏠' : `🪙 ${room.balance} monede`}
              </Text>
              <Text style={{ color: colors.textSub, fontSize: 13 }}>
                {room.owned.length} din {ROOM_ITEMS.length} lucruri · un lucru costă {COINS_PER_ITEM} monede
              </Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => router.push('/shop' as any)}
            style={[styles.shopBtn, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 15 }}>🛒 Magazinul lui Fluffy</Text>
          </Pressable>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { borderRadius: 16, borderWidth: 2, overflow: 'hidden' },
  empty: {
    position: 'absolute',
    borderWidth: 0.6,
    borderStyle: 'dashed',
    borderColor: 'rgba(110,90,70,0.45)',
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bank: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderRadius: 14, padding: 10 },
  shopBtn: { height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
