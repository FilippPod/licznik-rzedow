import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/cards';
import { Cover } from '@/components/Cover';
import { ProgressBar } from '@/components/ProgressBar';
import { Button, Chip, IconButton, Ionicons, Txt } from '@/components/ui';
import { projectsRepo } from '@/db/projectsRepo';
import type { Project, ProjectStatus } from '@/db/types';
import { formatRelative } from '@/domain/stats';
import { useNow } from '@/hooks/useNow';
import { useLiveQuery } from '@/store/data';
import { radius, spacing, TAB_BAR_SPACE, useColors } from '@/theme';

type Filter = ProjectStatus | 'all';

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'active', label: 'Aktywne' },
  { key: 'paused', label: 'Wstrzymane' },
  { key: 'finished', label: 'Skończone' },
  { key: 'all', label: 'Wszystkie' },
];

const STATUS_LABEL: Record<ProjectStatus, string> = {
  active: 'aktywny',
  paused: 'wstrzymany',
  finished: 'skończony',
};

function confirmDelete(p: Project, onDone?: () => void) {
  Alert.alert('Usunąć projekt?', `„${p.name}” zniknie razem z historią rzędów, zdjęciem i wzorem. Tego nie da się cofnąć.`, [
    { text: 'Anuluj', style: 'cancel', onPress: onDone },
    {
      text: 'Usuń',
      style: 'destructive',
      onPress: () => {
        projectsRepo.remove(p.id);
        onDone?.();
      },
    },
  ]);
}

function SwipeAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{ width: 84, backgroundColor: color, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
      <Ionicons name={icon} size={22} color="#fff" />
      <Text style={{ color: '#fff', fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </Pressable>
  );
}

function ProjectRow({ project, now }: { project: Project; now: number }) {
  const c = useColors();
  const ref = useRef<SwipeableMethods>(null);
  const close = () => ref.current?.close();

  const toggle = (status: ProjectStatus) => {
    projectsRepo.setStatus(project.id, project.status === status ? 'active' : status);
    close();
  };

  return (
    <Swipeable
      ref={ref}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      renderRightActions={() => (
        <View style={{ flexDirection: 'row' }}>
          <SwipeAction
            icon={project.status === 'paused' ? 'play' : 'pause'}
            label={project.status === 'paused' ? 'Wznów' : 'Wstrzymaj'}
            color="#D9962B"
            onPress={() => toggle('paused')}
          />
          <SwipeAction
            icon={project.status === 'finished' ? 'refresh' : 'checkmark-done'}
            label={project.status === 'finished' ? 'Wznów' : 'Zakończ'}
            color={c.success}
            onPress={() => toggle('finished')}
          />
          <SwipeAction icon="trash" label="Usuń" color={c.danger} onPress={() => confirmDelete(project, close)} />
        </View>
      )}>
      <Pressable
        onPress={() => router.push(`/project/${project.id}`)}
        accessibilityRole="button"
        accessibilityHint="Przesuń w lewo, aby wstrzymać, zakończyć lub usunąć"
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.md,
          padding: spacing.md,
          backgroundColor: c.surfaceSolid,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        })}>
        <Cover id={project.id} uri={project.cover_uri} size={56} radius={12} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontWeight: '600' }} numberOfLines={1}>
            {project.name}
          </Txt>
          <Txt variant="caption" muted>
            Rząd {project.current_row} · {STATUS_LABEL[project.status]} · {formatRelative(project.updated_at, now)}
          </Txt>
          {project.goal_row ? <ProgressBar row={project.current_row} goal={project.goal_row} showLabel={false} /> : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={c.textMuted} />
      </Pressable>
    </Swipeable>
  );
}

export default function ProjectsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const [filter, setFilter] = useState<Filter>('active');
  const projects = useLiveQuery(() => projectsRepo.list(filter));

  return (
    <View style={{ flex: 1, paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: spacing.lg,
        }}>
        <Txt variant="heading" style={{ fontWeight: '700' }}>
          Projekty
        </Txt>
        <IconButton icon="add" label="Nowy projekt" size={40} filled onPress={() => router.push('/project/new')} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, padding: spacing.lg, paddingTop: spacing.md }}>
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} selected={filter === f.key} onPress={() => setFilter(f.key)} />
        ))}
      </View>
      <FlatList
        data={projects}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProjectRow project={item} now={now} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.border, marginLeft: 84 }} />}
        style={{ marginHorizontal: spacing.lg, borderRadius: radius.md, overflow: 'hidden', flexGrow: 0 }}
        ListEmptyComponent={
          <EmptyState
            icon="file-tray-outline"
            title={filter === 'active' || filter === 'all' ? 'Dodaj pierwszy projekt' : 'Pusto w tej grupie'}
            body={
              filter === 'paused'
                ? 'Wstrzymane projekty pojawią się tutaj. Przesuń projekt w lewo, aby go wstrzymać.'
                : filter === 'finished'
                  ? 'Tu trafią skończone projekty. Gratulacje już czekają!'
                  : 'Stwórz projekt, a licznik zapamięta, na którym rzędzie jesteś.'
            }
            action={
              filter === 'active' || filter === 'all' ? (
                <Button variant="primary" icon="add" title="Nowy projekt" onPress={() => router.push('/project/new')} />
              ) : undefined
            }
          />
        }
      />
      {projects.length > 0 ? (
        <Txt variant="caption" muted style={{ textAlign: 'center', marginTop: spacing.md }}>
          Przesuń projekt w lewo, aby wstrzymać, zakończyć lub usunąć.
        </Txt>
      ) : null}
    </View>
  );
}
