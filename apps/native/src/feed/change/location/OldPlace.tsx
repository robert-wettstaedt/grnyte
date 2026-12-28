import type { ChangeMapPoint } from '@grnyte/shared/entities/feed/event/change/change'
import { plateOf } from '@grnyte/shared/map/markers/look'
import { StyleSheet } from 'react-native'
import Svg, { G, Line, Rect } from 'react-native-svg'
import { useMapTheme } from '../../../map/useMapTheme'
import type { Spot } from '../../place/map/frame'

interface Props {
  at: Spot
  kind: ChangeMapPoint['kind']
  /** Where it stands now. Without one it is gone. */
  now?: Spot
}

/** Where a place stood: a dashed outline of its marker, with a dashed line to where it stands now. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories in `ChangedMap`
export function OldPlace({ at, kind, now }: Props) {
  const theme = useMapTheme()
  const { corner, size } = plateOf(kind, theme)
  // A confirmed position stands where it stood: the outline would peek out from under the marker.
  if (at.x === now?.x && at.y === now.y) return null
  return (
    <Svg style={StyleSheet.absoluteFill}>
      {now && (
        <G strokeLinecap="round">
          <Line stroke={theme.halo} strokeWidth={5} x1={at.x} x2={now.x} y1={at.y} y2={now.y} />
          <Line
            stroke={theme.label}
            strokeDasharray={[4, 5]}
            strokeWidth={2}
            x1={at.x}
            x2={now.x}
            y1={at.y}
            y2={now.y}
          />
        </G>
      )}
      <Rect
        fill={theme.halo}
        height={size + 4}
        rx={corner + 2}
        width={size + 4}
        x={at.x - size / 2 - 2}
        y={at.y - size / 2 - 2}
      />
      <Rect
        fill="none"
        height={size - 2}
        rx={corner - 1}
        stroke={theme.label}
        strokeDasharray={[4, 3]}
        strokeWidth={2}
        width={size - 2}
        x={at.x - size / 2 + 1}
        y={at.y - size / 2 + 1}
      />
    </Svg>
  )
}
