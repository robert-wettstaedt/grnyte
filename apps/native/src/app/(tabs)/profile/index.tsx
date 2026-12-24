import { Stack, useRouter } from 'expo-router'
import { useSyncExternalStore } from 'react'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { PushSetup } from '../../../push/PushSetup'
import { SettingsButton } from '../../../settings/SettingsButton'
import { openNotifications } from '../../../settings/system'
import { useBarInset } from '../../../shell/barInset'
import { push } from '../../../sync/native'
import { Debug } from '../../../temp/debug/Debug'
import { SignOutButton } from '../../../temp/signout/SignOutButton'

export default function Profile() {
  const barInset = useBarInset()
  const router = useRouter()
  const view = useSyncExternalStore(push.subscribe, push.view)
  return (
    <View style={{ flex: 1, paddingBottom: barInset }}>
      <Stack.Screen options={{ title: m.profile_title() }} />
      <SettingsButton onPress={() => router.push('/profile/settings')} />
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
