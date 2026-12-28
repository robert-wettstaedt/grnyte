import { Pressable, Text } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'
import { MAX_TEXT_SCALE, styles } from './look/styles'

export type Action = { label: string; onPress: () => void }

/** The screen's one primary action, at the end of the bar. */
export function PrimaryAction({ label, onPress, plain }: Action & { /** In the text's color. */ plain?: boolean }) {
  const { text, tint } = useTheme()
  const color = plain ? text : tint
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          flexDirection: 'row',
          flexShrink: 1,
          gap: 6,
          height: 44,
          marginLeft: 'auto',
          paddingHorizontal: 12,
        },
        pressed && styles.pressed,
      ]}
      testID="siblingAction"
    >
      <Icon color={color} name="plus" size={16} />
      <Text
        adjustsFontSizeToFit
        maxFontSizeMultiplier={MAX_TEXT_SCALE}
        minimumFontScale={0.6}
        numberOfLines={1}
        style={[styles.text, { color, flexShrink: 1 }]}
      >
        {label}
      </Text>
    </Pressable>
  )
}
