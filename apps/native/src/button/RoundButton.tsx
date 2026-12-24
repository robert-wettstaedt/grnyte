import type { FilledIconName, SymbolIconName } from '@grnyte/shared/theme/icons'
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { Pressable, useColorScheme } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'

export const ROUND_BUTTON = 48

export type RoundButtonProps = {
  /** On a sheet or a panel, where it does not float. Android leaves its shadow out. */
  flat?: boolean
  label: string
  onPress: () => void
  testID: string
} & (
  | {
      /** What it switches on is on: the filled icon in the tint. The label says so too. */ active: boolean
      icon: FilledIconName
    }
  | { active?: undefined; icon: SymbolIconName }
)

/** A button that floats over content, such as a map: an icon on Apple's glass, or on a plain ground before iOS 26. */
export function RoundButton(button: RoundButtonProps) {
  const { active, label, onPress, testID } = button
  const { surface, text, tint } = useTheme()
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      testID={testID}
    >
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
        {glyph(button, text, tint)}
      </GlassView>
    </Pressable>
  )
}

/** Its icon: filled and in the tint while what it switches is on. */
const glyph = (button: RoundButtonProps, text: string, tint: string) =>
  button.active == null ? (
    <Icon color={text} name={button.icon} />
  ) : (
    <Icon color={button.active ? tint : text} filled={button.active} name={button.icon} />
  )
