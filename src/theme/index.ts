import { useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';

export const palette = {
  babyBlue: '#89CFF0',
  sky: '#5DB3EA',
  ocean: '#2F86C8',
  navy: '#0D3B66',
  ink: '#2F5F8A',
  ice: '#EAF5FD',
  mist: '#D6ECFB',
  lilac: '#DCE3FF',
  mint: '#BDEBE3',
  sand: '#F6E2B8',
  rose: '#F6D3E1',
};

export type Colors = {
  /** Kolor pod tłem z plamami (nagłówki, ekran startowy). */
  background: string;
  /** Miękkie plamy koloru pod szkłem – szkło ma co rozmywać. */
  blobs: [string, string, string];
  /** Pola formularzy, wiersze list – lekko przezroczysta biel. */
  surface: string;
  /** Nieprzezroczyste tło (wiersze z ukrytymi pod spodem akcjami). */
  surfaceSolid: string;
  surfaceTint: string;
  border: string;
  text: string;
  textMuted: string;
  /** Baby blue: wypełnienia przycisków, zaznaczenia. */
  accent: string;
  /** Mocniejszy błękit: ikony, pasek postępu, cienkie linie. */
  accentStrong: string;
  accentText: string;
  onAccent: string;
  counterText: string;
  danger: string;
  success: string;
  /** Szkło: wypełnienie, zabarwienie na niebiesko, jasna krawędź. */
  glassFill: string;
  glassTint: string;
  glassBorder: string;
  shadow: string;
};

const light: Colors = {
  background: '#E4F2FC',
  blobs: ['#A9DBF8', '#CFDDFF', '#BFE9F6'],
  surface: 'rgba(255,255,255,0.72)',
  surfaceSolid: '#F5FAFE',
  surfaceTint: 'rgba(137,207,240,0.30)',
  border: 'rgba(47,134,200,0.18)',
  text: palette.navy,
  textMuted: '#3A5F84',
  accent: palette.babyBlue,
  accentStrong: palette.sky,
  accentText: '#1F5F94',
  onAccent: palette.navy,
  counterText: palette.navy,
  danger: '#C0392B',
  success: '#2E8B57',
  glassFill: 'rgba(255,255,255,0.45)',
  glassTint: 'rgba(137,207,240,0.55)',
  glassBorder: 'rgba(255,255,255,0.8)',
  shadow: '#1E5A8C',
};

const dark: Colors = {
  background: '#0B1B2B',
  blobs: ['#1D4C75', '#272F63', '#14505E'],
  surface: 'rgba(255,255,255,0.08)',
  surfaceSolid: '#14283B',
  surfaceTint: 'rgba(137,207,240,0.16)',
  border: 'rgba(255,255,255,0.14)',
  text: '#E6F3FF',
  textMuted: '#9DBBD6',
  accent: palette.babyBlue,
  accentStrong: '#7CC6F2',
  accentText: '#A8DBF7',
  onAccent: '#0B2540',
  counterText: '#E6F3FF',
  danger: '#FF8A80',
  success: '#8BD3A5',
  glassFill: 'rgba(255,255,255,0.10)',
  glassTint: 'rgba(137,207,240,0.30)',
  glassBorder: 'rgba(255,255,255,0.20)',
  shadow: '#000000',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

/** Miejsce na dole ekranów zakładek zajęte przez pływający pasek. */
export const TAB_BAR_SPACE = 120;
export const radius = { sm: 10, md: 16, lg: 24, xl: 32, pill: 999 };
export const font = {
  caption: 12,
  body: 15,
  title: 18,
  heading: 24,
  counter: 120,
};

/** Wcielone kolory dla aktualnego motywu (system / jasny / ciemny z ustawień). */
export function useColors(): Colors {
  const system = useColorScheme();
  const pref = useSettings((s) => s.theme);
  const mode = pref === 'system' ? (system ?? 'light') : pref;
  return mode === 'dark' ? dark : light;
}

export function useIsDark(): boolean {
  const c = useColors();
  return c === dark;
}
