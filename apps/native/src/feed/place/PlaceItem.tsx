import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'
import { BADGE, GROUP, groupRow, PICTURE_GAP, SEPARATOR, TEXT_START } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import type { RowPlace } from '../entry/RowsEntry'
import { ReactionBar } from '../reaction/ReactionBar'
import type { EntryRow, FeedEntity } from '../rows/entity'
import { NameLine } from '../rows/NameLine'
import { showsAdd } from '../rows/rules'
import { useNameLine } from '../rows/useNameLine'
import { BlockMap } from './map/BlockMap'
import { placeKind, spokenPlace } from './rules'

interface Props extends RowPlace {
  /** Where a new block stands. */
  at?: FeedEntity['geolocation']
  gradeOf: (id: number) => string | undefined
  onOpen: () => void
  onReact: (eventId: number, emoji: string | undefined) => void
  row: EntryRow
  /** Where it lies, or empty. */
  where: string
}

/** One area, block or route of an entry. It opens the place; the reactions below it are apart from that. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function PlaceItem({ at, first, gradeOf, last, onOpen, onReact, row, single, where }: Props) {
  const { border, muted, selected, surface } = useTheme()
  const { spring } = useLayoutMotion()
  const line = useNameLine(row.entity, gradeOf)
  // Beside the name: without a line below it, that one stands in the middle of the grade and the stars.
  const height = where ? line.first : line.height
  const [pressed, setPressed] = useState(false)
  const { bar, entity } = row
  return (
    <Animated.View
      layout={spring}
      style={[groupRow(first, last), { backgroundColor: pressed && Platform.OS === 'ios' ? selected : surface }]}
    >
      <Pressable
        accessibilityLabel={spokenPlace(row, where, gradeOf)}
        accessibilityRole="link"
        android_ripple={{ color: selected }}
        onPress={onOpen}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        testID={`place-${row.ref.type}-${row.ref.id}`}
      >
        {at != null && (
          <View style={styles.map}>
            <BlockMap at={at} />
          </View>
        )}
        <View style={styles.row}>
          <View style={[styles.icon, { height }]}>
            <Icon color={muted} name={placeKind(row).icon} size={20} />
          </View>
          <View style={styles.body}>
            <NameLine detail={where} entity={entity} gradeOf={gradeOf} />
          </View>
          <View style={[styles.arrow, { height }]}>
            <Icon color={muted} name="chevron-right" size={16} />
          </View>
        </View>
      </Pressable>
      {/* Those of the only place stand below its box. */}
      {!single && bar && (
        <ReactionBar
          adds={showsAdd(row, false)}
          bar={bar}
          onReact={(emoji) => onReact(bar.eventId, emoji)}
          style={styles.reactions}
        />
      )}
      {SEPARATOR && !last && (
        <Animated.View layout={spring} style={[SEPARATOR, { backgroundColor: border, left: TEXT_START }]} />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // As far from the grade as the arrow of an ascent.
  arrow: { justifyContent: 'center', marginLeft: 8 - PICTURE_GAP },
  body: { flex: 1 },
  icon: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  map: {
    borderRadius: 8,
    marginLeft: TEXT_START,
    marginRight: GROUP.padding,
    marginTop: 12,
    overflow: 'hidden',
  },
  // The link above ends 12 below its text already.
  reactions: { marginTop: 0, paddingBottom: 12, paddingLeft: TEXT_START, paddingRight: GROUP.padding },
  row: { flexDirection: 'row', gap: PICTURE_GAP, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
})
