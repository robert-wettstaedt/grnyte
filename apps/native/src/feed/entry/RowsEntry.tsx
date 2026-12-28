import { eventEntityKey } from '@grnyte/shared/entities/feed/event/entity'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import type { MediaFile } from '../../media/files'
import { GROUP } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ChangesRow } from '../change/ChangesRow'
import type { ChangeReader } from '../change/values'
import type { EntryRow, FeedView } from '../rows/entity'
import { MoreRow } from '../rows/MoreRow'
import { PhotoStrip } from '../rows/PhotoStrip'
import { cutRows, isSingle, leftOut } from '../rows/rules'
import { barsOf } from './bars/bars'
import { EntryBars } from './bars/EntryBars'
import { ClaimStrip } from './ClaimStrip'
import { FeedEntry } from './FeedEntry'

export interface RowPlace {
  first: boolean
  last: boolean
  /** The only row of its entry: its photos and reactions stand outside of it. */
  single: boolean
}

interface Props
  extends Omit<ChangeReader, 'now'>, Omit<ComponentProps<typeof FeedEntry>, 'children' | 'onOpen' | 'view'> {
  /** The rows show their own photos, so only those of a single one stand large beside it. */
  inRows?: boolean
  onMedia: (file: MediaFile) => void
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  renderRow: (row: EntryRow, place: RowPlace) => ReactNode
  view: FeedView
}

/** An entry about one or several things: each in a row of one group, headed by a claim, and their photos. A line at the
 *  group's end opens the rows beyond the first four. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function RowsEntry({ gradeOf, imperial, inRows = false, onMedia, onReact, renderRow, view, ...entry }: Props) {
  const { fadeInLate, hold, spring } = useLayoutMotion()
  const [expanded, setExpanded] = useState(false)
  const { accolade: claim, changed, files, rows } = view
  const hasChanges = !!changed?.length
  const single = isSingle(rows)
  const { rest, shown } = cutRows(rows, claim?.ref)
  const photos = (single || !inRows) && <PhotoStrip files={files} onOpen={onMedia} />
  const drawn = (row: EntryRow, index: number) => {
    const key = eventEntityKey(row.ref)
    return (
      // A row that leaves goes at once, and does not wait for a bar inside it to fade.
      <LayoutAnimationConfig key={key} skipExiting>
        <Animated.View entering={fadeInLate} layout={spring}>
          {renderRow(row, {
            first: claim == null && index === 0,
            last: !hasChanges && rest.length === 0 && index === rows.length - 1,
            single,
          })}
        </Animated.View>
      </LayoutAnimationConfig>
    )
  }
  return (
    <FeedEntry {...entry} view={view}>
      {claim == null && photos}
      <View style={styles.group}>
        {claim && <ClaimStrip claim={claim} />}
        {/* Only a row that joins the others later comes in. */}
        <LayoutAnimationConfig skipEntering>{shown.map(drawn)}</LayoutAnimationConfig>
        {rest.length > 0 && (
          // Only a press lets the rows and the line leave slowly: when all of it goes, they would lie over what moves up.
          <LayoutAnimationConfig skipExiting>
            {/* Always there: only so it grows from nothing, and uncovers the rows as the line below moves down. */}
            <Animated.View layout={spring} style={styles.rest}>
              {expanded && (
                <Animated.View exiting={hold}>
                  <LayoutAnimationConfig skipEntering>
                    {rest.map((row, index) => drawn(row, shown.length + index))}
                  </LayoutAnimationConfig>
                </Animated.View>
              )}
            </Animated.View>
            <MoreRow
              expanded={expanded}
              last={!hasChanges}
              onToggle={() => setExpanded((open) => !open)}
              text={leftOut(rest, inRows)}
            />
          </LayoutAnimationConfig>
        )}
        <ChangesRow changed={changed} reader={{ gradeOf, imperial, now: entry.now }} />
      </View>
      {claim != null && photos}
      {/* Of several, each row has its own. */}
      {single && <EntryBars bars={barsOf(view)} onReact={onReact} />}
    </FeedEntry>
  )
}

const styles = StyleSheet.create({
  // The rows keep the page's margin themselves, and so does the entry around them.
  group: { marginHorizontal: -GROUP.margin },
  rest: { overflow: 'hidden' },
})
