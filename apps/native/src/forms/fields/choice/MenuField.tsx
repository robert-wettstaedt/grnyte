import { Picker } from '@expo/ui/swift-ui'
import { accessibilityHint, accessibilityIdentifier, pickerStyle } from '@expo/ui/swift-ui/modifiers'
import { m } from '../../../paraglide/messages'
import { useCheck } from '../check/useCheck'
import { FieldRow } from '../tapped/FieldRow'
import { withNone, type MenuFieldProps } from './menu'
import { menuOptions } from './menuOptions'

/** One of a list, chosen from the system's menu. */
export function MenuField<Value extends string>(props: MenuFieldProps<Value>) {
  const { label, name, onChange, value } = props
  const { failed, note } = useCheck(props)
  return (
    <FieldRow failed={failed} name={name} note={note}>
      <Picker
        label={label}
        modifiers={[pickerStyle('menu'), accessibilityHint(note ?? ''), accessibilityIdentifier(name)]}
        onSelectionChange={(picked) => onChange(picked === '' ? undefined : (picked as Value))}
        selection={value ?? ''}
      >
        {menuOptions(withNone(props, m.form_choose()))}
      </Picker>
    </FieldRow>
  )
}
