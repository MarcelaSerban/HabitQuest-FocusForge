import { Link, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/src/components/AppText';
import { Pip } from '@/src/components/Pip';
import { fonts, useAppTheme } from '@/src/theme';

/** Pagina pentru o adresă care nu există. */
export default function NotFoundScreen() {
  const { colors } = useAppTheme();
  return (
    <>
      <Stack.Screen options={{ title: 'Ups!' }} />
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <Pip done={0} total={0} size={120} />
        <Text style={[styles.title, { color: colors.text, fontFamily: fonts.bold }]}>Fluffy nu găsește pagina asta.</Text>
        <Link href="/" style={styles.link}>
          <Text style={{ color: colors.accent, fontFamily: fonts.bold, fontSize: 15 }}>Înapoi la „Astăzi”</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 8 },
  title: { fontSize: 18 },
  link: { marginTop: 10, paddingVertical: 12 },
});
