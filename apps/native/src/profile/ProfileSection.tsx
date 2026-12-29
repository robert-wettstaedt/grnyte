import { Platform, StyleSheet } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { GROUP } from '../ui/group'

interface Props {
  title: string
}

/** The words above a part of the profile, a level over the headings within it. */
export function ProfileSection({ title }: Props) {
  return (
    <ThemedText accessibilityRole="header" dynamicTypeRamp="title2" style={styles.title}>
      {title}
    </ThemedText>
  )
}

const styles = StyleSheet.create({
  title: {
    // Apple's bold Title 2, Material's title large.
    fontSize: 22,
    fontWeight: Platform.OS === 'ios' ? '700' : '400',
    lineHeight: 28,
    marginHorizontal: GROUP.margin,
    marginTop: 32,
  },
})
