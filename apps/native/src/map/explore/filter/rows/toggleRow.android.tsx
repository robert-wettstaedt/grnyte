import { ListItem } from '@expo/ui'
import { Checkbox, Switch } from '@expo/ui/jetpack-compose'
import { toggleable } from '@expo/ui/jetpack-compose/modifiers'
import type { ToggleRowProps } from './toggleRow'

/** As `toggleRow.tsx`. A section gives its `ListItem`s the whole row to touch, but only those it sees: a component
 *  around one gets a padded row, and a ripple that stops short of its edges. */
export const toggleRow = ({ atOnce = false, label, onChange, testID, value }: ToggleRowProps) => (
  <ListItem
    // The whole row takes the tap, and is one control for TalkBack.
    modifiers={[toggleable(value, () => onChange(!value), { role: atOnce ? 'switch' : 'checkbox' })]}
    testID={testID}
    trailing={atOnce ? <Switch value={value} /> : <Checkbox value={value} />}
  >
    {label}
  </ListItem>
)
