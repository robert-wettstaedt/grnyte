import type { SymbolIconName } from '@grnyte/shared/theme/icons'
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { Pressable, useColorScheme } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'

export const ROUND_BUTTON = 48

export interface RoundButtonProps {
  /** On a sheet or a panel, where it does not float. Android leaves its shadow out. */
  flat?: boolean
  icon: SymbolIconName
  label: string
  onPress: () => void
  testID: string
}

/** A button that floats over content, such as a map: an icon on Apple's glass, or on a plain ground before iOS 26. */
export function RoundButton({ icon, label, onPress, testID }: RoundButtonProps) {
  const { surface, text } = useTheme()
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  return (
    <Pressable accessibilityLabel={label} accessibilityRole="button" onPress={onPress} testID={testID}>
      <GlassView
        colorScheme={scheme}
        isInteractive
        style={{
          alignItems: 'center',
          backgroundColor: isLiquidGlassAvailable() ? undefined : surface,
          borderRadius: ROUND_BUTTON / 2,
          height: ROUND_BUTTON,
          justifyContent: 'center',
          width: ROUND_BUTTON,
        }}
      >
        <Icon color={text} name={icon} />
      </GlassView>
    </Pressable>
  )
}
