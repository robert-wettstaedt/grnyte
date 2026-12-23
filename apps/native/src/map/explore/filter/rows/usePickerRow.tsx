import type { PickerItemValue } from '@expo/ui'
import { Picker, Text } from '@expo/ui/swift-ui'
import { pickerStyle, tag } from '@expo/ui/swift-ui/modifiers'

export interface PickerRowProps<Value extends PickerItemValue> {
  /** Its own in the form. */
  label: string
  onChange: (value: Value) => void
  options: readonly { label: string; value: Value }[]
  value: Value
}

/** Draws a row of a form with a menu to choose from. Not the shared `Picker`: that one shows no name and hides its value from VoiceOver. */
export const usePickerRow = () => pickerRow

const pickerRow = <Value extends PickerItemValue>({ label, onChange, options, value }: PickerRowProps<Value>) => (
  <Picker label={label} modifiers={[pickerStyle('menu')]} onSelectionChange={onChange} selection={value}>
    {options.map((option) => (
      <Text key={option.value} modifiers={[tag(option.value)]}>
        {option.label}
      </Text>
    ))}
  </Picker>
)
