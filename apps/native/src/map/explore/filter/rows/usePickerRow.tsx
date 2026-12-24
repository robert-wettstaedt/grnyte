import type { PickerItemValue } from '@expo/ui'
import { Picker } from '@expo/ui/swift-ui'
import { pickerStyle } from '@expo/ui/swift-ui/modifiers'
import { menuOptions, type Option } from '../../../../forms/fields/choice/menuOptions'

export interface PickerRowProps<Value extends PickerItemValue> {
  /** Its own in the form. */
  label: string
  onChange: (value: Value) => void
  options: readonly Option<Value>[]
  value: Value
}

/** Draws a row of a form with a menu to choose from. Not the shared `Picker`: that one shows no name and hides its value from VoiceOver. */
export const usePickerRow = () => pickerRow

const pickerRow = <Value extends PickerItemValue>({ label, onChange, options, value }: PickerRowProps<Value>) => (
  <Picker label={label} modifiers={[pickerStyle('menu')]} onSelectionChange={onChange} selection={value}>
    {menuOptions(options)}
  </Picker>
)
