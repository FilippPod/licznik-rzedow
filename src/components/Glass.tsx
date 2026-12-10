import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { radius as R, useColors, useIsDark } from '@/theme';

/** iOS 26+: prawdziwe „liquid glass” Apple. Gdzie indziej: rozmyta, półprzezroczysta warstwa. */
const LIQUID = (() => {
  try {
    return Platform.OS === 'ios' && isLiquidGlassAvailable();
  } catch {
    return false;
  }
})();

type GlassProps = ViewProps & {
  /** Zabarwienie na baby blue (wybrane / główne przyciski). */
  tint?: boolean;
  /** Reakcja szkła na dotyk (tylko liquid glass). */
  interactive?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

/**
 * Szklana powierzchnia. Układ (flex, padding) podaje się w `style` jak dla zwykłego View;
 * warstwy rozmycia i zabarwienia leżą pod treścią.
 */
export function Glass({ tint, interactive, style, children, ...rest }: GlassProps) {
  const c = useColors();
  const dark = useIsDark();
  const flat = StyleSheet.flatten(style) ?? {};
  const r = typeof flat.borderRadius === 'number' ? flat.borderRadius : R.lg;

  if (LIQUID) {
    return (
      <GlassView
        glassEffectStyle="regular"
        tintColor={tint ? c.glassTint : undefined}
        isInteractive={interactive}
        colorScheme={dark ? 'dark' : 'light'}
        style={[{ borderRadius: r, overflow: 'hidden' }, style]}
        {...rest}>
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        {
          borderRadius: r,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: c.glassBorder,
        },
        style,
      ]}
      {...rest}>
      <BlurView
        intensity={dark ? 40 : 30}
        tint={dark ? 'dark' : 'light'}
        style={[StyleSheet.absoluteFill, { borderRadius: r }]}
        pointerEvents="none"
      />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: tint ? c.glassTint : c.glassFill }]}
      />
      {/* jasny odblask przy górnej krawędzi, jak na szkle */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          left: r / 2,
          right: r / 2,
          height: 1,
          backgroundColor: dark ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.95)',
        }}
      />
      {children}
    </View>
  );
}

/** Tło aplikacji: jasny błękit z miękkimi plamami, które szkło rozmywa. */
export function Backdrop({ children }: { children?: ReactNode }) {
  const c = useColors();
  const dark = useIsDark();
  const [a, b, d] = c.blobs;
  return (
    <View style={{ flex: 1, backgroundColor: c.background, overflow: 'hidden' }}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <View style={[styles.blob, { backgroundColor: a, width: 340, height: 340, top: -120, right: -140 }]} />
        <View style={[styles.blob, { backgroundColor: b, width: 300, height: 300, top: '38%', left: -150 }]} />
        <View style={[styles.blob, { backgroundColor: d, width: 320, height: 320, bottom: -120, right: -90 }]} />
        {/* „default” na iOS to szary materiał – dlatego jasny/ciemny wprost */}
        <BlurView intensity={70} tint={dark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute', borderRadius: 999, opacity: 0.75 },
});
