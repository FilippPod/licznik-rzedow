import { useKeepAwake } from 'expo-keep-awake';
import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/cards';
import { FloatingCounter } from '@/components/FloatingCounter';
import { Glass } from '@/components/Glass';
import { PatternViewer } from '@/components/PatternViewer';
import { Button, Chip, IconButton, Txt } from '@/components/ui';
import { projectsRepo } from '@/db/projectsRepo';
import type { Project } from '@/db/types';
import type { RulerMode } from '@/domain/ruler';
import { useLiveQuery } from '@/store/data';
import { radius, spacing, useColors } from '@/theme';

type Tab = 'pattern' | 'notes';

export default function PatternScreen() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const project = useLiveQuery(() => projectsRepo.get(id));
  const [tab, setTab] = useState<Tab>('pattern');
  const [immersive, setImmersive] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  // Czy czytnik znalazł na wzorze linijki tekstu (wtedy pasek sam się do nich dopasowuje).
  const [textLines, setTextLines] = useState(false);

  if (!project) {
    return <EmptyState icon="alert-circle-outline" title="Nie ma takiego projektu" body="Mógł zostać usunięty." />;
  }

  const hasPattern = !!project.pattern_uri && !!project.pattern_type;
  const rulerOn = project.ruler_y != null;
  // Linijka startuje w 1/3 dokumentu; wysokość rzędu ustawi czytnik (domyślna) albo użytkownik.
  const toggleRuler = () =>
    projectsRepo.update(project.id, { ruler_y: rulerOn ? null : 0.33 }, { touch: false });

  return (
    <View style={{ flex: 1, paddingTop: immersive ? 0 : insets.top }}>
      <StatusBar hidden={immersive} />
      {!immersive ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: spacing.sm }}>
          <IconButton icon="close" label="Zamknij wzór" size={40} onPress={() => router.back()} />
          <Glass style={{ flexDirection: 'row', borderRadius: radius.pill, padding: 3 }}>
            {(['pattern', 'notes'] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setTab(t)}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t }}
                style={{
                  paddingHorizontal: spacing.lg,
                  paddingVertical: 6,
                  borderRadius: radius.pill,
                  backgroundColor: tab === t ? c.accent : 'transparent',
                }}>
                <Text style={{ color: tab === t ? c.onAccent : c.accentText, fontWeight: '600' }}>
                  {t === 'pattern' ? 'Wzór' : 'Notatki'}
                </Text>
              </Pressable>
            ))}
          </Glass>
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {tab === 'pattern' && hasPattern ? (
              <IconButton
                icon={rulerOn ? 'remove-outline' : 'reorder-two-outline'}
                label={rulerOn ? 'Ukryj linijkę' : 'Pokaż linijkę'}
                size={40}
                filled={rulerOn}
                onPress={toggleRuler}
              />
            ) : null}
            <IconButton icon="expand" label="Pełny ekran" size={40} onPress={() => setImmersive(true)} />
          </View>
        </View>
      ) : null}

      {tab === 'pattern' && hasPattern && rulerOn && !immersive ? <RulerControls project={project} textLines={textLines} /> : null}

      <View
        style={{ flex: 1 }}
        onLayout={(e) => setArea({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {tab === 'pattern' ? (
          <>
            {hasPattern ? (
              <PatternViewer key={project.pattern_uri} project={project} onTextLines={setTextLines} />
            ) : (
              <EmptyState
                icon="document-attach-outline"
                title="Dodaj wzór"
                body="Dołącz PDF albo zdjęcie wykresu – otworzysz go tutaj, a linijka będzie przesuwać się po nim razem z licznikiem."
                action={<Button variant="primary" icon="add" title="Dodaj wzór" onPress={() => router.push(`/project/${project.id}/edit`)} />}
              />
            )}
            {area.w > 0 ? <FloatingCounter project={project} areaWidth={area.w} areaHeight={area.h} /> : null}
            {immersive ? (
              <View style={{ position: 'absolute', top: insets.top + spacing.sm, left: spacing.md }}>
                <IconButton
                  icon="contract"
                  label="Zamknij pełny ekran"
                  size={40}
                  filled
                  onPress={() => setImmersive(false)}
                />
              </View>
            ) : null}
          </>
        ) : (
          <NotesEditor project={project} bottomInset={insets.bottom} />
        )}
      </View>
    </View>
  );
}

const MODES: { key: RulerMode; label: string }[] = [
  { key: 'off', label: 'Stoi' },
  { key: 'down', label: 'W dół' },
  { key: 'up', label: 'W górę' },
];

/** Czy (i w którą stronę) linijka idzie za licznikiem przy +1. */
function RulerControls({ project, textLines }: { project: Project; textLines: boolean }) {
  const setMode = (mode: RulerMode) => projectsRepo.update(project.id, { ruler_mode: mode }, { touch: false });
  return (
    <View style={{ paddingHorizontal: spacing.md, paddingBottom: spacing.sm, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.xs }}>
        <Txt variant="caption" muted style={{ marginRight: 2 }}>
          Przy +1:
        </Txt>
        {MODES.map((m) => (
          <Chip key={m.key} label={m.label} selected={project.ruler_mode === m.key} onPress={() => setMode(m.key)} />
        ))}
      </View>
      <Txt variant="caption" muted>
        {textLines
          ? 'Linijka trzyma się rzędów wzoru – przeciągnij ją na swój rząd.'
          : 'Przeciągnij linijkę na swój rząd.'}
      </Txt>
    </View>
  );
}

function NotesEditor({ project, bottomInset }: { project: Project; bottomInset: number }) {
  const c = useColors();
  const [text, setText] = useState(project.notes ?? '');
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(text);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    projectsRepo.update(project.id, { notes: latest.current }, { touch: false });
    setSaved(true);
  };

  // Zapis przy wyjściu z zakładki/ekranu, jeśli coś czeka w debounce.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        projectsRepo.update(project.id, { notes: latest.current }, { touch: false });
      }
    },
    [project.id],
  );

  return (
    <View style={{ flex: 1, padding: spacing.lg, paddingBottom: bottomInset + spacing.md }}>
      <TextInput
        value={text}
        onChangeText={(t) => {
          setText(t);
          latest.current = t;
          setSaved(false);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(flush, 500);
        }}
        multiline
        placeholder="Np. zmiany we wzorze, rozmiar drutów, kiedy dodać oczka…"
        placeholderTextColor={c.textMuted}
        textAlignVertical="top"
        style={{
          flex: 1,
          backgroundColor: c.surface,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: c.border,
          padding: spacing.md,
          fontSize: 16,
          lineHeight: 22,
          color: c.text,
        }}
        accessibilityLabel="Notatki do projektu"
      />
      <Txt variant="caption" muted style={{ marginTop: spacing.xs, textAlign: 'right' }}>
        {saved ? 'Zapisano' : 'Zapisuję…'}
      </Txt>
    </View>
  );
}
