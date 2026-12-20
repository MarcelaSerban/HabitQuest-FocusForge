import { Text as RNText, type TextProps } from 'react-native';

import { fonts } from '@/src/theme';

/** Text cu fontul din model; un style primit mai târziu îl poate înlocui. */
export function Text({ style, ...rest }: TextProps) {
  return <RNText {...rest} style={[{ fontFamily: fonts.body }, style]} />;
}
