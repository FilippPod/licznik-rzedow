import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { PatternType, Project, ProjectStatus } from '@/db/types';
import { deleteMedia, extensionOf, importMedia } from '@/lib/files';
import { radius, spacing, useColors } from '@/theme';

import { Cover } from './Cover';
import { Button, Chip, Ionicons, Txt } from './ui';

export type ProjectFormValues = {
  name: string;
  current_row: number;
  goal_row: number | null;
  repeat_length: number | null;
  cover_uri: string | null;
  pattern_uri: string | null;
  pattern_type: PatternType | null;
  status: ProjectStatus;
};

type Props = {
  initial?: Project;
  submitLabel: string;
  onSubmit: (values: ProjectFormValues) => void;
  footer?: React.ReactNode;
};

function toNumber(text: string): number | null {
  const n = parseInt(text.replace(/\D/g, ''), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export function ProjectForm({ initial, submitLabel, onSubmit, footer }: Props) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(initial?.name ?? '');
  const [startRow, setStartRow] = useState(initial ? String(initial.current_row) : '0');
  const [goal, setGoal] = useState(initial?.goal_row ? String(initial.goal_row) : '');
  const [repeat, setRepeat] = useState(initial?.repeat_length ? String(initial.repeat_length) : '');
  const [cover, setCover] = useState<string | null>(initial?.cover_uri ?? null);
  const [pattern, setPattern] = useState<{ uri: string; type: PatternType } | null>(
    initial?.pattern_uri && initial.pattern_type ? { uri: initial.pattern_uri, type: initial.pattern_type } : null,
  );
  const [status, setStatus] = useState<ProjectStatus>(initial?.status ?? 'active');
  const [error, setError] = useState<string | null>(null);

  // Pliki skopiowane w trakcie edycji – usuwamy je, jeśli formularz nie zostanie zapisany.
  const pending = useRef(new Set<string>());
  const saved = useRef(false);
  useEffect(
    () => () => {
      if (!saved.current) pending.current.forEach(deleteMedia);
    },
    [],
  );

  const replaceCover = (rel: string | null) => {
    if (cover && pending.current.has(cover)) {
      deleteMedia(cover);
      pending.current.delete(cover);
    }
    if (rel) pending.current.add(rel);
    setCover(rel);
  };

  const pickCover = async (source: 'camera' | 'library') => {
    try {
      if (source === 'camera') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Brak dostępu do aparatu', 'Włącz dostęp do aparatu w Ustawieniach telefonu.');
          return;
        }
      }
      const opts: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      };
      const res =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(opts)
          : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      replaceCover(importMedia(res.assets[0].uri, extensionOf(res.assets[0].uri, 'jpg')));
    } catch (e) {
      Alert.alert('Nie udało się dodać zdjęcia', String(e));
    }
  };

  const replacePattern = (next: { uri: string; type: PatternType } | null) => {
    if (pattern && pending.current.has(pattern.uri)) {
      deleteMedia(pattern.uri);
      pending.current.delete(pattern.uri);
    }
    if (next) pending.current.add(next.uri);
    setPattern(next);
  };

  const pickPattern = async (type: PatternType) => {
    try {
      if (type === 'pdf') {
        const res = await DocumentPicker.getDocumentAsync({
          type: 'application/pdf',
          copyToCacheDirectory: true,
        });
        if (res.canceled || !res.assets[0]) return;
        replacePattern({ uri: importMedia(res.assets[0].uri, 'pdf'), type: 'pdf' });
      } else {
        const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
        if (res.canceled || !res.assets[0]) return;
        replacePattern({
          uri: importMedia(res.assets[0].uri, extensionOf(res.assets[0].uri, 'jpg')),
          type: 'image',
        });
      }
    } catch (e) {
      Alert.alert('Nie udało się dodać wzoru', String(e));
    }
  };

  const submit = () => {
    if (!name.trim()) {
      setError('Wpisz nazwę projektu');
      return;
    }
    saved.current = true;
    // Stare pliki zastąpione nowymi usuwamy dopiero po zapisie.
    if (initial?.cover_uri && initial.cover_uri !== cover) deleteMedia(initial.cover_uri);
    if (initial?.pattern_uri && initial.pattern_uri !== pattern?.uri) deleteMedia(initial.pattern_uri);
    onSubmit({
      name: name.trim(),
      current_row: toNumber(startRow) ?? 0,
      goal_row: toNumber(goal),
      repeat_length: toNumber(repeat),
      cover_uri: cover,
      pattern_uri: pattern?.uri ?? null,
      pattern_type: pattern?.type ?? null,
      status,
    });
  };

  const input = {
    backgroundColor: c.surface,
    borderColor: c.border,
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    height: 48,
    color: c.text,
    fontSize: 16,
  } as const;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: insets.bottom + spacing.xxl, gap: spacing.lg }}
        keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'center', gap: spacing.sm }}>
          <Cover id={initial?.id ?? name} uri={cover} size={112} radius={24} />
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button compact icon="camera-outline" title="Aparat" onPress={() => pickCover('camera')} />
            <Button compact icon="images-outline" title="Galeria" onPress={() => pickCover('library')} />
            {cover ? <Button compact variant="ghost" title="Usuń" onPress={() => replaceCover(null)} /> : null}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Txt variant="label">Nazwa</Txt>
          <TextInput
            value={name}
            onChangeText={(t) => {
              setName(t);
              setError(null);
            }}
            placeholder="Sweter Fair Isle"
            placeholderTextColor={c.textMuted}
            style={[input, error ? { borderColor: c.danger } : null]}
            returnKeyType="done"
            accessibilityLabel="Nazwa projektu"
          />
          {error ? (
            <Txt variant="caption" color={c.danger}>
              {error}
            </Txt>
          ) : null}
        </View>

        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          {!initial ? (
            <NumberField label="Rząd startowy" value={startRow} onChange={setStartRow} style={input} />
          ) : null}
          <NumberField label="Cel (rząd)" value={goal} onChange={setGoal} placeholder="130" style={input} />
          <NumberField label="Powtórzenie co" value={repeat} onChange={setRepeat} placeholder="4" style={input} />
        </View>
        <Txt variant="caption" muted style={{ marginTop: -spacing.sm }}>
          Cel i powtórzenie są opcjonalne. Przy powtórzeniu co 4 rzędy licznik pokaże np. „Rząd 4 z 4 · Powt. 28”.
        </Txt>

        <View style={{ gap: spacing.sm }}>
          <Txt variant="label">Wzór</Txt>
          {pattern ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
                backgroundColor: c.surfaceTint,
                padding: spacing.md,
                borderRadius: radius.sm,
              }}>
              <Ionicons name={pattern.type === 'pdf' ? 'document-text-outline' : 'image-outline'} size={22} color={c.accent} />
              <Txt style={{ flex: 1 }}>{pattern.type === 'pdf' ? 'Wzór PDF' : 'Obraz wzoru / wykresu'}</Txt>
              <Button compact variant="ghost" title="Usuń" onPress={() => replacePattern(null)} />
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button compact icon="document-outline" title="PDF" onPress={() => pickPattern('pdf')} />
            <Button compact icon="image-outline" title="Zdjęcie / screen" onPress={() => pickPattern('image')} />
          </View>
        </View>

        {initial ? (
          <View style={{ gap: spacing.sm }}>
            <Txt variant="label">Status</Txt>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Chip label="Aktywny" selected={status === 'active'} onPress={() => setStatus('active')} />
              <Chip label="Wstrzymany" selected={status === 'paused'} onPress={() => setStatus('paused')} />
              <Chip label="Skończony" selected={status === 'finished'} onPress={() => setStatus('finished')} />
            </View>
          </View>
        ) : null}

        <Button variant="primary" title={submitLabel} onPress={submit} style={{ marginTop: spacing.sm }} />
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function NumberField({
  label,
  value,
  onChange,
  placeholder,
  style,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  style: object;
}) {
  const c = useColors();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Txt variant="label" numberOfLines={1}>
        {label}
      </Txt>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(t.replace(/\D/g, '').slice(0, 5))}
        keyboardType="number-pad"
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        style={style}
        accessibilityLabel={label}
      />
    </View>
  );
}
