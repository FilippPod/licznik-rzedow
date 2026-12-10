import { useEffect, useRef } from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { font, radius, spacing, useColors } from '@/theme';

import { Glass } from './Glass';
import { RepeatBadge } from './RepeatBadge';
import { Txt } from './ui';

type Props = {
  value: number;
  repeatLength: number | null;
  onIncrement: () => void;
};

/** Duża strefa dotyku: stuknięcie w dowolne miejsce = +1. */
export function BigCounter({ value, repeatLength, onIncrement }: Props) {
  const c = useColors();
  const scale = useSharedValue(1);
  const prev = useRef(value);

  useEffect(() => {
    if (prev.current !== value) {
      const up = value > prev.current;
      scale.set(withSequence(
        withTiming(up ? 1.12 : 0.9, { duration: 90 }),
        withSpring(1, { damping: 12, stiffness: 260 }),
      ));
      prev.current = value;
    }
  }, [value, scale]);

  const numberStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      onPress={onIncrement}
      accessibilityRole="button"
      accessibilityLabel={`Rząd ${value}. Stuknij, aby dodać rząd.`}
      style={({ pressed }) => ({ flex: 1, borderRadius: radius.xl, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
      <Glass style={{ flex: 1, borderRadius: radius.xl, alignItems: 'center', justifyContent: 'center' }}>
      <Txt muted>Rząd</Txt>
      <Animated.Text
        style={[
          {
            fontSize: font.counter,
            fontWeight: '800',
            letterSpacing: -3,
            color: c.counterText,
            fontVariant: ['tabular-nums'],
            lineHeight: font.counter * 1.1,
          },
          numberStyle,
        ]}
        adjustsFontSizeToFit
        numberOfLines={1}>
        {value}
      </Animated.Text>
      <RepeatBadge row={value} repeatLength={repeatLength} />
      <View style={{ position: 'absolute', bottom: spacing.lg }}>
        <Txt variant="caption" muted>
          stuknij, aby dodać +1
        </Txt>
      </View>
      </Glass>
    </Pressable>
  );
}
