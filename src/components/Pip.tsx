import { Image } from 'react-native';

type Props = { done: number; total: number; size?: number };

// Starea depinde de câte obiceiuri ai bifat azi:
// 0 bifate -> adormit (puțin estompat) | altfel -> normal
export function Pip({ done, total, size = 170 }: Props) {
  const sleepy = done === 0 || total === 0;
  return (
    <Image
      source={require('../../assets/images/pip.png')}
      style={{ width: size, height: size, opacity: sleepy ? 0.7 : 1 }}
      resizeMode="contain"
    />
  );
}