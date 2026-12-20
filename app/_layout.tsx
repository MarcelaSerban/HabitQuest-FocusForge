import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useEffect } from 'react';
import { View } from 'react-native';
import 'react-native-reanimated';

import { migrateDbIfNeeded } from '@/src/database/db';
import { ensureNotificationPermission, setupNotificationHandler } from '@/src/lib/notifications';
import { setHabitDb } from '@/src/store/useHabitStore';
import { AppThemeProvider, useAppTheme } from '@/src/theme';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // La reîncărcarea unei pagini (ex. /habit-form) rămâne un buton „înapoi” către file.
  anchor: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();
setupNotificationHandler();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  // Cerem permisiunea pentru notificări la pornirea aplicației.
  useEffect(() => {
    ensureNotificationPermission();
  }, []);

  if (!loaded) {
    return null;
  }

  return (
    <SQLiteProvider databaseName="focusforge.db" onInit={migrateDbIfNeeded}>
      <AppThemeProvider>
        <RootLayoutNav />
      </AppThemeProvider>
    </SQLiteProvider>
  );
}

function RootLayoutNav() {
  const { colors } = useAppTheme();
  // Dăm store-ului Zustand conexiunea la baza de date, înainte să se deseneze ecranele.
  setHabitDb(useSQLiteContext());

  return (
    <ThemeProvider value={colors.mode === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colors.mode === 'dark' ? 'light' : 'dark'} />
      {/* Pe laptop (web) păstrăm aplicația într-o coloană îngustă, ca pe telefon. */}
      <View style={{ flex: 1, backgroundColor: colors.mode === 'dark' ? '#030712' : '#CBD5E1' }}>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: 480,
          alignSelf: 'center',
          backgroundColor: colors.bg,
          overflow: 'hidden',
          borderLeftWidth: 1,
          borderRightWidth: 1,
          borderColor: colors.cardBorder,
        }}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="habit-detail" options={{ title: 'Detalii obicei' }} />
        <Stack.Screen name="habit-form" options={{ presentation: 'modal' }} />
      </Stack>
      </View>
      </View>
    </ThemeProvider>
  );
}
