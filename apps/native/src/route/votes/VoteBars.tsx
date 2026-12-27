import { useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { BADGE_GROWS, badged, type Column } from './columns'
import { VoteBar } from './VoteBar'

interface Props {
  columns: Column[]
  /** Told the grade whose bar was tapped. */
  onPress: (id: number) => void
  selected?: number
}

const GAP = 4
/** Votes that fill the height: one vote alone stays a low bar. */
const FULL = 4
/** As wide as the badge "6A+" with some space. */
const BADGE = 42

/** A bar for the votes of every grade in the range. */
export function VoteBars({ columns, onPress, selected }: Props) {
  const [width, setWidth] = useState(0)
  const textScale = Math.min(MAX_TEXT_SCALE, Math.max(1, useWindowDimensions().fontScale))
  const most = Math.max(...columns.map(({ count }) => count))
  const from = columns.findIndex(({ count }) => count === most)
  const hasBadge = badged(columns.length, Math.floor((width + GAP) / (BADGE * Math.min(textScale, BADGE_GROWS))), from)
  return (
    <View onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)} style={{ flexDirection: 'row', gap: GAP }}>
      {columns.map((column, index) => (
        <VoteBar
          key={column.id}
          {...column}
          badge={width > 0 && hasBadge(index)}
          dimmed={selected != null && selected !== column.id}
          onPress={() => onPress(column.id)}
          selected={selected === column.id}
          tallest={Math.max(FULL, most)}
          textScale={textScale}
        />
      ))}
    </View>
  )
}
