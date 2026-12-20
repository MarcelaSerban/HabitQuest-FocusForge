import { useEffect, useRef } from 'react';
import { Animated, Image, Platform, StyleSheet, View } from 'react-native';

import { fluffyImage } from '@/src/components/ReadingFluffy';
import type { AccessoryId } from '@/src/lib/lockin';

type Props = {
  size?: number;
  /** Câte cărți ai terminat: Fluffy poartă eșarfa de la Bibliotecă. */
  finishedBooks?: number;
  accessory: AccessoryId | null;
  /** 'sleepy' = n-ai bifat nimic azi, 'ok' = ai început, 'happy' = ziua e reușită (sare de bucurie). */
  mood: 'sleepy' | 'ok' | 'happy';
};

/** Fluffy din provocarea de 90 de zile, cu accesoriul câștigat desenat deasupra (doar forme simple, fără imagini). */
export function LockinFluffy({ size = 150, finishedBooks = 0, accessory, mood }: Props) {
  const hop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (mood !== 'happy') {
      hop.setValue(0);
      return;
    }
    const nativeDriver = Platform.OS !== 'web';
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(hop, { toValue: -size * 0.08, duration: 260, useNativeDriver: nativeDriver }),
        Animated.timing(hop, { toValue: 0, duration: 260, useNativeDriver: nativeDriver }),
        Animated.delay(900),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, hop, size]);

  return (
    <Animated.View style={{ width: size, height: size, transform: [{ translateY: hop }] }}>
      <Image
        source={fluffyImage(finishedBooks)}
        style={{ width: size, height: size, opacity: mood === 'sleepy' ? 0.7 : 1 }}
        resizeMode="contain"
      />
      {mood !== 'sleepy' ? <Smile s={size} /> : null}
      {accessory === 'beanie' ? <Beanie s={size} /> : null}
      {accessory === 'glasses' ? <Sunglasses s={size} /> : null}
      {accessory === 'crown' ? <Crown s={size} /> : null}
    </Animated.View>
  );
}

/* ---------- Gura: aceeași liniuță mică din imagine, dar întoarsă în sus (zâmbet) ---------- */

function Smile({ s }: { s: number }) {
  const w = s * 0.038;
  const h = s * 0.016;
  const t = Math.max(1.5, s * 0.008);
  return (
    <>
      <View style={{ position: 'absolute', left: s * 0.5 - s * 0.03, top: s * 0.396, width: s * 0.06, height: s * 0.036, borderRadius: s * 0.018, backgroundColor: '#DDA4C2' }} />
      <View
        style={{
          position: 'absolute', left: s * 0.5 - w / 2, top: s * 0.403, width: w, height: h,
          borderBottomLeftRadius: w / 2, borderBottomRightRadius: w / 2,
          borderBottomWidth: t, borderLeftWidth: t, borderRightWidth: t, borderColor: '#2B353C',
        }}
      />
    </>
  );
}

/* ---------- Accesoriile (desenate din cercuri și dreptunghiuri) ---------- */

function Beanie({ s }: { s: number }) {
  const w = s * 0.3;
  const h = s * 0.11;
  const left = s * 0.5 - w / 2;
  const top = s * 0.115;
  const pom = s * 0.05;
  return (
    <>
      <View style={{ position: 'absolute', left: s * 0.5 - pom / 2, top: top - pom * 0.7, width: pom, height: pom, borderRadius: pom, backgroundColor: '#F2C879' }} />
      <View
        style={{
          position: 'absolute', left, top, width: w, height: h,
          borderTopLeftRadius: w / 2, borderTopRightRadius: w / 2, backgroundColor: '#5FA8B0',
        }}
      />
      <View style={{ position: 'absolute', left: left - s * 0.01, top: top + h - s * 0.01, width: w + s * 0.02, height: s * 0.04, borderRadius: s * 0.015, backgroundColor: '#4A8F97' }} />
    </>
  );
}

function Sunglasses({ s }: { s: number }) {
  const w = s * 0.085;
  const h = s * 0.062;
  const y = s * 0.36;
  const lens = { position: 'absolute' as const, top: y - h / 2, width: w, height: h, borderRadius: h * 0.35, backgroundColor: '#1F3A40', borderWidth: 2, borderColor: '#0F2427' };
  return (
    <>
      <View style={[lens, { left: s * 0.442 - w / 2 }]} />
      <View style={[lens, { left: s * 0.542 - w / 2 }]} />
      <View style={{ position: 'absolute', left: s * 0.442 + w / 2 - 1, top: y - h * 0.3, width: s * 0.1 - w + 2, height: 3, backgroundColor: '#0F2427' }} />
      <View style={{ position: 'absolute', left: s * 0.442 - w / 2 + w * 0.15, top: y - h * 0.3, width: w * 0.25, height: h * 0.18, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' }} />
      <View style={{ position: 'absolute', left: s * 0.542 - w / 2 + w * 0.15, top: y - h * 0.3, width: w * 0.25, height: h * 0.18, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.45)' }} />
    </>
  );
}

function Crown({ s }: { s: number }) {
  const w = s * 0.2;
  const h = s * 0.05;
  const left = s * 0.5 - w / 2;
  const top = s * 0.148;
  const t = w * 0.22; // mărimea vârfurilor
  return (
    <>
      {[0.12, 0.5, 0.88].map((f, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: left + w * f - t / 2,
            top: top - t * 0.45,
            width: t,
            height: t,
            backgroundColor: '#E8B84A',
            transform: [{ rotate: '45deg' }],
          }}
        />
      ))}
      <View style={[styles.crownBase, { left, top, width: w, height: h, borderRadius: h * 0.25 }]} />
      {[0.25, 0.5, 0.75].map((f, i) => (
        <View
          key={i}
          style={{
            position: 'absolute',
            left: left + w * f - h * 0.22,
            top: top + h * 0.28,
            width: h * 0.44,
            height: h * 0.44,
            borderRadius: h,
            backgroundColor: i === 1 ? '#F4A6C0' : '#5FA8B0',
          }}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  crownBase: { position: 'absolute', backgroundColor: '#E8B84A', borderBottomWidth: 2, borderColor: '#C9962E' },
});
