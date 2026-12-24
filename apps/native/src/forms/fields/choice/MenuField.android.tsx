import { ExposedDropdownMenu } from '@expo/ui/jetpack-compose'
import { useState } from 'react'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { OpensField } from '../tapped/OpensField.android'
import { withNone, type MenuFieldProps } from './menu'
import { menuOptions } from './menuOptions.android'

/** As `MenuField.tsx`: Material's field with a menu. Empty, it shows its label large, so "Choose" is no option here. */
export function MenuField<Value extends string>(props: MenuFieldProps<Value>) {
  const { onChange, optional, options, value } = props
  const colors = useTheme()
  const [open, setOpen] = useState(false)
  return (
    <OpensField
      {...props}
      icon="chevron-down"
      onOpenChange={setOpen}
      open={open}
      shown={options.find((option) => option.value === value)?.label ?? ''}
    >
      <ExposedDropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
        {menuOptions<'' | Value>(
          optional ? withNone(props, m.form_choose()) : options,
          value ?? '',
          colors.selected,
          (picked) => {
            onChange(picked === '' ? undefined : picked)
            setOpen(false)
          },
        )}
      </ExposedDropdownMenu>
    </OpensField>
  )
}
