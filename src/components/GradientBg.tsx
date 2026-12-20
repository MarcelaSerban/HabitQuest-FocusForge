import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';

import { useAppTheme } from '@/src/theme';

/** Fundalul degrade (mentă → roz), pe diagonală ca în model. */
export function GradientBg() {
  const { colors } = useAppTheme();
  return (
    <LinearGradient
      colors={colors.gradient}
      start={{ x: 0.15, y: 0 }}
      end={{ x: 0.85, y: 1 }}
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
    />
  );
}
