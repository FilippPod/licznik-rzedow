import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Backdrop } from '@/components/Glass';
import { initDb } from '@/db/client';
import { useColors, useIsDark } from '@/theme';

function useDatabase(): { ready: boolean; error: Error | null } {
  const [state, setState] = useState<{ ready: boolean; error: Error | null }>({ ready: false, error: null });
  useEffect(() => {
    initDb()
      .then(() => setState({ ready: true, error: null }))
      .catch((e) => setState({ ready: false, error: e instanceof Error ? e : new Error(String(e)) }));
  }, []);
  return state;
}

export default function RootLayout() {
  const c = useColors();
  const dark = useIsDark();
  const { ready, error: dbError } = useDatabase();

  const navTheme = useMemo(() => {
    const base = dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        primary: c.accent,
        // Ekrany są przezroczyste – pod spodem leży wspólne tło z plamami (Backdrop).
        background: 'transparent',
        card: c.background,
        text: c.text,
        border: c.border,
      },
    };
  }, [c, dark]);

  if (dbError) {
    return (
      <ScrollView contentContainerStyle={{ padding: 32, paddingTop: 80 }}>
        <Text style={{ fontSize: 18, fontWeight: '700' }}>Nie udało się otworzyć bazy danych</Text>
        <Text style={{ marginTop: 8 }}>{dbError.message}</Text>
      </ScrollView>
    );
  }

  if (!ready) {
    return <View style={{ flex: 1, backgroundColor: c.background }} />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navTheme}>
        <StatusBar style={dark ? 'light' : 'dark'} />
        <Stack
          screenLayout={({ children }) => <Backdrop>{children}</Backdrop>}
          screenOptions={{
            headerTintColor: c.accentText,
            headerTitleStyle: { color: c.text },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerStyle: { backgroundColor: c.background },
            contentStyle: { backgroundColor: 'transparent' },
          }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="project/new" options={{ title: 'Nowy projekt', presentation: 'modal' }} />
          <Stack.Screen name="project/[id]/index" options={{ title: '' }} />
          <Stack.Screen name="project/[id]/edit" options={{ title: 'Edycja projektu', presentation: 'modal' }} />
          <Stack.Screen
            name="project/[id]/pattern"
            options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'slide_from_bottom' }}
          />
        </Stack>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
