import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { namesPlaces } from './note'
import { UNSPOKEN } from './ToggleRow'

interface Props {
  expanded: boolean
  /** Whether to draw the whole note unseen too, for its height. */
  measured: boolean
  note: string
  onHeight: (part: 'preview' | 'whole', height: number) => void
  /** Draws it: two lines as `preview`, else whole. */
  renderNote: (markdown: string, preview: boolean) => ReactNode
}

/** The note of a row that opens: two lines, and whole once it is open. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories in OpeningRow
export function RowNote({ expanded, measured, note, onHeight, renderNote }: Props) {
  const motion = useLayoutMotion()
  return (
    // Uncovers the note as fast as what stands below moves away, or that would lie on it.
    <Animated.View layout={motion.spring} style={styles.note}>
      {/* The whole note fades while the row closes, or it would leave a gap at once. One that names places is never
      drawn anew: it would read them again and show placeholders for a moment. */}
      <Animated.View
        exiting={expanded ? motion.fadeOut : undefined}
        key={expanded && !namesPlaces(note) ? 'whole' : 'preview'}
        onLayout={({ nativeEvent: { layout } }) => !expanded && onHeight('preview', layout.height)}
      >
        {renderNote(note, !expanded)}
        {/* Never seen: only drawing the whole note tells whether two lines hold it. */}
        {measured && (
          <View
            {...UNSPOKEN}
            onLayout={({ nativeEvent: { layout } }) => onHeight('whole', layout.height)}
            pointerEvents="none"
            style={styles.measured}
          >
            {renderNote(note, false)}
          </View>
        )}
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  measured: { left: 0, opacity: 0, position: 'absolute', right: 0, top: 0 },
  note: { overflow: 'hidden' },
})
