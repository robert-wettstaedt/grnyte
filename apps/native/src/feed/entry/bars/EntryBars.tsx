import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { ROW_AVATAR } from '../../../profile/Avatar'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { ReactionBar } from '../../reaction/ReactionBar'
import type { barsOf } from './bars'

interface Props {
  bars: ReturnType<typeof barsOf>
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
}

/** The reactions at the end of an entry. */
export function EntryBars({ bars, onReact }: Props) {
  const { spring } = useLayoutMotion()
  return (
    // Moves with what opens above it.
    <Animated.View layout={spring} style={styles.bars}>
      {bars.map(({ adds, bar }) => (
        <ReactionBar adds={adds} bar={bar} key={bar.eventId} onReact={(emoji) => onReact(bar.eventId, emoji)} />
      ))}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Takes the frame's own space back: a bar brings its own, and without one there is none.
  bars: { marginTop: -12, paddingLeft: ROW_AVATAR + 12 },
})
