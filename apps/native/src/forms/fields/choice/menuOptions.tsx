import type { PickerItemValue } from '@expo/ui'
import { Text } from '@expo/ui/swift-ui'
import { tag } from '@expo/ui/swift-ui/modifiers'

export type Option<Value extends PickerItemValue> = { label: string; value: Value }

/** The options of a SwiftUI `Picker`. A function, not a component: the picker takes only children it sees. */
export const menuOptions = <Value extends PickerItemValue>(options: readonly Option<Value>[]) =>
  options.map((option) => (
    <Text key={option.value} modifiers={[tag(option.value)]}>
      {option.label}
    </Text>
  ))
