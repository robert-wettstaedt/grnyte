import { Stack, useRouter } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { FeedScreen } from '../../../feed/page/FeedScreen'
import { useUnread } from '../../../inbox/data/useUnread'
import { InboxButton } from '../../../inbox/way/InboxButton'
import { m } from '../../../paraglide/messages'

export default function Feed() {
  const router = useRouter()
  return (
    <>
      {/* iOS only. An iPad's tab bar sits where a small title would be. */}
      <Stack.Screen options={{ headerLargeTitleEnabled: true, title: m.tab_feed() }} />
      <InboxButton onPress={() => router.push('/feed/notifications')} unread={useUnread()} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <FeedScreen />
      </SafeAreaProvider>
    </>
  )
}
