import type { CardAccolade } from '@grnyte/shared/entities/feed/event/card/card'
import { eventEntityKey } from '@grnyte/shared/entities/feed/event/entity'
import { StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ClaimStrip } from './ClaimStrip'
import { Climb, INDENT, type ClimbReader } from './Climb'
import type { ClimbRow, FeedEntity } from './entity'
import { climbOrder, isSingle, leftOut } from './rules'

interface Props extends ClimbReader {
  claim: CardAccolade | undefined
  /** The photos of all climbs, also of those left out. */
  files: NonNullable<FeedEntity['files']>
  /** How many climbs the entry leaves out. */
  more: number
  rows: ClimbRow[]
}

/** The climbs of an entry in one group, headed by its claim. */
export function ClimbGroup({ claim, files, more, rows, ...reader }: Props) {
  const { muted, surface } = useTheme()
  const { spring } = useLayoutMotion()
  return (
    <View style={styles.group}>
      {claim && <ClaimStrip claim={claim} />}
      {climbOrder(rows, claim?.ref).map((row, index) => (
        <Climb
          {...reader}
          first={claim == null && index === 0}
          key={eventEntityKey(row.ref)}
          last={more === 0 && index === rows.length - 1}
          row={row}
          single={isSingle(rows, more)}
        />
      ))}
      {more > 0 && (
        <Animated.View layout={spring} style={[groupRow(false, true), styles.more, { backgroundColor: surface }]}>
          <Text style={[styles.count, { color: muted }]}>{leftOut(more, files, rows)}</Text>
        </Animated.View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 13, lineHeight: 18 },
  // The rows keep the page's margin themselves, and so does the entry around them.
  group: { marginHorizontal: -GROUP.margin },
  more: { paddingLeft: GROUP.padding + INDENT, paddingRight: GROUP.padding, paddingVertical: 10 },
})
