import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { palette, useColors } from '@/theme';

import { Glass } from './Glass';

const PIECES = Array.from({ length: 18 }, (_, i) => ({
  angle: (i / 18) * Math.PI * 2,
  dist: 110 + (i % 3) * 40,
  color: [palette.babyBlue, palette.sky, palette.lilac, palette.mint, palette.sand][i % 5],
}));

function Piece({ angle, dist, color }: (typeof PIECES)[number]) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [t]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - t.get() * 0.9,
    transform: [
      { translateX: Math.cos(angle) * dist * t.get() },
      { translateY: Math.sin(angle) * dist * t.get() + 60 * t.get() * t.get() },
      { rotate: `${t.get() * 360}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', width: 10, height: 14, borderRadius: 3, backgroundColor: color }, style]}
    />
  );
}

/** Mini-konfetti i komunikat po osiągnięciu celu (bez dodatkowej biblioteki). */
export function GoalCelebration({ goal, onClose }: { goal: number; onClose: () => void }) {
  const c = useColors();
  const scale = useSharedValue(0.6);
  const opacity = useSharedValue(0);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useEffect(() => {
    opacity.set(withTiming(1, { duration: 200 }));
    scale.set(withSequence(withSpring(1.05), withDelay(50, withSpring(1))));
    const t = setTimeout(() => close.current(), 3500);
    return () => clearTimeout(t);
  }, [opacity, scale]);

  const box = useAnimatedStyle(() => ({ opacity: opacity.get(), transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}
      onPress={onClose}
      accessibilityRole="alert"
      accessibilityLabel={`Cel osiągnięty: rząd ${goal}`}>
      <View style={{ alignItems: 'center', justifyContent: 'center' }}>
        {PIECES.map((p, i) => (
          <Piece key={i} {...p} />
        ))}
        <Animated.View style={box}>
          <Glass style={{ borderRadius: 28, paddingVertical: 22, paddingHorizontal: 30, alignItems: 'center' }}>
            <Text style={{ fontSize: 40 }}>🧶</Text>
            <Text style={{ fontSize: 22, fontWeight: '700', color: c.text, marginTop: 4 }}>Cel osiągnięty!</Text>
            <Text style={{ fontSize: 15, color: c.textMuted, marginTop: 2 }}>Rząd {goal} zrobiony</Text>
          </Glass>
        </Animated.View>
      </View>
    </Pressable>
  );
}
