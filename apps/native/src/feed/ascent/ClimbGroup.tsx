import type { CardAccolade, EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import { eventEntityKey } from '@grnyte/shared/entities/feed/event/entity'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { GROUP } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { MoreRow } from '../rows/MoreRow'
import { ClaimStrip } from './ClaimStrip'
import { Climb, INDENT, type ClimbReader } from './Climb'
import type { ClimbRow } from './entity'
import { cutRows, isSingle, leftOut } from './rules'

interface Props extends ClimbReader {
  /** The reactions to events without a climb of their own, such as a photo's: each names its climb. */
  bars: EventReactionBar[]
  claim: CardAccolade | undefined
  rows: ClimbRow[]
}

/** The climbs of an entry in one group, headed by its claim. A line at its end opens those beyond the first four. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ClimbGroup({ bars, claim, rows, ...reader }: Props) {
  const { hold, spring } = useLayoutMotion()
  const [expanded, setExpanded] = useState(false)
  const { rest, shown } = cutRows(rows, claim?.ref)
  const climb = (row: ClimbRow, index: number) => {
    const key = eventEntityKey(row.ref)
    return (
      <Climb
        {...reader}
        first={claim == null && index === 0}
        key={key}
        last={rest.length === 0 && index === rows.length - 1}
        others={bars.filter((bar) => bar.row === key)}
        row={row}
        single={isSingle(rows)}
      />
    )
  }
  return (
    <View style={styles.group}>
      {claim && <ClaimStrip claim={claim} />}
      {shown.map(climb)}
      {rest.length > 0 && (
        // Only a press lets the climbs and the line leave slowly: when all of it goes, they would lie over what moves up.
        <LayoutAnimationConfig skipExiting>
          {/* Always there: only so it grows from nothing, and uncovers the climbs as the line below moves down. */}
          <Animated.View layout={spring} style={styles.rest}>
            {expanded && (
              <Animated.View exiting={hold}>
                <LayoutAnimationConfig skipExiting>
                  {rest.map((row, index) => climb(row, shown.length + index))}
                </LayoutAnimationConfig>
              </Animated.View>
            )}
          </Animated.View>
          <MoreRow
            expanded={expanded}
            indent={INDENT}
            onToggle={() => setExpanded((open) => !open)}
            text={leftOut(rest)}
          />
        </LayoutAnimationConfig>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  // The rows keep the page's margin themselves, and so does the entry around them.
  group: { marginHorizontal: -GROUP.margin },
  rest: { overflow: 'hidden' },
})
