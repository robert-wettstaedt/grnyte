import { Host, HStack, Text, Toggle, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  buttonBorderShape,
  buttonStyle,
  controlSize,
  disabled,
  font,
  frame,
  lineLimit,
  padding,
  tint,
  toggleStyle,
} from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../../theme/useTheme'
import type { KindButtonProps } from './kinds'

/** Buttons that stay on, as wide as each other: below each other where `stacked`. */
export function KindButtons({ buttons, stacked }: { buttons: KindButtonProps[]; stacked: boolean }) {
  const colors = useTheme()
  const Stack = stacked ? VStack : HStack
  return (
    <Host
      ignoreSafeArea="all"
      matchContents={{ vertical: true }}
      seedColor={colors.tint}
      style={{ alignSelf: 'stretch' }}
    >
      <Stack spacing={8}>
        {buttons.map((button) => (
          <Toggle
            isOn={button.on}
            key={button.testID}
            modifiers={[
              toggleStyle('button'),
              // Filled while on. The filled style gives a button that is off no ground.
              buttonStyle(button.on ? 'borderedProminent' : 'bordered'),
              buttonBorderShape('capsule'),
              controlSize('large'),
              tint(colors.tint),
              disabled(button.disabled),
              accessibilityLabel(button.said),
              accessibilityIdentifier(button.testID),
            ]}
            onIsOnChange={button.onPress}
          >
            <Text
              modifiers={[
                frame({ maxWidth: Infinity }),
                font({ textStyle: 'subheadline', weight: 'semibold' }),
                lineLimit(1),
                // Three of them stand in the narrow panel beside the photo.
                padding({ horizontal: -8 }),
              ]}
            >
              {button.label}
            </Text>
          </Toggle>
        ))}
      </Stack>
    </Host>
  )
}
