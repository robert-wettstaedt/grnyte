import { Fragment, useRef } from 'react'
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useReducedMotion } from '../../loading/reducedMotion'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP } from '../../ui/group'
import { PressableRow } from '../../ui/press/PressableRow'
import { keyOf, type Crumb } from '../item'

interface Props {
  onJump: (crumb: Crumb) => void
  /** The region first, the level that shows last. */
  path: readonly Crumb[]
}

/** Where the level lies, as one line that scrolls sideways: every part but the last leads back up to it. */
export function PathLine({ onJump, path }: Props) {
  const { muted, tint } = useTheme()
  const still = useReducedMotion()
  const line = useRef<ScrollViewInstance>(null)
  const opened = useRef(false)
  return (
    <ScrollView
      contentContainerStyle={styles.line}
      horizontal
      keyboardShouldPersistTaps="handled"
      // The level that shows is the end of the line, and a long path would hide it.
      onContentSizeChange={() => {
        line.current?.scrollToEnd({ animated: opened.current && !still })
        opened.current = true
      }}
      // A turn of the device changes the room, not the line.
      onLayout={() => line.current?.scrollToEnd({ animated: false })}
      ref={line}
      showsHorizontalScrollIndicator={false}
      style={styles.scroll}
      testID="path"
    >
      {path.map((crumb, index) => {
        const here = index === path.length - 1
        return (
          <Fragment key={keyOf(crumb)}>
            {index > 0 && (
              <View style={styles.arrow}>
                <Icon color={muted} name="chevron-right" size={14} />
              </View>
            )}
            {here ? (
              <View
                accessibilityLabel={`${m.moves_where()}: ${crumb.label}`}
                accessible
                style={styles.part}
                testID="path-here"
              >
                <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.text, styles.here]}>
                  {crumb.label}
                </ThemedText>
              </View>
            ) : (
              <PressableRow
                accessibilityRole="link"
                onPress={() => onJump(crumb)}
                style={styles.part}
                testID={`path-${keyOf(crumb)}`}
              >
                <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.text, { color: tint }]}>
                  {crumb.label}
                </ThemedText>
              </PressableRow>
            )}
          </Fragment>
        )
      })}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  arrow: { justifyContent: 'center' },
  here: { fontWeight: '600' },
  line: { alignItems: 'stretch', paddingHorizontal: GROUP.margin + GROUP.padding - 8 },
  // As high as a finger needs on both systems, and as wide at least.
  part: { borderRadius: 8, justifyContent: 'center', minHeight: 48, minWidth: 48, paddingHorizontal: 8 },
  scroll: { flexGrow: 0 },
  text: { fontSize: 15, lineHeight: 20 },
})
