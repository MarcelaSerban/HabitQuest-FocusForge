import { Montserrat_500Medium, Montserrat_700Bold } from '@expo-google-fonts/montserrat';
import { Oswald_300Light } from '@expo-google-fonts/oswald';
import { useFonts } from 'expo-font';
import { Tabs, router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';

import { fonts, useAppTheme } from '@/src/theme';

/** Bara de jos: pastilă plutitoare, cu tab activ rotunjit și etichete întregi. */
function MyTabBar({ state, descriptors }: any) {
  const { colors } = useAppTheme();
  return (
    <View
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        bottom: 18,
        height: 70,
        flexDirection: 'row',
        alignItems: 'center',
        padding: 6,
        gap: 6,
        borderRadius: 26,
        borderWidth: 1,
        borderColor: colors.glassBorder,
        backgroundColor: colors.tabBg,
        shadowColor: '#2F7F88',
        shadowOpacity: 0.18,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 8 },
        elevation: 8,
      }}>
      {state.routes.map((route: any, index: number) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const color = focused ? colors.display : colors.textSub;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={{ selected: focused }}
            onPress={() => {
             if (!focused) router.navigate((route.name === 'index' ? '/' : `/${route.name}`) as any);
            }}
            style={{
              flex: 1,
              height: '100%',
              borderRadius: 20,
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              backgroundColor: focused ? colors.tabActive : 'transparent',
            }}>
            {options.tabBarIcon?.({ focused, color, size: 24 })}
            <Text style={{ color, fontFamily: fonts.body, fontSize: 12 }}>{options.title ?? route.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabLayout() {
  const { colors } = useAppTheme();
  const [loaded] = useFonts({ Oswald_300Light, Montserrat_500Medium, Montserrat_700Bold });
  if (!loaded) return null;

  return (
    <Tabs
      tabBar={(props) => <MyTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.bold },
        headerShadowVisible: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Astăzi',
          headerShown: false,
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'calendar', android: 'today', web: 'today' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="lockin"
        options={{
          title: '90 zile',
          headerShown: false,
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'flag', android: 'flag', web: 'flag' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Obiceiuri',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'square.stack.3d.up', android: 'layers', web: 'layers' }} tintColor={color} size={24} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Progres',
          tabBarIcon: ({ color }) => (
            <SymbolView name={{ ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' }} tintColor={color} size={24} />
          ),
        }}
      />
    </Tabs>
  );
}