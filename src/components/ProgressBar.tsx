import { View } from 'react-native';

import { goalProgress } from '@/domain/repeats';
import { useColors } from '@/theme';

import { Txt } from './ui';

type Props = { row: number; goal: number | null; showLabel?: boolean };

/** „Cel: rząd 112 z 130” + pasek. */
export function ProgressBar({ row, goal, showLabel = true }: Props) {
  const c = useColors();
  const p = goalProgress(row, goal);
  if (p === null || !goal) return null;
  const pct = Math.round(p * 100);
  return (
    <View accessibilityLabel={`Cel: rząd ${row} z ${goal}, ${pct} procent`}>
      {showLabel ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="caption" muted>
            Cel: rząd {Math.min(row, goal)} z {goal}
          </Txt>
          <Txt variant="caption" muted>
            {pct}%
          </Txt>
        </View>
      ) : null}
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.glassFill, borderWidth: 1, borderColor: c.glassBorder, marginTop: 4, overflow: 'hidden' }}>
        <View
          style={{
            width: `${pct}%`,
            height: '100%',
            borderRadius: 4,
            backgroundColor: p >= 1 ? c.success : c.accentStrong,
          }}
        />
      </View>
    </View>
  );
}
