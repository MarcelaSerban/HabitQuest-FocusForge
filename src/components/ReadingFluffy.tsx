import { Image } from 'react-native';

import { Pip } from '@/src/components/Pip';

type Props = { finished: number; size?: number };

// Fluffy cu eșarfă desenată direct pe imagine; culoarea depinde de câte cărți ai terminat.
const SCARVES = {
  yellow: require('../../assets/images/pip-scarf-yellow.png'),
  pink: require('../../assets/images/pip-scarf-pink.png'),
  purple: require('../../assets/images/pip-scarf-purple.png'),
  teal: require('../../assets/images/pip-scarf-teal.png'),
};

/** Imaginea lui Fluffy cu eșarfa câștigată de la cărți (sau fără eșarfă, dacă n-ai terminat încă nicio carte). */
export function fluffyImage(finished: number) {
  if (finished < 1) return require('../../assets/images/pip.png');
  return finished >= 10 ? SCARVES.teal : finished >= 5 ? SCARVES.purple : finished >= 3 ? SCARVES.pink : SCARVES.yellow;
}

export function ReadingFluffy({ finished, size = 140 }: Props) {
  if (finished < 1) return <Pip done={1} total={1} size={size} />;
  const source = finished >= 10 ? SCARVES.teal : finished >= 5 ? SCARVES.purple : finished >= 3 ? SCARVES.pink : SCARVES.yellow;
  return <Image source={source} style={{ width: size, height: size }} resizeMode="contain" />;
}
