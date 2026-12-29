import type { ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { LARGE_HEADING, MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP, GROUP_HEADING, useGroupColors } from '../../ui/group'

interface Props {
  /** At the end of the line: how many there are. */
  children?: ReactNode
  title: string
}

/** The words above a part of a route's or a place's page. */
export function SectionHeading({ children, title }: Props) {
  const { heading } = useGroupColors()
  // By the text size, never by what fits: the page would jump when a tap makes the count longer.
  const stacked = useWindowDimensions().fontScale > LARGE_HEADING
  return (
    <View style={[styles.heading, stacked ? styles.column : styles.row]}>
      <ThemedText
        accessibilityRole="header"
        maxFontSizeMultiplier={MAX_TEXT_SCALE}
        style={[GROUP_HEADING, styles.title, { color: heading }]}
      >
        {title}
      </ThemedText>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-start', gap: 4 },
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin, paddingTop: 24 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  title: { flexShrink: 1 },
})
