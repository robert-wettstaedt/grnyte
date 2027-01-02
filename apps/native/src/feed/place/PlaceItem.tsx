import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import type { GradeOf } from '../../settings/useGradeOf'
import { GROUP, TEXT_START } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ReactionBar } from '../reaction/ReactionBar'
import type { EntryRow, FeedEntity } from '../rows/entity'
import { showsAdd } from '../rows/rules'
import { PlaceLink } from './PlaceLink'

interface Props {
  /** Where a new block stands. */
  at?: FeedEntity['geolocation']
  gradeOf: GradeOf
  onOpen: () => void
  onReact: (eventId: number, emoji: string | undefined) => void
  row: EntryRow
  single: boolean
  /** Where it lies, or empty. */
  where: string
}

/** One area, block or route of an entry. It opens the place; the reactions below it are apart from that. */
export function PlaceItem({ at, gradeOf, onOpen, onReact, row, single, where }: Props) {
  const { spring } = useLayoutMotion()
  const { bar } = row
  return (
    <Animated.View layout={spring} style={styles.place}>
      <PlaceLink at={at} gradeOf={gradeOf} onOpen={onOpen} place={row} where={where} />
      {/* Those of the only place stand at the end of the card. */}
      {!single && bar && (
        <ReactionBar
          adds={showsAdd(row, false)}
          bar={bar}
          onReact={(emoji) => onReact(bar.eventId, emoji)}
          style={styles.reactions}
        />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  place: { overflow: 'hidden' },
  // The link above ends 12 below its text already.
  reactions: { marginTop: 0, paddingBottom: 12, paddingLeft: TEXT_START, paddingRight: GROUP.padding },
})
