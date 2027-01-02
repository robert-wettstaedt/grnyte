import { Badge, Host, Text } from '@expo/ui/jetpack-compose'
import { Stack } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { PressableButton } from '../../ui/press/PressableButton'
import { countLabel, withUnread } from './count'

/** As `InboxButton.tsx`: an icon button of Material's top bar, with Material's badge. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on a phone
export function InboxButton({ onPress, unread }: { onPress: () => void; unread: number | undefined }) {
  const { text } = useTheme()
  const { fadeIn, fadeOut } = useLayoutMotion()
  const count = countLabel(unread)
  const headerRight = () => (
    <PressableButton
      accessibilityLabel={withUnread(m.notifications_title(), unread)}
      accessibilityRole="button"
      atOnce
      onPress={onPress}
      round
      style={styles.button}
      testID="inbox"
    >
      <Icon color={text} name="bell" />
      {count && (
        <Animated.View entering={fadeIn} exiting={fadeOut} pointerEvents="none" style={styles.badge}>
          <View importantForAccessibility="no-hide-descendants">
            <Host matchContents>
              <Badge>
                <Text style={{ typography: 'labelSmall' }}>{count}</Text>
              </Badge>
            </Host>
          </View>
        </Animated.View>
      )}
    </PressableButton>
  )
  return <Stack.Screen options={{ headerRight }} />
}

const styles = StyleSheet.create({
  // From the middle of the icon on, so that a longer count grows away from it.
  badge: { left: 24, position: 'absolute', top: 6 },
  button: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
})
