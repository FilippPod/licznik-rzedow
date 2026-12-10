import Storage from 'expo-sqlite/kv-store';
import { create } from 'zustand';

export type ThemePref = 'system' | 'light' | 'dark';

type Settings = {
  theme: ThemePref;
  haptics: boolean;
  setTheme: (t: ThemePref) => void;
  setHaptics: (on: boolean) => void;
  /** Ponowny odczyt z dysku – w wersji web magazyn jest gotowy dopiero po starcie SQLite. */
  hydrate: () => void;
};

const KEY = 'settings.v1';

function load(): Pick<Settings, 'theme' | 'haptics'> {
  try {
    const raw = Storage.getItemSync(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { theme: parsed.theme ?? 'system', haptics: parsed.haptics ?? true };
    }
  } catch {
    // brak zapisanych ustawień – używamy domyślnych
  }
  return { theme: 'system', haptics: true };
}

export const useSettings = create<Settings>((set, get) => {
  const save = () => {
    const { theme, haptics } = get();
    Storage.setItemSync(KEY, JSON.stringify({ theme, haptics }));
  };
  return {
    ...load(),
    setTheme: (theme) => {
      set({ theme });
      save();
    },
    setHaptics: (haptics) => {
      set({ haptics });
      save();
    },
    hydrate: () => set(load()),
  };
});
