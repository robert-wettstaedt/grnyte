import { Icon, ListItem, type PickerItemValue } from '@expo/ui'
import { DropdownMenu, SelectableDropdownMenuItem, Text, useMaterialColors } from '@expo/ui/jetpack-compose'
import { useState } from 'react'
import { nativeIcon } from '../../../../icons/nativeIcon'
import type { PickerRowProps } from './usePickerRow'

/** As `usePickerRow.tsx`: a row that opens Material's menu. The shared picker is a text field here, of a fixed width.
 *  A hook, not a component: a section only gives a `ListItem` it sees the whole row to touch. */
export function usePickerRow() {
  const { onSurfaceVariant, secondaryContainer } = useMaterialColors()
  /** The label of the row whose menu is open. */
  const [open, setOpen] = useState<string>()
  const close = () => setOpen(undefined)

  return <Value extends PickerItemValue>({ label, onChange, options, value }: PickerRowProps<Value>) => (
    <ListItem
      onPress={() => setOpen(label)}
      supportingText={options.find((option) => option.value === value)?.label ?? ''}
      trailing={
        <DropdownMenu expanded={open === label} onDismissRequest={close}>
          <DropdownMenu.Trigger>
            <Icon color={onSurfaceVariant} name={nativeIcon('chevron-down')} size={24} />
          </DropdownMenu.Trigger>
          <DropdownMenu.Items>
            {options.map((option) => (
              <SelectableDropdownMenuItem
                colors={{ selectedContainerColor: secondaryContainer }}
                key={option.value}
                onClick={() => {
                  onChange(option.value)
                  close()
                }}
                selected={option.value === value}
              >
                <SelectableDropdownMenuItem.Text>
                  <Text>{option.label}</Text>
                </SelectableDropdownMenuItem.Text>
                <SelectableDropdownMenuItem.SelectedLeadingIcon>
                  <Icon name={nativeIcon('check')} size={20} />
                </SelectableDropdownMenuItem.SelectedLeadingIcon>
              </SelectableDropdownMenuItem>
            ))}
          </DropdownMenu.Items>
        </DropdownMenu>
      }
    >
      {label}
    </ListItem>
  )
}
