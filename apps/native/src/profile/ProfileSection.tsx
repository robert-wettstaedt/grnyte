import type { ReactNode } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { LARGE_HEADING } from '../ui/a11y/textScale'
import { GROUP } from '../ui/group'

interface Props {
  /** At the end of the line, in large text below the title: a control for what stands under it. */
  children?: ReactNode
  title: string
}

/** The words above a part of the profile, a level over the headings within it. */
export function ProfileSection({ children, title }: Props) {
  const stacked = useWindowDimensions().fontScale > LARGE_HEADING
  return (
    <View style={[styles.section, stacked ? styles.column : styles.row]}>
      <ThemedText accessibilityRole="header" dynamicTypeRamp="title2" style={styles.title}>
        {title}
      </ThemedText>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-start', gap: 4 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  section: { marginHorizontal: GROUP.margin, marginTop: 32 },
  title: {
    // Apple's bold Title 2, Material's title large.
    flexShrink: 1,
    fontSize: 22,
    fontWeight: Platform.OS === 'ios' ? '700' : '400',
    lineHeight: 28,
  },
})
