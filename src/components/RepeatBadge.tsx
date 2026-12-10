import { Text, View } from 'react-native';

import { repeatInfo } from '@/domain/repeats';
import { radius, spacing, useColors } from '@/theme';

import { Glass } from './Glass';

type Props = { row: number; repeatLength: number | null; small?: boolean };

/** „Rząd 4 z 4 · Powt. 28” */
export function RepeatBadge({ row, repeatLength, small }: Props) {
  const c = useColors();
  const info = repeatInfo(row, repeatLength);
  if (!info || !repeatLength) return null;
  const last = info.rowInRepeat === repeatLength;
  return (
    <View
      accessibilityLabel={`Rząd ${info.rowInRepeat} z ${repeatLength}, powtórzenie ${info.repeatNumber}`}
      style={{ marginTop: small ? 4 : spacing.sm, alignSelf: 'center' }}>
      <Glass
        tint
        style={{
          borderRadius: radius.pill,
          paddingHorizontal: small ? 8 : 14,
          paddingVertical: small ? 2 : 6,
          borderColor: last ? c.success : undefined,
          borderWidth: last ? 1.5 : undefined,
        }}>
        <Text style={{ color: last ? c.success : c.onAccent, fontSize: small ? 11 : 13, fontWeight: '600' }}>
          Rząd {info.rowInRepeat} z {repeatLength} · Powt. {info.repeatNumber}
        </Text>
      </Glass>
    </View>
  );
}
