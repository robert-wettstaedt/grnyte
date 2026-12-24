import { Icon, ListItem, Row, Text, type PickerItemValue } from '@expo/ui'
import { DropdownMenu, useMaterialColors } from '@expo/ui/jetpack-compose'
import { useState } from 'react'
import { menuOptions } from '../../../../forms/fields/choice/menuOptions.android'
import { nativeIcon } from '../../../../icons/nativeIcon'
import type { PickerRowProps } from './usePickerRow'

/** As `usePickerRow.tsx`: a row that opens Material's menu. The shared picker is a text field here, of a fixed width.
 *  A hook, not a component: a section only gives a `ListItem` it sees the whole row to touch. */
export function usePickerRow() {
  const { onSurfaceVariant, secondaryContainer } = useMaterialColors()
  /** The label of the row whose menu is open. */
  const [open, setOpen] = useState<string>()
  const close = () => setOpen(undefined)

  return <Value extends PickerItemValue>({ detail, label, onChange, options, value }: PickerRowProps<Value>) => {
    const chosen = options.find((option) => option.value === value)?.label ?? ''
    const arrow = <Icon color={onSurfaceVariant} name={nativeIcon('chevron-down')} size={24} />
    return (
      <ListItem
        onPress={() => setOpen(label)}
        // With a line of detail below the name, the choice moves to the row's end, Material's trailing text.
        supportingText={detail ?? chosen}
        trailing={
          <DropdownMenu expanded={open === label} onDismissRequest={close}>
            <DropdownMenu.Trigger>
              {detail ? (
                <Row alignment="center" spacing={8}>
                  <Text textStyle={{ color: onSurfaceVariant }}>{chosen}</Text>
                  {arrow}
                </Row>
              ) : (
                arrow
              )}
            </DropdownMenu.Trigger>
            <DropdownMenu.Items>
              {menuOptions(options, value, secondaryContainer, (picked) => {
                onChange(picked)
                close()
              })}
            </DropdownMenu.Items>
          </DropdownMenu>
        }
      >
        {label}
      </ListItem>
    )
  }
}
