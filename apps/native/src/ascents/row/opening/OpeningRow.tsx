import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import type { MediaFile } from '../../../media/files'
import { GROUP } from '../../../ui/group'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { Arrow } from './Arrow'
import { wantsWhole } from './note'
import { RowNote } from './RowNote'
import { Thumbs } from './Thumbs'
import { ToggleRow } from './ToggleRow'

interface Props {
  /** No row above or below to line up with: without anything to open, no room is kept for the arrow. */
  alone?: boolean
  /** The first line is all that stands beside the picture: both share their middle. */
  centered?: boolean
  /** Below everything else, whether the row is open or not. */
  end?: ReactNode
  expanded: boolean
  files: MediaFile[]
  /** The first of its group: round corners above. */
  first: boolean
  /** What only the open row shows, below everything else. Text that `label` says too takes `UNSPOKEN`. */
  foot?: ReactNode
  /** The row's own color, by the page it stands on. */
  ground: string
  /** The first line, beside the arrow. */
  head: ReactNode
  /** The ground of the row a link led to. It fades when this turns off. */
  highlight?: boolean
  /** The whole row for a screen reader. What is drawn of it takes `UNSPOKEN`. */
  label: string
  /** The last of its group: round corners and no line below. */
  last: boolean
  /** The picture at the start, `leadingWidth` wide. */
  leading: ReactNode
  leadingWidth: number
  /** `end` holds more once the row is open. */
  more?: boolean
  note?: string
  onMedia: (file: MediaFile) => void
  onToggle: () => void
  /** Draws the note: two lines as `preview`, else whole. */
  renderNote: (markdown: string, preview: boolean) => ReactNode
  testID?: string
}

/** Between the picture at the start and the text. */
export const GAP = 12

/**
 * A row with a note and photos that opens in place, and says so with an arrow. It opens only if that shows more: larger
 * photos, the foot, more at its end, or a note that two lines cut.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function OpeningRow({
  alone = false,
  centered = false,
  end,
  expanded,
  files,
  foot,
  head,
  leading,
  leadingWidth,
  more = false,
  note,
  onMedia,
  onToggle,
  renderNote,
  ...row
}: Props) {
  const motion = useLayoutMotion()
  const [heights, setHeights] = useState({ preview: 0, whole: 0 })
  const sure = more || files.length > 0 || !!foot || (note != null && wantsWhole(note))
  // Half a point apart is rounding, not another line. An open row can always close, also when a sync took away what opened it.
  const opens = expanded || sure || (note != null && heights.whole > heights.preview + 1)
  return (
    <ToggleRow {...row} expanded={expanded} indent={leadingWidth + GAP} onToggle={opens ? onToggle : undefined}>
      <View style={styles.row}>
        <View style={{ width: leadingWidth }}>{leading}</View>
        <View style={styles.body}>
          <View style={[styles.top, centered && { alignItems: 'center', minHeight: leadingWidth }]}>
            <View style={styles.head}>{head}</View>
            {/* A note keeps the room: whether it opens is known only once it is measured. */}
            {(opens || !alone || note != null) && <Arrow expanded={expanded} shown={opens} />}
          </View>
          {note != null && (
            <RowNote
              expanded={expanded}
              measured={!expanded && !sure}
              note={note}
              onHeight={(part, height) => setHeights((before) => ({ ...before, [part]: height }))}
              renderNote={renderNote}
            />
          )}
          {files.length > 0 && (
            // Moves with the end of the note above.
            <Animated.View layout={motion.spring} style={styles.photos}>
              <Thumbs files={files} large={expanded} margin={GROUP.padding} onOpen={onMedia} />
            </Animated.View>
          )}
          {/* A row that is drawn for the first time stands still: only a tap moves it. */}
          <LayoutAnimationConfig skipEntering>
            {expanded && foot && (
              <Animated.View entering={motion.fadeIn} exiting={motion.fadeOut}>
                {foot}
              </Animated.View>
            )}
          </LayoutAnimationConfig>
          {end}
        </View>
      </View>
    </ToggleRow>
  )
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 4 },
  head: { flex: 1 },
  photos: { marginVertical: 4 },
  row: { flexDirection: 'row', gap: GAP },
  top: { flexDirection: 'row', gap: 8 },
})
