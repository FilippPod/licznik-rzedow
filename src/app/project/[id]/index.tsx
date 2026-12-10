import { useKeepAwake } from 'expo-keep-awake';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BigCounter } from '@/components/BigCounter';
import { EmptyState } from '@/components/cards';
import { GoalCelebration } from '@/components/GoalCelebration';
import { ProgressBar } from '@/components/ProgressBar';
import { IconButton, Ionicons, Txt } from '@/components/ui';
import { counterRepo } from '@/db/counterRepo';
import { projectsRepo } from '@/db/projectsRepo';
import { statsRepo } from '@/db/statsRepo';
import { formatDuration } from '@/domain/stats';
import { counterActions } from '@/hooks/useCounter';
import { useLiveQuery } from '@/store/data';
import { spacing, useColors } from '@/theme';

export default function CounterScreen() {
  useKeepAwake(); // ekran nie gaśnie, dopóki licznik jest otwarty
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const project = useLiveQuery(() => projectsRepo.get(id));
  const knitTime = useLiveQuery(() => statsRepo.projectTime(id));
  const canUndo = useLiveQuery(() => counterRepo.canUndo(id));
  const [celebrate, setCelebrate] = useState(false);

  // Konfetti tylko przy przejściu przez cel w górę, nie przy otwarciu ekranu.
  const prevRow = useRef(project?.current_row);
  useEffect(() => {
    if (!project) return;
    const before = prevRow.current;
    if (project.goal_row && before !== undefined && before < project.goal_row && project.current_row >= project.goal_row) {
      setCelebrate(true);
    }
    prevRow.current = project.current_row;
  }, [project]);

  if (!project) {
    return <EmptyState icon="alert-circle-outline" title="Nie ma takiego projektu" body="Mógł zostać usunięty." />;
  }

  const actions = counterActions(project);

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingBottom: insets.bottom + spacing.md }}>
      <Stack.Screen
        options={{
          title: project.name,
          headerRight: () => (
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <IconButton
                icon="document-text-outline"
                label="Otwórz wzór i notatki"
                size={36}
                onPress={() => router.push(`/project/${project.id}/pattern`)}
              />
              <IconButton
                icon="create-outline"
                label="Edytuj projekt"
                size={36}
                onPress={() => router.push(`/project/${project.id}/edit`)}
              />
            </View>
          ),
        }}
      />

      <BigCounter value={project.current_row} repeatLength={project.repeat_length} onIncrement={actions.increment} />

      {project.goal_row ? (
        <View style={{ marginTop: spacing.md }}>
          <ProgressBar row={project.current_row} goal={project.goal_row} />
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: spacing.md }}>
        <IconButton icon="remove" label="Odejmij rząd" size={48} onPress={actions.decrement} disabled={project.current_row === 0} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityLabel={`Czas dziergania: ${formatDuration(knitTime)}`}>
          <Ionicons name="time-outline" size={16} color={c.textMuted} />
          <Txt muted>{formatDuration(knitTime)}</Txt>
        </View>
        <IconButton icon="arrow-undo" label="Cofnij ostatnią zmianę" size={48} onPress={actions.undo} disabled={!canUndo} />
      </View>

      {celebrate && project.goal_row ? (
        <GoalCelebration goal={project.goal_row} onClose={() => setCelebrate(false)} />
      ) : null}
    </View>
  );
}
