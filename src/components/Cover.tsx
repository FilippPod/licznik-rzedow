import { Image } from 'expo-image';
import { View } from 'react-native';

import { resolveMedia } from '@/lib/files';
import { palette } from '@/theme';

import { Ionicons } from './ui';

const FALLBACKS = [palette.mist, palette.lilac, palette.mint, palette.sand, palette.rose];

function colorFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return FALLBACKS[Math.abs(h) % FALLBACKS.length];
}

type Props = { id: string; uri: string | null; size?: number; width?: number; height?: number; radius?: number };

/** Zdjęcie projektu albo kolorowy kafelek z ikoną kłębka. */
export function Cover({ id, uri, size = 48, width, height, radius = 10 }: Props) {
  const w = width ?? size;
  const h = height ?? size;
  const src = resolveMedia(uri);
  if (src) {
    return (
      <Image
        source={{ uri: src }}
        style={{ width: w, height: h, borderRadius: radius }}
        contentFit="cover"
        accessibilityIgnoresInvertColors
      />
    );
  }
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: radius,
        backgroundColor: colorFor(id),
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name="color-palette-outline" size={Math.min(w, h) * 0.42} color={palette.ink} />
    </View>
  );
}
