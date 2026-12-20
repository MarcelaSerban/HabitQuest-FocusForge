import * as Haptics from 'expo-haptics';
import { Stack, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { GradientBg } from '@/src/components/GradientBg';
import { ReadingFluffy } from '@/src/components/ReadingFluffy';
import {
  addReward,
  claimReward,
  getCoins,
  getRewards,
  removeReward,
  unclaimReward,
  type Coins,
  type Reward,
} from '@/src/database/rewards';
import { countFinished } from '@/src/database/reading';
import { confirmDelete } from '@/src/lib/confirm';
import { COINS_PER_BOOK, PAGES_PER_COIN } from '@/src/lib/coins';
import { getToday } from '@/src/lib/dates';
import { fonts, useAppTheme } from '@/src/theme';

export default function RewardsScreen() {
  const db = useSQLiteContext();
  const { colors } = useAppTheme();

  const [coins, setCoins] = useState<Coins>({ earned: 0, spent: 0, balance: 0 });
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [finished, setFinished] = useState(0);
  const [name, setName] = useState('');
  const [priceText, setPriceText] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    setCoins(await getCoins(db));
    setRewards(await getRewards(db));
    setFinished(await countFinished(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const add = async () => {
    const price = parseInt(priceText, 10);
    if (!name.trim()) return setError('Scrie ce vrei să-ți cumperi.');
    if (!Number.isFinite(price) || price <= 0) return setError('Scrie prețul în monede (un număr mai mare ca 0).');
    await addReward(db, name.trim(), price);
    setName('');
    setPriceText('');
    setError('');
    load();
  };

  const buy = async (r: Reward) => {
    if (await claimReward(db, r.id, getToday().dateKey)) {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMessage(`🎉 Ți-ai luat: ${r.name}!`);
    }
    load();
  };

  const undo = async (r: Reward) => {
    await unclaimReward(db, r.id);
    setMessage('');
    load();
  };

  const remove = (r: Reward) =>
    confirmDelete('Ștergi recompensa?', `„${r.name}” va fi ștearsă din magazin.`, async () => {
      await removeReward(db, r.id);
      load();
    });

  const card = [styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <GradientBg />
      <Stack.Screen
        options={{
          title: 'Magazinul tău',
          headerStyle: { backgroundColor: colors.gradient[0] },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: fonts.display, fontSize: 28, color: colors.display },
        }}
      />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 14 }}>
        <View style={[styles.hero, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <ReadingFluffy finished={finished} size={84} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: fonts.display, fontSize: 56, lineHeight: 60, color: colors.display }}>🪙 {coins.balance}</Text>
            <Text style={{ color: colors.textSub, fontSize: 13 }}>
              {PAGES_PER_COIN} pagini citite = 1 monedă · o carte terminată = +{COINS_PER_BOOK} monede
            </Text>
          </View>
        </View>

        {!!message && (
          <View style={card}>
            <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' }}>{message}</Text>
          </View>
        )}

        <Text style={{ color: colors.text, fontSize: 22 }}>Recompensele tale</Text>
        {rewards.length === 0 && (
          <Text style={{ color: colors.textSub }}>Nicio recompensă încă. Scrie mai jos ce vrei să-ți iei.</Text>
        )}

        {rewards.map((r) => {
          const got = !!r.claimed_at;
          const can = coins.balance >= r.price;
          return (
            <View key={r.id} style={[card, { opacity: got ? 0.7 : 1 }]}>
              <View style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontFamily: fonts.bold, fontSize: 17 }}>{r.name}</Text>
                  <Text style={{ color: colors.textSub, fontSize: 13 }}>
                    {got ? `✓ luată pe ${r.claimed_at}` : `🪙 ${r.price} monede`}
                  </Text>
                </View>
                <Pressable hitSlop={10} accessibilityLabel={`Șterge ${r.name}`} onPress={() => remove(r)}>
                  <Text style={{ color: colors.textSub, fontSize: 18 }}>🗑</Text>
                </Pressable>
              </View>
              {got ? (
                <Pressable onPress={() => undo(r)} style={{ alignSelf: 'flex-start' }}>
                  <Text style={{ color: colors.textSub, fontSize: 13, textDecorationLine: 'underline' }}>Anulează cumpărarea</Text>
                </Pressable>
              ) : (
                <>
                  <View style={[styles.track, { backgroundColor: colors.barTrack }]}>
                    <View
                      style={{
                        height: '100%',
                        width: `${Math.min(100, (coins.balance / r.price) * 100)}%`,
                        backgroundColor: colors.bar,
                        borderRadius: 5,
                      }}
                    />
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    disabled={!can}
                    onPress={() => buy(r)}
                    style={[styles.buy, { backgroundColor: can ? colors.accent : colors.barTrack }]}>
                    <Text style={{ color: can ? colors.onAccent : colors.textSub, fontFamily: fonts.bold, fontSize: 15 }}>
                      {can ? 'Cumpără' : `Mai ai nevoie de ${r.price - coins.balance} monede`}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>
          );
        })}

        <Text style={{ color: colors.text, fontSize: 22, marginTop: 6 }}>Recompensă nouă</Text>
        <View style={card}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Ce vrei să-ți iei? (ex. o înghețată)"
            placeholderTextColor={colors.textSub}
            style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, fontFamily: fonts.body }]}
          />
          <TextInput
            value={priceText}
            onChangeText={setPriceText}
            placeholder="Preț în monede"
            placeholderTextColor={colors.textSub}
            keyboardType="number-pad"
            style={[styles.input, { color: colors.text, borderColor: colors.cardBorder, fontFamily: fonts.body }]}
          />
          {!!error && <Text style={{ color: '#EF4444' }}>{error}</Text>}
          <Pressable onPress={add} style={[styles.buy, { backgroundColor: colors.accent }]}>
            <Text style={{ color: colors.onAccent, fontFamily: fonts.bold, fontSize: 16 }}>Adaugă în magazin</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, borderWidth: 1 },
  card: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  buy: { height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  input: { height: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, fontSize: 16 },
});
