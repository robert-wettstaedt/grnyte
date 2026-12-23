import { Icon } from '@expo/ui'
import type { ListItemProps } from '@expo/ui'
import { selectable as selectableRow } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../../../icons/nativeIcon'

/** As `selectable.tsx`. The modifier takes the tap itself. */
export const selectable = (selected: boolean, onPress: () => void): Partial<ListItemProps> => ({
  modifiers: [selectableRow(selected, onPress, 'checkbox')],
  trailing: selected ? <Icon name={nativeIcon('check')} size={24} /> : undefined,
})
