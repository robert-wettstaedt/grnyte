import type { ListItemProps } from '@expo/ui'
import { Checkbox, RadioButton } from '@expo/ui/jetpack-compose'
import { selectable as chosen, semantics, toggleable } from '@expo/ui/jetpack-compose/modifiers'
import type { Selectable } from './selectable'

/** As `selectable.tsx`, with Material's checkbox or radio button. The row takes the tap itself, and is one control for TalkBack. */
export const selectable: Selectable = (selected, onPress, { before, one = false } = {}): Partial<ListItemProps> => ({
  modifiers: [
    one ? chosen(selected, onPress, 'radioButton') : toggleable(selected, onPress, { role: 'checkbox' }),
    ...(before == null ? [] : [semantics({ contentDescription: before })]),
  ],
  trailing: one ? <RadioButton selected={selected} /> : <Checkbox value={selected} />,
})
