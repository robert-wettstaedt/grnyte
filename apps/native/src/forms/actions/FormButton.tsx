import { Button, HStack, ProgressView, Text } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  buttonStyle,
  controlSize,
  disabled,
  font,
  foregroundStyle,
  frame,
  listRowBackground,
  listRowInsets,
  listRowSeparator,
  tint,
} from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../theme/useTheme'
import { flags, type FormButtonProps } from './button'

/** The system's button, as a row of a form without the row's card. Outside a form it needs a `Host`. */
export function FormButton(props: FormButtonProps) {
  const { label, lead, onPress, testID } = props
  const { busy, off, outlined, quiet, wide } = flags(props)
  const colors = useTheme()
  const width = wide ? [frame({ maxWidth: Infinity })] : []
  return (
    <HStack
      modifiers={[
        frame({ maxWidth: props.inline ? undefined : Infinity }),
        listRowBackground('clear'),
        listRowInsets({ bottom: 6, leading: 0, top: 6, trailing: 0 }),
        listRowSeparator('hidden'),
      ]}
      spacing={4}
    >
      {lead != null && (
        <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(colors.muted)]}>{lead}</Text>
      )}
      <Button
        modifiers={[
          buttonStyle(quiet ? 'borderless' : outlined ? 'bordered' : 'borderedProminent'),
          controlSize(quiet || props.small ? 'regular' : 'large'),
          ...(props.destructive ? [tint(colors.error)] : props.neutral ? [tint(colors.text)] : []),
          disabled(busy || off),
          // A working button shows no text.
          accessibilityLabel(props.said ?? label),
          accessibilityIdentifier(testID),
        ]}
        onPress={onPress}
      >
        {busy ? (
          // The large size would make the button taller than its label does.
          <ProgressView modifiers={[...width, controlSize('regular')]} />
        ) : (
          <Text
            modifiers={[
              ...width,
              font({ textStyle: quiet || props.small ? 'subheadline' : 'body', weight: 'semibold' }),
            ]}
          >
            {label}
          </Text>
        )}
      </Button>
    </HStack>
  )
}
