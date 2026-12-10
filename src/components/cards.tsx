import { Pressable, Text, View } from 'react-native';

import type { Project } from '@/db/types';
import { formatRelative } from '@/domain/stats';
import { radius, spacing, useColors } from '@/theme';

import { Cover } from './Cover';
import { Glass } from './Glass';
import { Card, Ionicons, Txt } from './ui';

export function StatCard({ value, label, icon }: { value: string; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }) {
  const c = useColors();
  return (
    <Card style={{ flex: 1, padding: spacing.md, alignItems: 'center', gap: 2 }} accessibilityLabel={`${label}: ${value}`}>
      <Ionicons name={icon} size={18} color={c.accentStrong} />
      <Txt variant="title" style={{ fontVariant: ['tabular-nums'], fontWeight: '700' }}>
        {value}
      </Txt>
      <Txt variant="caption" muted style={{ textAlign: 'center' }}>
        {label}
      </Txt>
    </Card>
  );
}

/** Duża karta „Kontynuuj dzierganie”. */
export function ContinueCard({ project, onPress, now }: { project: Project; onPress: () => void; now: number }) {
  const c = useColors();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Kontynuuj ${project.name}, rząd ${project.current_row}`}
      style={({ pressed }) => ({ borderRadius: radius.lg, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <Glass
        interactive
        style={{ borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <Cover id={project.id} uri={project.cover_uri} size={64} radius={18} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: c.textMuted, fontSize: 12 }}>Kontynuuj dzierganie</Text>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: '700' }} numberOfLines={1}>
            {project.name}
          </Text>
          <Text style={{ color: c.textMuted, fontSize: 13 }}>
            Rząd {project.current_row} · {formatRelative(project.updated_at, now)}
          </Text>
        </View>
        <Glass
          tint
          style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="play" size={22} color={c.onAccent} />
        </Glass>
      </Glass>
    </Pressable>
  );
}

/** Mała karta na poziomej liście „Twoje WIP-y”. */
export function WipCard({ project, onPress }: { project: Project; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${project.name}, rząd ${project.current_row}`}>
      {({ pressed }) => (
        <Card style={{ width: 120, padding: spacing.sm, borderRadius: radius.md + 4, transform: [{ scale: pressed ? 0.97 : 1 }] }}>
          <Cover id={project.id} uri={project.cover_uri} width={102} height={80} radius={14} />
          <Txt numberOfLines={1} style={{ marginTop: 6, fontWeight: '600' }}>
            {project.name}
          </Txt>
          <Txt variant="caption" muted>
            Rząd {project.current_row}
          </Txt>
        </Card>
      )}
    </Pressable>
  );
}

export function AddCard({ onPress }: { onPress: () => void }) {
  const c = useColors();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Nowy projekt">
      {({ pressed }) => (
        <Card
          style={{
            width: 64,
            height: 136,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: radius.md + 4,
            transform: [{ scale: pressed ? 0.95 : 1 }],
          }}>
          <Ionicons name="add" size={28} color={c.accentStrong} />
        </Card>
      )}
    </Pressable>
  );
}

export function EmptyState({
  icon,
  title,
  body,
  action,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  body: string;
  action?: React.ReactNode;
}) {
  const c = useColors();
  return (
    <View style={{ alignItems: 'center', padding: spacing.xl, gap: spacing.sm }}>
      <Glass
        tint
        style={{
          width: 88,
          height: 88,
          borderRadius: 44,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: spacing.sm,
        }}>
        <Ionicons name={icon} size={40} color={c.onAccent} />
      </Glass>
      <Txt variant="title" style={{ textAlign: 'center' }}>
        {title}
      </Txt>
      <Txt muted style={{ textAlign: 'center', maxWidth: 280 }}>
        {body}
      </Txt>
      {action ? <View style={{ marginTop: spacing.md }}>{action}</View> : null}
    </View>
  );
}
