import type { ListItemProps } from '@expo/ui'
import { Checkbox } from '@expo/ui/jetpack-compose'
import { toggleable } from '@expo/ui/jetpack-compose/modifiers'

/** As `selectable.tsx`, with Material's checkbox. The row takes the tap itself, and is one control for TalkBack. */
export const selectable = (selected: boolean, onPress: () => void): Partial<ListItemProps> => ({
  modifiers: [toggleable(selected, onPress, { role: 'checkbox' })],
  trailing: <Checkbox value={selected} />,
})
