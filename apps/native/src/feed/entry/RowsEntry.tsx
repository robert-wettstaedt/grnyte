import { eventEntityKey } from '@grnyte/shared/entities/feed/event/entity'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import type { MediaFile } from '../../media/files'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ChangesRow } from '../change/ChangesRow'
import type { ChangeReader } from '../change/values'
import type { EntryRow, FeedView } from '../rows/entity'
import { MoreRow } from '../rows/MoreRow'
import { PhotoStrip } from '../rows/photos/PhotoStrip'
import { RowLine } from '../rows/RowLine'
import { cutRows, isSingle, leftOut } from '../rows/rules'
import { barsOf } from './bars/bars'
import { EntryBars } from './bars/EntryBars'
import { ClaimStrip } from './ClaimStrip'
import { FeedEntry } from './FeedEntry'

interface Props
  extends Omit<ChangeReader, 'now'>, Omit<ComponentProps<typeof FeedEntry>, 'children' | 'onOpen' | 'view'> {
  /** The rows show their own photos, so only those of a single one stand large beside it. */
  inRows?: boolean
  onMedia: (file: MediaFile) => void
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  /** `single` is the only row of its entry: its photos stand above it and its reactions at the end of the card. */
  renderRow: (row: EntryRow, single: boolean) => ReactNode
  view: FeedView
}

/** An entry about one or several things: each in a row of its card, headed by a claim, and their photos. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function RowsEntry({ gradeOf, imperial, inRows = false, onMedia, onReact, renderRow, view, ...entry }: Props) {
  const { fadeInLate, hold, spring } = useLayoutMotion()
  const [expanded, setExpanded] = useState(false)
  const { accolade: claim, changed, files, rows } = view
  const single = isSingle(rows)
  const { rest, shown } = cutRows(rows, claim?.ref)
  const drawn = (row: EntryRow) => (
    // A row that leaves goes at once, and does not wait for a bar inside it to fade.
    <LayoutAnimationConfig key={eventEntityKey(row.ref)} skipExiting>
      <Animated.View entering={fadeInLate} layout={spring}>
        <RowLine />
        {renderRow(row, single)}
      </Animated.View>
    </LayoutAnimationConfig>
  )
  return (
    <FeedEntry {...entry} claim={claim && <ClaimStrip claim={claim} />} view={view}>
      {(single || !inRows) && <PhotoStrip files={files} onOpen={onMedia} />}
      {/* Only a row that joins the others later comes in. */}
      <LayoutAnimationConfig skipEntering>{shown.map(drawn)}</LayoutAnimationConfig>
      {rest.length > 0 && (
        // Only a press lets the rows and the line leave slowly: when all of it goes, they would lie over what moves up.
        <LayoutAnimationConfig skipExiting>
          {/* Always there: only so it grows from nothing, and uncovers the rows as the line below moves down. */}
          <Animated.View layout={spring} style={styles.rest}>
            {expanded && (
              <Animated.View exiting={hold}>
                <LayoutAnimationConfig skipEntering>{rest.map(drawn)}</LayoutAnimationConfig>
              </Animated.View>
            )}
          </Animated.View>
          <Animated.View layout={spring}>
            <RowLine />
            <MoreRow expanded={expanded} onToggle={() => setExpanded((open) => !open)} text={leftOut(rest, inRows)} />
          </Animated.View>
        </LayoutAnimationConfig>
      )}
      <ChangesRow changed={changed} reader={{ gradeOf, imperial, now: entry.now }} />
      {/* Of several, each row has its own. */}
      {single && <EntryBars bars={barsOf(view)} lined onReact={onReact} />}
    </FeedEntry>
  )
}

const styles = StyleSheet.create({
  rest: { overflow: 'hidden' },
})
