import { Picker, Text, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  disabled as disabledWhen,
  font,
  foregroundStyle,
  frame,
  listRowInsets,
  padding,
  pickerStyle,
} from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../../theme/useTheme'
import { ROW_INSET } from '../group/useMargin'
import type { ChoiceFieldProps } from './choice'
import { menuOptions } from './menuOptions'

/** A row of the form's group: the small label, the system's segmented control and its hint. */
export function ChoiceField<Value extends string>({
  above,
  // SwiftUI's modifier takes `undefined` for `true`.
  disabled = false,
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
    <VStack
      alignment="leading"
      modifiers={[
        frame({ alignment: 'leading', maxWidth: Infinity }),
        // The same insets as a text field's row.
        padding({ horizontal: ROW_INSET, vertical: 12 }),
        listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 }),
      ]}
      spacing={8}
    >
      {above ?? <Text modifiers={small}>{label}</Text>}
      <Picker
        modifiers={[
          pickerStyle('segmented'),
          accessibilityLabel(label),
          accessibilityIdentifier(name),
          disabledWhen(disabled),
        ]}
        onSelectionChange={onChange}
        selection={value}
      >
        {menuOptions(options)}
      </Picker>
      {hint != null && <Text modifiers={small}>{hint}</Text>}
    </VStack>
  )
}
