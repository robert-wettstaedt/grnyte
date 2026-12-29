import { useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler'
import Animated, { LayoutAnimationConfig, useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { Placeholder } from '../../loading/Placeholder'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import type { Column } from './columns'
import { columnHeight, GradeBar } from './GradeBar'
import { GAP, marksOf } from './marks'
import { nearest } from './nearest'

interface Props {
  columns: Column[]
  /** The least that fills the height, so that a small count alone stays a low bar. Without it the tallest bar does. */
  full?: number
  /** Keeps the chart's place while the counts are on their way. */
  loading?: boolean
  /** The bar that was chosen, or nothing when a tap cleared the selection. */
  onSelect: (column: Column | undefined) => void
  /** The id of a column. */
  selected?: number
  /** What a screen reader says for a count, such as "12 routes". */
  words: (count: number) => string
}

/** Sideways, a finger slides over the bars. Up or down, the page scrolls. */
const SLOP: [number, number] = [-8, 8]

const indexAt = (x: number, pitch: number) => {
  'worklet'
  return Math.max(0, Math.floor(x / pitch))
}

/**
 * A bar per grade of the range, as high as its count. A tap takes the nearest bar, a finger that slides the one it leaves.
 * On Android the page needs a `GestureHandlerRootView` around its `ScrollView`, or it scrolls when a slide drifts up.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeBars stories
export function GradeBars({ columns, full = 1, loading = false, onSelect, selected, words }: Props) {
  const [width, setWidth] = useState(0)
  const [under, setUnder] = useState<number>()
  const at = useSharedValue(-1)
  const { fontScale } = useWindowDimensions()
  const textScale = Math.min(MAX_TEXT_SCALE, Math.max(1, fontScale))
  const height = columnHeight(textScale)

  const leave = (index: number, canceled: boolean) => {
    setUnder(undefined)
    const column = nearest(columns, index)
    if (!canceled && column && column.id !== selected) onSelect(column)
  }
  const pitch = (width + GAP) / Math.max(1, columns.length)
  const slide = usePanGesture({
    activeOffsetX: SLOP,
    failOffsetY: SLOP,
    // From the event: a quick flick can end without an update.
    onDeactivate: ({ canceled, x }) => {
      'worklet'
      scheduleOnRN(leave, indexAt(x, pitch), canceled)
      at.set(-1)
    },
    onUpdate: ({ x }) => {
      'worklet'
      const index = indexAt(x, pitch)
      if (index === at.get()) return
      at.set(index)
      scheduleOnRN(setUnder, index)
    },
  })

  if (loading) return <Placeholder style={{ borderRadius: 8, height }} />

  const shown = under == null ? selected : nearest(columns, under)?.id
  const place = columns.findIndex(({ count, id }) => count > 0 && id === shown)
  const marks = marksOf(columns, width, textScale, place < 0 ? undefined : place)
  const tallest = Math.max(full, ...columns.map(({ count }) => count))
  const tap = (index: number) => {
    const column = nearest(columns, index)
    onSelect(column?.id === selected ? undefined : column)
  }
  return (
    <GestureHandlerRootView style={{ flex: 0 }}>
      <GestureDetector gesture={slide}>
        <Animated.View
          onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
          style={{ flexDirection: 'row', gap: GAP, height }}
        >
          {/* What has room is known with the width. What is drawn then does not fade in. */}
          {width > 0 && (
            <LayoutAnimationConfig skipEntering skipExiting>
              {columns.map((column, index) => (
                <GradeBar
                  key={column.id}
                  {...column}
                  {...marks[index]}
                  dimmed={place >= 0 && place !== index}
                  onPress={() => tap(index)}
                  selected={place === index}
                  sliding={under != null}
                  tallest={tallest}
                  textScale={textScale}
                  words={words}
                />
              ))}
            </LayoutAnimationConfig>
          )}
        </Animated.View>
      </GestureDetector>
    </GestureHandlerRootView>
  )
}
