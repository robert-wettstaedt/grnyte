import { Checkbox } from '@expo/ui/jetpack-compose'
import { size, testID, toggleable } from '@expo/ui/jetpack-compose/modifiers'
import type { FieldProps } from '../check/fieldProps'
import { useCheck } from '../check/useCheck'
import { FieldRow } from './FieldRow.android'

/** As `ToggleField.tsx`: Material's checkbox, because a form applies it with its action. The whole row takes the tap. */
export function ToggleField(props: FieldProps<boolean> & { value: boolean }) {
  const { label, name, onChange, value } = props
  const { failed, note } = useCheck(props)
  return (
    <FieldRow
      failed={failed}
      label={label}
      modifiers={[toggleable(value, () => onChange(!value), { role: 'checkbox' }), testID(name)]}
      name={name}
      note={note}
    >
      <Checkbox modifiers={[size(48, 48)]} value={value} />
    </FieldRow>
  )
}
