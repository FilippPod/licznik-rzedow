import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Pressable,
  Text,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native';

import { font, radius, spacing, useColors } from '@/theme';

import { Glass } from './Glass';

export type IconName = ComponentProps<typeof Ionicons>['name'];

type TxtProps = TextProps & {
  variant?: 'body' | 'caption' | 'title' | 'heading' | 'label';
  muted?: boolean;
  color?: string;
  style?: StyleProp<TextStyle>;
};

export function Txt({ variant = 'body', muted, color, style, ...rest }: TxtProps) {
  const c = useColors();
  const base: TextStyle = {
    color: color ?? (muted ? c.textMuted : c.text),
    fontSize:
      variant === 'heading'
        ? font.heading
        : variant === 'title'
          ? font.title
          : variant === 'caption' || variant === 'label'
            ? font.caption
            : font.body,
    fontWeight: variant === 'heading' || variant === 'title' || variant === 'label' ? '600' : '400',
  };
  return <Text style={[base, style]} {...rest} />;
}

export function Card({ style, ...rest }: ViewProps) {
  return <Glass style={[{ borderRadius: radius.lg }, style]} {...rest} />;
}

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
};

/** Szklana kapsuła; główny przycisk zabarwiony na baby blue. */
export function Button({ title, icon, variant = 'secondary', style, compact, ...rest }: ButtonProps) {
  const c = useColors();
  const fg = variant === 'primary' ? c.onAccent : variant === 'danger' ? c.danger : c.accentText;
  const inner: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    minHeight: compact ? 36 : 50,
    paddingHorizontal: compact ? spacing.md : spacing.lg,
    borderRadius: radius.pill,
  };
  const content = (
    <>
      {icon ? <Ionicons name={icon} size={compact ? 16 : 18} color={fg} /> : null}
      <Text style={{ color: fg, fontWeight: '600', fontSize: compact ? 13 : 16 }}>{title}</Text>
    </>
  );
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        { borderRadius: radius.pill, opacity: rest.disabled ? 0.5 : 1, transform: [{ scale: pressed ? 0.97 : 1 }] },
        style,
      ]}
      {...rest}>
      {variant === 'ghost' ? (
        <View style={inner}>{content}</View>
      ) : (
        <Glass tint={variant === 'primary'} interactive style={inner}>
          {content}
        </Glass>
      )}
    </Pressable>
  );
}

type IconButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  icon: IconName;
  label: string;
  size?: number;
  color?: string;
  filled?: boolean;
  style?: StyleProp<ViewStyle>;
};

/** Okrągły szklany przycisk z ikoną; `filled` = zabarwiony na baby blue. */
export function IconButton({ icon, label, size = 44, color, filled, style, ...rest }: IconButtonProps) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          opacity: rest.disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.92 : 1 }],
        },
        style,
      ]}
      {...rest}>
      <Glass
        tint={filled}
        interactive
        style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={size * 0.45} color={color ?? (filled ? c.onAccent : c.accentText)} />
      </Glass>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({ borderRadius: radius.pill, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <Glass tint={selected} style={{ paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.pill }}>
        <Text style={{ color: selected ? c.onAccent : c.accentText, fontWeight: selected ? '700' : '500', fontSize: 13 }}>
          {label}
        </Text>
      </Glass>
    </Pressable>
  );
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <View
      style={{
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: spacing.xl,
        marginBottom: spacing.sm,
      }}>
      <Txt variant="title" style={{ fontWeight: '700' }}>
        {children}
      </Txt>
      {right}
    </View>
  );
}

export { Ionicons };
