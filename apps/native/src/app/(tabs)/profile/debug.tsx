import { router, Stack } from 'expo-router'
import { useSyncExternalStore } from 'react'
import { Button, View } from 'react-native'
import { PushSetup } from '../../../push/PushSetup'
import { openNotifications } from '../../../settings/system'
import { useBarInset } from '../../../shell/barInset'
import { push } from '../../../sync/native'
import { Debug } from '../../../temp/debug/Debug'
import { SignOutButton } from '../../../temp/signout/SignOutButton'

/** Temporary, with `src/temp/debug/` (#1150). */
export default function DebugPage() {
  const barInset = useBarInset()
  const view = useSyncExternalStore(push.subscribe, push.view)
  return (
    <View style={{ flex: 1, paddingBottom: barInset }}>
      <Stack.Screen options={{ title: 'Debug' }} />
      {/* Temporary, with `src/temp/picker/` (#1995). */}
      <Button onPress={() => router.push('/profile/picker')} testID="openPicker" title="Place picker" />
      <Debug
        // Until the settings and the inbox hold it (#1271, #1284).
        notice={
          <PushSetup
            onDismiss={() => void push.dismiss()}
            onEnable={push.enable}
            onOpenSettings={openNotifications}
            view={view}
          />
        }
        signOut={<SignOutButton />}
      />
    </View>
  )
}
