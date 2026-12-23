import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { ICONS } from '@grnyte/shared/theme/icons'
import { Stack } from 'expo-router'
import { m } from '../../paraglide/messages'

export interface BarAction {
  disabled?: boolean
  label: string
  onPress: () => void
  /** The one that finishes the sheet. iOS fills it and draws a checkmark, as in our forms; Material's title bars keep every action plain. */
  primary?: boolean
}

export interface SheetBarProps {
  actions?: readonly BarAction[]
  onClose: () => void
  title: string
}

/** The title bar of a sheet's first page: a way out on the left, what the sheet does on the right. */
export function SheetBar({ actions = [], onClose, title }: SheetBarProps) {
  return (
    <Stack.Screen
      options={{
        title,
        unstable_headerLeftItems: () => [
          {
            accessibilityLabel: m.common_close(),
            icon: { name: ICONS.close.sf, type: 'sfSymbol' },
            label: m.common_close(),
            onPress: onClose,
            type: 'button',
          },
        ],
        unstable_headerRightItems: () =>
          actions.map(({ disabled, label, onPress, primary }) => ({
            accessibilityLabel: label,
            disabled,
            icon: primary ? { name: ICONS.check.sf, type: 'sfSymbol' } : undefined,
            label,
            onPress,
            // iOS draws the label white whatever it is told, too faint on dark mode's light violet.
            tintColor: primary ? BRAND_COLORS.light.tint : undefined,
            type: 'button',
            variant: primary ? 'prominent' : 'plain',
          })),
      }}
    />
  )
}
