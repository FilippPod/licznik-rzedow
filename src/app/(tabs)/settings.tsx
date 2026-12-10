import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Chip, SectionTitle, Txt } from '@/components/ui';
import { exportBackup, parseBackup, restoreBackup } from '@/db/backup';
import { projectsRepo } from '@/db/projectsRepo';
import { useLiveQuery } from '@/store/data';
import { useSettings } from '@/store/settings';
import { spacing, TAB_BAR_SPACE, useColors } from '@/theme';

export default function SettingsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);
  const hapticsOn = useSettings((s) => s.haptics);
  const setHaptics = useSettings((s) => s.setHaptics);
  const count = useLiveQuery(() => projectsRepo.count());
  const [busy, setBusy] = useState(false);

  const doExport = async () => {
    setBusy(true);
    try {
      const uri = exportBackup();
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert('Udostępnianie niedostępne', 'Na tym urządzeniu nie można udostępnić pliku.');
        return;
      }
      await Sharing.shareAsync(uri, {
        mimeType: 'application/json',
        UTI: 'public.json',
        dialogTitle: 'Zapisz kopię zapasową',
      });
    } catch (e) {
      Alert.alert('Nie udało się wyeksportować danych', String(e));
    } finally {
      setBusy(false);
    }
  };

  const doImport = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets[0]) return;
      const backup = parseBackup(await new File(res.assets[0].uri).text());
      Alert.alert(
        'Przywrócić kopię?',
        `Kopia zawiera ${backup.projects.length} projekt(ów). Obecne dane (${count} projekt(ów)) zostaną zastąpione.`,
        [
          { text: 'Anuluj', style: 'cancel' },
          {
            text: 'Przywróć',
            style: 'destructive',
            onPress: () => {
              try {
                restoreBackup(backup);
                Alert.alert('Gotowe', 'Dane zostały przywrócone.');
              } catch (e) {
                Alert.alert('Nie udało się przywrócić kopii', String(e));
              }
            },
          },
        ],
      );
    } catch (e) {
      Alert.alert('Nie udało się wczytać pliku', e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: TAB_BAR_SPACE }}>
      <Txt variant="heading" style={{ fontWeight: '700' }}>
        Ustawienia
      </Txt>
      <SectionTitle>Wygląd</SectionTitle>
      <Card style={{ padding: spacing.md, gap: spacing.sm }}>
        <Txt>Motyw</Txt>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Chip label="Jak w systemie" selected={theme === 'system'} onPress={() => setTheme('system')} />
          <Chip label="Jasny" selected={theme === 'light'} onPress={() => setTheme('light')} />
          <Chip label="Ciemny" selected={theme === 'dark'} onPress={() => setTheme('dark')} />
        </View>
      </Card>

      <SectionTitle>Licznik</SectionTitle>
      <Card style={{ padding: spacing.md, flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
        <View style={{ flex: 1 }}>
          <Txt>Wibracje</Txt>
          <Txt variant="caption" muted>
            Inna przy +1, inna przy −1, mocniejsza na końcu powtórzenia i przy celu.
          </Txt>
        </View>
        <Switch
          value={hapticsOn}
          onValueChange={setHaptics}
          trackColor={{ true: c.accent, false: c.border }}
          accessibilityLabel="Wibracje"
        />
      </Card>

      <SectionTitle>Kopia zapasowa</SectionTitle>
      <Card style={{ padding: spacing.md, gap: spacing.md }}>
        <Txt muted>
          Wszystkie projekty, historia rzędów, zdjęcia i wzory w jednym pliku JSON. Zapisz go w Plikach albo na iCloud
          Drive.
        </Txt>
        <Button variant="primary" icon="share-outline" title={busy ? 'Przygotowuję…' : 'Eksportuj dane'} onPress={doExport} disabled={busy} />
        <Button icon="download-outline" title="Importuj z pliku" onPress={doImport} />
      </Card>

      <Txt variant="caption" muted style={{ textAlign: 'center', marginTop: spacing.xl }}>
        Licznik rzędów · dane zapisane tylko na tym telefonie
      </Txt>
    </ScrollView>
  );
}
