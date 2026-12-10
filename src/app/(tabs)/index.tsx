import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AddCard, ContinueCard, EmptyState, StatCard, WipCard } from '@/components/cards';
import { Button, SectionTitle, Txt } from '@/components/ui';
import { projectsRepo } from '@/db/projectsRepo';
import { statsRepo } from '@/db/statsRepo';
import { formatHoursShort, pluralRows } from '@/domain/stats';
import { useNow } from '@/hooks/useNow';
import { useLiveQuery } from '@/store/data';
import { spacing, TAB_BAR_SPACE } from '@/theme';

function greeting(now: number) {
  const h = new Date(now).getHours();
  if (h < 5) return 'Dobranoc';
  if (h < 12) return 'Dzień dobry';
  if (h < 18) return 'Cześć';
  return 'Dobry wieczór';
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const now = useNow();
  const last = useLiveQuery(() => projectsRepo.lastActive());
  const wips = useLiveQuery(() => projectsRepo.list('active'));
  const total = useLiveQuery(() => projectsRepo.count());
  const week = useLiveQuery(() => statsRepo.week(now));

  const open = (id: string) => router.push(`/project/${id}`);
  const create = () => router.push('/project/new');

  return (
    <ScrollView contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Txt variant="heading">{greeting(now)}!</Txt>
        <Txt muted style={{ marginTop: 2 }}>
          {total === 0 ? 'Zacznijmy pierwszy projekt.' : 'Na czym dziś dziergasz?'}
        </Txt>
      </View>

      {total === 0 ? (
        <View style={{ marginTop: spacing.xxl }}>
          <EmptyState
            icon="color-palette-outline"
            title="Dodaj pierwszy projekt"
            body="Licznik zapamięta rząd, powtórzenia i cel, a wzór otworzysz na pełnym ekranie."
            action={<Button variant="primary" icon="add" title="Nowy projekt" onPress={create} />}
          />
        </View>
      ) : (
        <>
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
            {last ? (
              <ContinueCard project={last} now={now} onPress={() => open(last.id)} />
            ) : (
              <Button variant="primary" icon="add" title="Nowy projekt" onPress={create} />
            )}

            <SectionTitle>Twój tydzień</SectionTitle>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <StatCard icon="time-outline" value={formatHoursShort(week.timeMs)} label="dziergania" />
              <StatCard icon="layers-outline" value={String(week.rows)} label={pluralRows(week.rows)} />
              <StatCard
                icon="flame-outline"
                value={String(week.streak)}
                label={week.streak === 1 ? 'dzień z rzędu' : 'dni z rzędu'}
              />
            </View>
          </View>

          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionTitle>Twoje WIP-y</SectionTitle>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: spacing.sm }}>
            {wips.map((p) => (
              <WipCard key={p.id} project={p} onPress={() => open(p.id)} />
            ))}
            <AddCard onPress={create} />
          </ScrollView>
          {wips.length === 0 ? (
            <Txt muted style={{ paddingHorizontal: spacing.lg, marginTop: spacing.sm }}>
              Brak aktywnych projektów – wstrzymane i skończone znajdziesz w zakładce Projekty.
            </Txt>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}
