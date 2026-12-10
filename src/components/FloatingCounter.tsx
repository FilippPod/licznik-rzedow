import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import type { Project } from '@/db/types';
import { counterActions } from '@/hooks/useCounter';
import { useColors } from '@/theme';

import { Glass } from './Glass';

import { ProgressBar } from './ProgressBar';
import { RepeatBadge } from './RepeatBadge';
import { Ionicons } from './ui';

type Props = {
  project: Project;
  areaWidth: number;
  areaHeight: number;
};

/**
 * Pływający licznik nad wzorem. Zwinięty: −1, liczba, +. Stuknięcie w liczbę
 * rozwija go (powtórzenie, cel, cofnij). Całość można przeciągać palcem.
 */
export function FloatingCounter({ project, areaWidth, areaHeight }: Props) {
  const c = useColors();
  const [expanded, setExpanded] = useState(false);
  const actions = counterActions(project);

  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const sx = useSharedValue(0);
  const sy = useSharedValue(0);
  const w = useSharedValue(areaWidth);
  const h = useSharedValue(areaHeight);
  useEffect(() => {
    w.set(areaWidth);
    h.set(areaHeight);
  }, [areaWidth, areaHeight, w, h]);

  const pan = usePanGesture({
    minDistance: 8,
    onBegin: () => {
      'worklet';
      sx.set(x.get());
      sy.set(y.get());
    },
    onUpdate: (e) => {
      'worklet';
      // Licznik startuje w prawym dolnym rogu; przesunięcie w lewo/górę jest ujemne.
      x.set(Math.max(-(w.get() - 120), Math.min(0, sx.get() + e.translationX)));
      y.set(Math.max(-(h.get() - 110), Math.min(0, sy.get() + e.translationY)));
    },
  });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.get() }, { translateY: y.get() }],
  }));

  const fg = c.text;
  return (
    <GestureDetector gesture={pan}>
      <Animated.View
        style={[
          {
            position: 'absolute',
            right: 12,
            bottom: 12,
            borderRadius: 30,
            shadowColor: c.shadow,
            shadowOpacity: 0.22,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 6,
          },
          style,
        ]}>
        <Glass style={{ borderRadius: 30, padding: 6, paddingLeft: 10, minWidth: expanded ? 220 : undefined }}>
        {expanded ? (
          <View style={{ paddingHorizontal: 6, paddingTop: 4, paddingBottom: 8, gap: 6 }}>
            <Text style={{ color: fg, fontWeight: '600' }} numberOfLines={1}>
              {project.name}
            </Text>
            <RepeatBadge row={project.current_row} repeatLength={project.repeat_length} small />
            {project.goal_row ? (
              <ProgressBar row={project.current_row} goal={project.goal_row} />
            ) : null}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Pressable
            onPress={actions.decrement}
            accessibilityRole="button"
            accessibilityLabel="Odejmij rząd"
            hitSlop={6}
            style={({ pressed }) => ({ paddingHorizontal: 8, paddingVertical: 6, opacity: pressed ? 0.5 : 0.85 })}>
            <Text style={{ color: c.textMuted, fontSize: 15, fontWeight: '600' }}>−1</Text>
          </Pressable>
          <Pressable
            onPress={() => setExpanded((e) => !e)}
            accessibilityRole="button"
            accessibilityLabel={`Rząd ${project.current_row}. ${expanded ? 'Zwiń' : 'Rozwiń'} licznik`}
            style={{ minWidth: 56, alignItems: 'center' }}>
            <Text style={{ color: fg, fontSize: 30, fontWeight: '800', fontVariant: ['tabular-nums'] }}>
              {project.current_row}
            </Text>
          </Pressable>
          {expanded ? (
            <Pressable
              onPress={actions.undo}
              accessibilityRole="button"
              accessibilityLabel="Cofnij ostatnią zmianę"
              hitSlop={6}
              style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.5 : 0.85 })}>
              <Ionicons name="arrow-undo" size={20} color={fg} />
            </Pressable>
          ) : null}
          <Pressable
            onPress={actions.increment}
            accessibilityRole="button"
            accessibilityLabel="Dodaj rząd"
            style={({ pressed }) => ({ borderRadius: 26, transform: [{ scale: pressed ? 0.92 : 1 }] })}>
            <Glass
              tint
              interactive
              style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="add" size={30} color={c.onAccent} />
            </Glass>
          </Pressable>
        </View>
        </Glass>
      </Animated.View>
    </GestureDetector>
  );
}
