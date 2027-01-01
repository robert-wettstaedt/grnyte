import { Toggle } from '@expo/ui/swift-ui'
import { accessibilityHint, accessibilityIdentifier, fixedSize, tint } from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../../theme/useTheme'
import type { FieldProps } from '../check/fieldProps'
import { useCheck } from '../check/useCheck'
import { FieldRow } from './FieldRow'

/** On or off. It always has a value, so nothing is ever missing. */
export function ToggleField(props: FieldProps<boolean> & { value: boolean }) {
  const { label, name, onChange, value } = props
  const colors = useTheme()
  const { failed, note } = useCheck(props)
  return (
    <FieldRow failed={failed} name={name} note={note}>
      <Toggle
        isOn={value}
        label={label}
        modifiers={[
          // A label of two lines is cut off otherwise.
          fixedSize({ horizontal: false, vertical: true }),
          tint(colors.tint),
          accessibilityHint(note ?? ''),
          accessibilityIdentifier(name),
        ]}
        onIsOnChange={onChange}
      />
    </FieldRow>
  )
}
