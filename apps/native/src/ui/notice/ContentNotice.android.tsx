import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { FormButton } from '../../forms/actions/FormButton'
import { Icon } from '../../icons/Icon'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT } from '../a11y/textScale'
import { useLayoutMotion } from '../motion/useLayoutMotion'
import type { ContentNoticeProps } from './props'
import { useSpoken } from './useSpoken'

/** As `ContentNotice.tsx`. Material has no such component: its type and colors in Apple's arrangement. */
export function ContentNotice({ action, announce = false, description, icon, testID, title }: ContentNoticeProps) {
  const { muted } = useTheme()
  const { fadeIn } = useLayoutMotion()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  useSpoken(title == null ? description : `${title}. ${description}`, announce)
  return (
    <Animated.View entering={fadeIn} style={styles.notice} testID={testID}>
      <Icon color={muted} name={icon} size={48} />
      <View style={styles.words}>
        {title != null && (
          <ThemedText accessibilityRole="header" style={styles.title}>
            {title}
          </ThemedText>
        )}
        <Text style={[styles.description, { color: muted }]}>{description}</Text>
      </View>
      {action && (
        <View style={styles.action}>
          {/* An inline button never wraps its label, so large text gets the whole width. The key: a `Host` reads it once. */}
          <FormButton inline={!large} key={String(large)} outlined testID="noticeAction" {...action} />
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  action: { alignItems: 'center', alignSelf: 'stretch', marginTop: 24 },
  description: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  notice: {
    alignItems: 'center',
    alignSelf: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    maxWidth: 400,
    padding: 24,
  },
  title: { fontSize: 24, lineHeight: 32, textAlign: 'center' },
  words: { gap: 8, marginTop: 16 },
})
