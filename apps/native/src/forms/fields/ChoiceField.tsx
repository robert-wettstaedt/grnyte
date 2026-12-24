import { Picker, Text, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  font,
  foregroundStyle,
  frame,
  listRowInsets,
  padding,
  pickerStyle,
  tag,
} from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../theme/useTheme'
import type { ChoiceFieldProps } from './choice'

/** The same insets as a text field's row. */
const ROW = [
  frame({ alignment: 'leading', maxWidth: Infinity }),
  padding({ horizontal: 16, vertical: 12 }),
  listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 }),
]

/** A row of the form's group: the small label, the system's segmented control and its hint. */
export function ChoiceField<Value extends string>({
  hint,
  label,
  name,
  onChange,
  options,
  value,
}: ChoiceFieldProps<Value>) {
  const colors = useTheme()
  const small = [font({ textStyle: 'footnote' }), foregroundStyle(colors.muted)]
  return (
    <VStack alignment="leading" modifiers={ROW} spacing={8}>
      <Text modifiers={small}>{label}</Text>
      <Picker
        modifiers={[pickerStyle('segmented'), accessibilityLabel(label), accessibilityIdentifier(name)]}
        onSelectionChange={onChange}
        selection={value}
      >
        {options.map((option) => (
          <Text key={option.value} modifiers={[tag(option.value)]}>
            {option.label}
          </Text>
        ))}
      </Picker>
      {hint != null && <Text modifiers={small}>{hint}</Text>}
    </VStack>
  )
}
