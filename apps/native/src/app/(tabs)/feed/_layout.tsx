import { Stack } from 'expo-router'
import { backBar } from '../../../button/backBar'
import { pillScreen } from '../../../ui/pill/screen/pillScreen'

/** A link into this tab opens on top of its first page, so that there is a way back. */
export const unstable_settings = { anchor: 'index' }

export default function TabStack() {
  return (
    <Stack screenLayout={pillScreen} screenOptions={backBar}>
      {/* A link to it takes the place of the page in front. */}
      <Stack.Screen name="notifications" unstable_requiredScreensBelow={['index']} />
    </Stack>
  )
}
