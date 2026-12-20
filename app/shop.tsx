import * as Haptics from 'expo-haptics';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/src/components/AppText';
import { GradientBg } from '@/src/components/GradientBg';
import { Fit, PiggyBank, Room } from '@/src/components/HouseWorld';
import { buyItem, getRoomState, type RoomState } from '@/src/database/room';
import { getToday } from '@/src/lib/dates';
import { COINS_PER_ITEM, READING_ITEMS, ROOM_ITEMS, type ItemId, type ReadingItemId } from '@/src/lib/lockin';
import { fonts, useAppTheme } from '@/src/theme';

const PER_ROW = 3;
const GAP = 10;

export default function ShopScreen() {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [width, setWidth] = useState(0);
  const [room, setRoom] = useState<RoomState>({ owned: [], reading: [], balance: 0, flowers: 0 });
  const [message, setMessage] = useState('');
  const [preview, setPreview] = useState(false);

  const load = useCallback(async () => {
    setRoom(await getRoomState(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const buy = async (id: ItemId | ReadingItemId) => {
    if (await buyItem(db, id, getToday().dateKey)) {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const it = [...ROOM_ITEMS, ...READING_ITEMS].find((x) => x.id === id)!;
      setMessage(`🎉 Fluffy și-a luat ${it.got}!`);
    }
    load();
  };

  const cellW = width > 0 ? (width - GAP * (PER_ROW - 1)) / PER_ROW : 0;
  const cell = (id: ItemId | ReadingItemId, name: string, has: boolean, ownedLabel: string, icon?: string) => {
    const can = !has && room.balance >= COINS_PER_ITEM;
    return (
      <View key={id} style={{ width: cellW, gap: 4, alignItems: 'center' }}>
        <View
          style={[
            styles.thumb,
            { height: cellW * 0.7, backgroundColor: '#F3E9DD', borderColor: colors.cardBorder, opacity: has ? 0.6 : 1 },
          ]}>
          {icon ? <Text style={{ fontSize: 34 }}>{icon}</Text> : <Fit id={id as ItemId} maxW={cellW - 16} maxH={cellW * 0.7 - 14} />}
        </View>
        <Text style={{ color: colors.text, fontSize: 12 }} numberOfLines={1}>
          {name}
        </Text>
        {has ? (
          <Text style={{ color: colors.textSub, fontSize: 12 }}>✓ {ownedLabel}</Text>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Cumpără ${name}`}
            disabled={!can}
            onPress={() => buy(id)}
            style={[styles.buy, { backgroundColor: can ? colors.accent : colors.barTrack }]}>
            <Text style={{ color: can ? colors.onAccent : colors.textSub, fontFamily: fonts.bold, fontSize: 12 }}>
              🪙 {COINS_PER_ITEM}
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  const card = [styles.card, { backgroundColor: colors.glass, borderColor: colors.glassBorder }];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 60, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Înapoi" onPress={() => router.back()} hitSlop={10}>
            <Text style={{ color: colors.text, fontSize: 30 }}>←</Text>
          </Pressable>
          <Text style={{ color: colors.display, fontFamily: fonts.display, fontSize: 38, letterSpacing: 0.5 }} numberOfLines={1}>
            Magazinul lui Fluffy
          </Text>
        </View>
        <View style={card} onLayout={(e) => setWidth(e.nativeEvent.layout.width - 28)}>
          {width > 0 ? (
            <View style={[styles.frame, { borderColor: colors.cardBorder }]}>
              <Room width={width - 4} owned={preview ? ROOM_ITEMS.map((it) => it.id) : room.owned} flowers={room.flowers} />
            </View>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => setPreview((p) => !p)}
            style={[styles.previewBtn, { borderColor: colors.cardBorder }]}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 13 }}>
              {preview ? 'Înapoi la camera mea' : '👁 Vezi camera completă'}
            </Text>
          </Pressable>
          <View style={styles.bank}>
            <PiggyBank />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.display, fontSize: 44, lineHeight: 48, color: colors.display }}>🪙 {room.balance}</Text>
              <Text style={{ color: colors.textSub, fontSize: 13 }}>
                Un obicei bifat = 1 monedă · o sesiune de citit = +2 · o carte terminată = +10 · un lucru costă {COINS_PER_ITEM}
              </Text>
            </View>
          </View>
        </View>

        {!!message && (
          <View style={card}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' }}>{message}</Text>
          </View>
        )}

        <Text style={{ color: colors.text, fontSize: 22 }}>Pentru cameră</Text>
        <View style={styles.grid}>{ROOM_ITEMS.map((it) => cell(it.id, it.name, room.owned.includes(it.id), 'în cameră'))}</View>

        <Text style={{ color: colors.text, fontSize: 22, marginTop: 6 }}>Pentru Fluffy când citește</Text>
        <View style={styles.grid}>{READING_ITEMS.map((it) => cell(it.id, it.name, room.reading.includes(it.id), 'la Fluffy', it.icon))}</View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, borderWidth: 1, padding: 14, gap: 12 },
  frame: { borderRadius: 16, borderWidth: 2, overflow: 'hidden' },
  previewBtn: { alignSelf: 'center', paddingHorizontal: 14, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bank: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  thumb: { width: '100%', borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  buy: { height: 32, minWidth: 64, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
