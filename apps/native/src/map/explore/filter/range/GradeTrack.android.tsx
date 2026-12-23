import { Host } from '@expo/ui'
import { RangeSlider } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, height, padding } from '@expo/ui/jetpack-compose/modifiers'
import { useRef, useState } from 'react'
import { View } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { useTheme } from '../../../../theme/useTheme'
import { TOUCH } from './GradeThumb'
import type { GradeTrackProps } from './GradeTrack'

/** Half of Material's thumb: its middle rests that far from the end of the slider. */
const INSET = 2
/** Milliseconds a thumb let go waits before it moves onto its grade: time for a finger to take the other one. */
const SETTLE = 150

/** As `GradeTrack.tsx`: Material's slider. It keeps its own place, so a form that redraws cannot move it back. */
export function GradeTrack({ disabled, ends: [low, high], labels, onMove, width }: GradeTrackProps) {
  const { border, tint } = useTheme()
  // It only takes a value that changed, so a nudge puts a thumb let go between two grades onto its own.
  const [nudge, setNudge] = useState(0)
  /** What it had when it started to move: a new value would take the thumb out of the finger. */
  const [held, setHeld] = useState<readonly [start: number, end: number]>()
  const [startValue, endValue] = held ?? [low + nudge, high - nudge]
  /** The rungs last sent while it moves: `ends` may be behind. */
  const sent = useRef<readonly [low: number, high: number]>(undefined)
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined)
  const settleIn = (ms: number) => {
    clearTimeout(settling.current)
    settling.current = setTimeout(() => {
      sent.current = undefined
      setHeld(undefined)
      setNudge((last) => (last === 0 ? 0.0001 : 0))
    }, ms)
  }

  return (
    // Claimed, or the sheet takes a touch that strays up or down.
    <View
      onResponderGrant={() => {
        // Even a touch that has not moved yet is lost to a new value. Later still: this one may never move.
        if (held) settleIn(1000)
        return true
      }}
      onResponderTerminationRequest={() => false}
      onStartShouldSetResponderCapture={() => !disabled}
    >
      {/* Silent: TalkBack does not take Material's thumbs for sliders and cannot move them. */}
      <Host importantForAccessibility="no-hide-descendants" style={{ height: TOUCH }}>
        <RangeSlider
          colors={{ activeTrackColor: tint, inactiveTrackColor: border, thumbColor: tint }}
          enabled={!disabled}
          endValue={endValue}
          modifiers={[fillMaxWidth(), padding(TOUCH / 2 - INSET, 0, TOUCH / 2 - INSET, 0), height(TOUCH)]}
          onValueChange={({ endInclusive, start }) => {
            clearTimeout(settling.current)
            setHeld((last) => last ?? [startValue, endValue])
            const [lastLow, lastHigh] = sent.current ?? [low, high]
            const now = [Math.round(start), Math.round(endInclusive)] as const
            sent.current = now
            if (now[0] !== lastLow) onMove(0, now[0])
            if (now[1] !== lastHigh) onMove(1, now[1])
          }}
          onValueChangeFinished={() => settleIn(SETTLE)}
          startValue={startValue}
          trackRange={{ endInclusive: Math.max(1, labels.length - 1), start: 0 }}
        />
      </Host>
      {([low, high] as const).map((rung, thumb) => (
        <View
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          accessibilityLabel={`${m.filter_grade()} ${thumb === 0 ? 'min' : 'max'}`}
          // React Native does not announce a changed text value.
          accessibilityLiveRegion="polite"
          accessibilityRole="adjustable"
          accessibilityState={{ disabled }}
          accessibilityValue={{ text: labels[rung] }}
          accessible
          key={thumb}
          onAccessibilityAction={({ nativeEvent }) =>
            onMove(thumb === 0 ? 0 : 1, rung + (nativeEvent.actionName === 'increment' ? 1 : -1))
          }
          // Not "none": a finger exploring with TalkBack would not find it.
          pointerEvents="box-none"
          style={{
            height: TOUCH,
            left: labels.length > 1 ? (rung * width) / (labels.length - 1) : 0,
            position: 'absolute',
            width: TOUCH,
          }}
          testID={thumb === 0 ? 'gradeMin' : 'gradeMax'}
        />
      ))}
    </View>
  )
}
