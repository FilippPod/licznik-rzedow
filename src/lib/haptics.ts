import * as Haptics from 'expo-haptics';

import { useSettings } from '@/store/settings';

function enabled() {
  return useSettings.getState().haptics;
}

export const haptics = {
  /** +1: krótka, wyraźna wibracja. */
  increment() {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  /** −1 i cofnięcie: lżejsza, inna w odczuciu. */
  decrement() {
    if (enabled()) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** Koniec powtórzenia albo osiągnięty cel. */
  success() {
    if (enabled()) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  },
  select() {
    if (enabled()) Haptics.selectionAsync().catch(() => {});
  },
};
