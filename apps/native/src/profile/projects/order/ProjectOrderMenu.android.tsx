import { Icon } from '@expo/ui'
import { DropdownMenu, Host, Row, Text, TextButton } from '@expo/ui/jetpack-compose'
import { testID as named, semantics } from '@expo/ui/jetpack-compose/modifiers'
import { useState } from 'react'
import { menuOptions } from '../../../forms/fields/choice/menuOptions.android'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'
import { ORDERS } from './order'
import { orderOptions, orderSpoken, type ProjectOrderMenuProps } from './orderMenu'

/** As `ProjectOrderMenu.tsx`: a text button with the order in effect that opens Material's menu. */
export function ProjectOrderMenu({ onChange, testID, value }: ProjectOrderMenuProps) {
  const colors = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <Host matchContents seedColor={colors.tint}>
      <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        <DropdownMenu.Trigger>
          {/* The slot adds no press: the button takes it. Compose has one description, so it names the order too. */}
          <TextButton
            modifiers={[semantics({ contentDescription: orderSpoken(value) }), named(testID)]}
            onClick={() => setOpen(true)}
          >
            <Row horizontalArrangement={{ spacedBy: 4 }} verticalAlignment="center">
              <Text>{ORDERS[value]()}</Text>
              <Icon name={nativeIcon('chevron-down')} size={18} />
            </Row>
          </TextButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          {menuOptions(orderOptions(), value, colors.selected, (picked) => {
            onChange(picked)
            setOpen(false)
          })}
        </DropdownMenu.Items>
      </DropdownMenu>
    </Host>
  )
}
