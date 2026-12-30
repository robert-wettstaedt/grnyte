import { Stack } from 'expo-router'
import { Icon } from '../icons/Icon'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'
import { PressableButton } from '../ui/press/PressableButton'

/** As `SettingsButton.tsx`: an icon button of Material's top bar. */
export function SettingsButton({ onPress }: { onPress: () => void }) {
  const colors = useTheme()
  return (
    <Stack.Screen
      options={{
        headerRight: () => (
          <PressableButton
            accessibilityLabel={m.settings_title()}
            accessibilityRole="button"
            atOnce
            onPress={onPress}
            round
            style={{ alignItems: 'center', height: 48, justifyContent: 'center', width: 48 }}
            testID="settings"
          >
            <Icon color={colors.text} name="settings" />
          </PressableButton>
        ),
      }}
    />
  )
}
