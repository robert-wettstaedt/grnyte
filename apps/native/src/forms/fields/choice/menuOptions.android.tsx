import { Icon, type PickerItemValue } from '@expo/ui'
import { SelectableDropdownMenuItem, Text } from '@expo/ui/jetpack-compose'
import type { ColorValue } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import type { Option } from './menuOptions'

/** The items of a Material menu, the chosen one with a check mark: color alone is not enough. */
export const menuOptions = <Value extends PickerItemValue>(
  options: readonly Option<Value>[],
  value: undefined | Value,
  selectedContainerColor: ColorValue,
  onPick: (value: Value) => void,
) =>
  options.map((option) => (
    <SelectableDropdownMenuItem
      colors={{ selectedContainerColor }}
      key={option.value}
      onClick={() => onPick(option.value)}
      selected={option.value === value}
    >
      <SelectableDropdownMenuItem.Text>
        <Text>{option.label}</Text>
      </SelectableDropdownMenuItem.Text>
      <SelectableDropdownMenuItem.SelectedLeadingIcon>
        <Icon name={nativeIcon('check')} size={20} />
      </SelectableDropdownMenuItem.SelectedLeadingIcon>
    </SelectableDropdownMenuItem>
  ))
