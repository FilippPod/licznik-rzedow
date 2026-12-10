import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Backdrop, Glass } from '@/components/Glass';
import { radius, spacing, useColors } from '@/theme';

const ICONS: Record<string, [React.ComponentProps<typeof Ionicons>['name'], React.ComponentProps<typeof Ionicons>['name']]> = {
  index: ['home-outline', 'home'],
  projects: ['list-outline', 'list'],
  settings: ['settings-outline', 'settings'],
};

/** Pływający szklany pasek zakładek (na iOS 26 – „liquid glass” Apple). */
function GlassTabBar({ state, descriptors, navigateToTab }: BottomTabBarProps) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: spacing.xl, right: spacing.xl, bottom: Math.max(insets.bottom, spacing.md) }}>
      <Glass
        style={{
          borderRadius: radius.pill,
          flexDirection: 'row',
          padding: 6,
          shadowColor: c.shadow,
        }}>
        {state.routes.map((route, i) => {
          const focused = state.index === i;
          const { options } = descriptors[route.key];
          const title = options.title ?? route.name;
          const [off, on] = ICONS[route.name] ?? ['ellipse-outline', 'ellipse'];
          const onPress = () => {
            if (!focused) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              accessibilityLabel={title}
              style={{ flex: 1 }}>
              <View
                style={{
                  alignItems: 'center',
                  paddingVertical: 7,
                  borderRadius: radius.pill,
                  backgroundColor: focused ? c.glassTint : 'transparent',
                }}>
                <Ionicons name={focused ? on : off} size={22} color={focused ? c.onAccent : c.textMuted} />
                <Text style={{ fontSize: 11, marginTop: 1, color: focused ? c.onAccent : c.textMuted, fontWeight: focused ? '700' : '500' }}>
                  {title}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </Glass>
    </View>
  );
}

export default function TabsLayout() {
  const c = useColors();
  return (
    <Tabs
      tabBar={(props) => <GlassTabBar {...props} />}
      // Każda zakładka ma własne, pełne tło – nieaktywne zakładki nie prześwitują.
      screenLayout={({ children }) => <Backdrop>{children}</Backdrop>}
      // Tytuły rysują same ekrany (na wspólnym tle), więc systemowy nagłówek jest ukryty.
      screenOptions={{ sceneStyle: { backgroundColor: c.background }, headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="projects" options={{ title: 'Projekty' }} />
      <Tabs.Screen name="settings" options={{ title: 'Ustawienia' }} />
    </Tabs>
  );
}
