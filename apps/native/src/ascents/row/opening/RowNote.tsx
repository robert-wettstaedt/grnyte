import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { FADE, useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { staysDrawn } from './note'
import { UNSPOKEN } from './ToggleRow'

interface Props {
  expanded: boolean
  /** Whether to draw the whole note unseen while the row is closed, for its height. */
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
  const closed = !expanded
  const whole = expanded || measured || staysDrawn(note)
  return (
    // Uncovers the note as fast as what stands below moves away, or that would lie on it.
    <Animated.View layout={motion.spring} style={styles.note}>
      <View
        {...(expanded && UNSPOKEN)}
        onLayout={({ nativeEvent: { layout } }) => onHeight('preview', layout.height)}
        pointerEvents={expanded ? 'none' : 'auto'}
        style={expanded && styles.unseen}
      >
        {renderNote(note, true)}
      </View>
      {whole && (
        // Fades while the row closes, or it would leave a gap at once.
        <Animated.View
          {...(closed && UNSPOKEN)}
          exiting={expanded ? motion.fadeOut : undefined}
          onLayout={({ nativeEvent: { layout } }) => onHeight('whole', layout.height)}
          pointerEvents={closed ? 'none' : 'auto'}
          style={[
            closed && styles.unseen,
            { transitionDuration: closed && motion.fadeOut ? FADE : 0, transitionProperty: 'opacity' },
          ]}
        >
          {renderNote(note, false)}
        </Animated.View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  note: { overflow: 'hidden' },
  unseen: { left: 0, opacity: 0, position: 'absolute', right: 0, top: 0 },
})
