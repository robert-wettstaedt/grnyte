import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { BADGE, GROUP, groupRow, PICTURE_GAP, useFirstLine } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import type { Changed } from './changed'
import { ChangesSheet } from './ChangesSheet'
import type { ChangeReader } from './values'

const IOS = Platform.OS === 'ios'

interface Props {
  changed: readonly Changed[] | undefined
  /** Nothing stands above it in its box. */
  first?: boolean
  reader: ChangeReader
  style?: ViewStyle
}

/** The last row of an entry about an edit: it opens the list of what changed. Nothing where nothing can be listed. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function ChangesRow({ changed = [], first = false, reader, style }: Props) {
  const { muted, selected, surface, text, tint } = useTheme()
  const { fadeInLate, spring } = useLayoutMotion()
  const height = useFirstLine()
  const [open, setOpen] = useState(false)
  const [pressed, setPressed] = useState(false)
  return (
    // Always there, so that only a sync lets the row come in.
    <LayoutAnimationConfig skipEntering>
      {changed.length > 0 && (
        <Animated.View
          entering={fadeInLate}
          layout={spring}
          style={[groupRow(first, true), { backgroundColor: pressed && IOS ? selected : surface }, style]}
        >
          <Pressable
            accessibilityLabel={m.events_showChanges()}
            accessibilityRole="button"
            android_ripple={{ color: selected }}
            onPress={() => setOpen(true)}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            style={styles.row}
            testID="showChanges"
          >
            <View style={[styles.icon, { height }]}>
              <Icon color={IOS ? tint : muted} name="history" size={20} />
            </View>
            {/* A button in a list: violet on iOS, a plain row in Material. No arrow, which stands for another page. */}
            <View style={[styles.words, { minHeight: height }]}>
              <ThemedText style={[styles.text, { color: IOS ? tint : text }]}>{m.events_showChanges()}</ThemedText>
            </View>
          </Pressable>
        </Animated.View>
      )}
      {/* Apart from the row: it closes when a sync takes the row away, and stays closed when the row comes back. */}
      <ChangesSheet
        changed={changed}
        onClose={() => setOpen(false)}
        open={open && changed.length > 0}
        reader={reader}
      />
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  row: {
    flexDirection: 'row',
    gap: PICTURE_GAP,
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 12,
  },
  text: { fontSize: 17, lineHeight: 22 },
  words: { flex: 1, justifyContent: 'center' },
})
