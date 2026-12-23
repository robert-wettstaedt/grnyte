import { useState } from 'react'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { m } from '../../../../paraglide/messages'
import { useTheme } from '../../../../theme/useTheme'
import { GradeThumb, TOUCH } from './GradeThumb'

export interface GradeTrackProps {
  disabled: boolean
  /** The rungs of the two thumbs. */
  ends: readonly [low: number, high: number]
  labels: string[]
  onMove: (thumb: 0 | 1, rung: number) => void
  width: number
}

/** The line between the lowest and the highest grade, with a thumb at each end of the chosen part. Android has its own. */
export function GradeTrack({ disabled, ends: [low, high], labels, onMove, width }: GradeTrackProps) {
  const { border, tint } = useTheme()
  const last = labels.length - 1
  const step = last > 0 ? width / last : 0
  const from = useSharedValue(low * step)
  const to = useSharedValue(high * step)
  const [moving, setMoving] = useState<readonly [low: boolean, high: boolean]>([false, false])
  // Scaled, not sized: a width would lay the form out again with every move. Its ends lie under the thumbs.
  const chosen = useAnimatedStyle(() => ({
    transform: [{ translateX: from.get() }, { scaleX: (to.get() - from.get()) / width }],
  }))

  return (
    <GestureHandlerRootView style={{ height: TOUCH, justifyContent: 'center', marginHorizontal: TOUCH / 2 }}>
      <View pointerEvents="none" style={{ backgroundColor: border, borderRadius: 3, height: 6 }} />
      <Animated.View
        pointerEvents="none"
        style={[
          { backgroundColor: tint, height: 6, left: 0, position: 'absolute', right: 0, transformOrigin: 'left' },
          chosen,
        ]}
      />
      <GradeThumb
        disabled={disabled || step === 0}
        grade={labels[low]}
        label={`${m.filter_grade()} min`}
        limits={[0, high]}
        moving={moving[0]}
        onMove={(rung) => onMove(0, rung)}
        onMoving={(now) => setMoving(([, high]) => [now, high])}
        // On one spot, the thumb that has further to go lies on top, or both would be stuck at an end.
        onTop={low > last / 2}
        rung={low}
        step={step}
        testID="gradeMin"
        x={from}
      />
      <GradeThumb
        disabled={disabled || step === 0}
        grade={labels[high]}
        label={`${m.filter_grade()} max`}
        limits={[low, last]}
        moving={moving[1]}
        onMove={(rung) => onMove(1, rung)}
        onMoving={(now) => setMoving(([low]) => [low, now])}
        onTop={false}
        rung={high}
        step={step}
        testID="gradeMax"
        x={to}
      />
    </GestureHandlerRootView>
  )
}
