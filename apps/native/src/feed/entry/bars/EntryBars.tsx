import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTheme } from '../../../theme/useTheme'
import { GROUP } from '../../../ui/group'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { ReactionBar } from '../../reaction/ReactionBar'
import { firstShown, type barsOf } from './bars'

interface Props {
  bars: ReturnType<typeof barsOf>
  /** Rows stand above it: a line parts them. */
  lined?: boolean
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
}

/** The reactions at the end of an entry. */
export function EntryBars({ bars, lined = false, onReact }: Props) {
  const { divider } = useTheme()
  const { spring } = useLayoutMotion()
  const first = firstShown(bars)
  return (
    // Moves with what opens above it.
    <Animated.View layout={spring}>
      {bars.map(({ adds, bar }, index) => (
        <ReactionBar
          adds={adds}
          bar={bar}
          key={bar.eventId}
          onReact={(emoji) => onReact(bar.eventId, emoji)}
          // Without a first one, only a bar can show whose open bubble took its last reaction back.
          style={[styles.bar, lined && (first < 0 || index === first) && [styles.lined, { borderColor: divider }]]}
        />
      ))}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // The words above end with their own room.
  bar: { marginHorizontal: GROUP.padding, marginTop: 0, paddingBottom: 12 },
  lined: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12 },
})
