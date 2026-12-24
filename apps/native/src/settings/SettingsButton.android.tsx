import { Stack } from 'expo-router'
import { Pressable } from 'react-native'
import { Icon } from '../icons/Icon'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'

/** As `SettingsButton.tsx`: an icon button of Material's top bar. */
export function SettingsButton({ onPress }: { onPress: () => void }) {
  const colors = useTheme()
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <Pressable
            accessibilityLabel={m.settings_title()}
            accessibilityRole="button"
            android_ripple={{ borderless: true, color: colors.border }}
            onPress={onPress}
            style={{ alignItems: 'center', height: 48, justifyContent: 'center', width: 48 }}
            testID="settings"
          >
            <Icon color={colors.text} name="settings" />
          </Pressable>
        ),
      }}
    />
  )
}
