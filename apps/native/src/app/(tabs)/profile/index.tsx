import { Stack, useRouter } from 'expo-router'
import { Button } from 'react-native'
import { m } from '../../../paraglide/messages'
import { ProfileBody } from '../../../person/ProfileBody'
import { SettingsButton } from '../../../settings/SettingsButton'
import { useOwnName } from '../../../shell/ownName'
import { useSignedIn } from '../../../sync/collections'

export default function Profile() {
  const router = useRouter()
  const { account } = useSignedIn()
  return (
    <>
      <Stack.Screen options={{ title: m.profile_title() }} />
      <SettingsButton onPress={() => router.push('/profile/settings')} />
      <ProfileBody
        account={account}
        // Temporary, with the page it opens (#1150).
        headerEnd={<Button onPress={() => router.push('/profile/debug')} testID="openDebug" title="Debug" />}
        name={useOwnName()}
        onAll={(list) => router.push(`/profile/list/${list}-projects`)}
        // Not `navigate`: over a page in that tab it would put a second map.
        onExplore={() => router.dismissTo('/explore')}
      />
    </>
  )
}
