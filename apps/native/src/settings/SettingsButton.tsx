import { Stack } from 'expo-router'
import { nativeIcon } from '../icons/nativeIcon'
import { m } from '../paraglide/messages'

/** The gear in the top bar of the page it is drawn in. */
export const SettingsButton = ({ onPress }: { onPress: () => void }) => (
  <Stack.Toolbar placement="right">
    <Stack.Toolbar.Button icon={nativeIcon('settings')} onPress={onPress}>
      {m.settings_title()}
    </Stack.Toolbar.Button>
  </Stack.Toolbar>
)
