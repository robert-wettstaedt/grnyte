import { Host, Picker } from '@expo/ui/swift-ui'
import { accessibilityIdentifier, pickerStyle, tint } from '@expo/ui/swift-ui/modifiers'
import { menuOptions } from '../../../forms/fields/choice/menuOptions'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import type { ProjectOrder } from './order'
import { orderOptions, type ProjectOrderMenuProps } from './orderMenu'

/** The order of the projects as the system's pop-up button: it says the order in effect and opens a menu of both. */
export function ProjectOrderMenu({ onChange, testID, value }: ProjectOrderMenuProps) {
  const colors = useTheme()
  return (
    <Host ignoreSafeArea="all" matchContents>
      <Picker
        label={m.sort_sortBy()}
        modifiers={[pickerStyle('menu'), tint(colors.tint), accessibilityIdentifier(testID)]}
        onSelectionChange={(picked) => onChange(picked as ProjectOrder)}
        selection={value}
      >
        {menuOptions(orderOptions())}
      </Picker>
    </Host>
  )
}
