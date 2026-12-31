import type { PickerItemValue } from '@expo/ui'
import { Picker, Text, VStack } from '@expo/ui/swift-ui'
import { font, foregroundStyle, pickerStyle } from '@expo/ui/swift-ui/modifiers'
import { menuOptions, type Option } from '../../../../forms/fields/choice/menuOptions'

export interface PickerRowProps<Value extends PickerItemValue> {
  /** A line below the name that says more, so that the name can stay short. */
  detail?: string
  /** Its own in the form. */
  label: string
  onChange: (value: Value) => void
  options: readonly Option<Value>[]
  /** Left out while the row's value has not arrived: the picker then shows no selection. */
  value?: Value
}

/** Draws a row of a form with a menu to choose from. Not the shared `Picker`: that one shows no name and hides its value from VoiceOver. */
export const usePickerRow = () => pickerRow

const small = [font({ textStyle: 'footnote' }), foregroundStyle({ style: 'secondary', type: 'hierarchical' })]

const pickerRow = <Value extends PickerItemValue>({
  detail,
  label,
  onChange,
  options,
  value,
}: PickerRowProps<Value>) => (
  <Picker
    label={
      detail ? (
        <VStack alignment="leading" spacing={2}>
          <Text>{label}</Text>
          <Text modifiers={small}>{detail}</Text>
        </VStack>
      ) : (
        label
      )
    }
    modifiers={[pickerStyle('menu')]}
    onSelectionChange={onChange}
    selection={value}
  >
    {menuOptions(options)}
  </Picker>
)
