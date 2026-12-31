import type { SettingsArgs } from '@grnyte/shared/entities/membership/user/queue'
import { View } from 'react-native'
import { SheetForm } from '../map/sheet/SheetForm'
import { useBarInset } from '../shell/barInset'
import { SettingsRows } from './SettingsRows'

/** As stored: no unit system follows the language. */
export type Settings = Required<SettingsArgs>

interface Props {
  /** The app's language now, which the system decides. */
  language: Settings['contactLocale']
  onChange: (choice: SettingsArgs) => void
  onLanguage: () => void
  onNotifications: () => void
  /** Left out while the row is not on the device: the rows stand blank, dimmed and non-interactive. */
  settings?: Settings
}

/** The settings page. A choice is reported, never kept here. */
export function SettingsForm(props: Props) {
  const waiting = !props.settings
  return (
    <View
      accessibilityElementsHidden={waiting}
      importantForAccessibility={waiting ? 'no-hide-descendants' : 'auto'}
      pointerEvents={waiting ? 'none' : 'auto'}
      style={{ flex: 1, opacity: waiting ? 0.55 : 1 }}
    >
      <SheetForm bottom={useBarInset()}>
        <SettingsRows {...props} />
      </SheetForm>
    </View>
  )
}
