import { Pressable } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'

/** The cross in Android's top bar. iOS uses the system's bar button. */
export function CloseButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useTheme()
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      android_ripple={{ borderless: true, color: colors.border }}
      onPress={onPress}
      style={{ alignItems: 'center', height: 48, justifyContent: 'center', width: 48 }}
      testID="formCancel"
    >
      <Icon color={colors.text} name="close" />
    </Pressable>
  )
}
