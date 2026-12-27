import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { FeedScreen } from '../../../feed/page/FeedScreen'
import { m } from '../../../paraglide/messages'

export default function Feed() {
  return (
    <>
      {/* iOS only. An iPad's tab bar sits where a small title would be. */}
      <Stack.Screen options={{ headerLargeTitleEnabled: true, title: m.tab_feed() }} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <FeedScreen />
      </SafeAreaProvider>
    </>
  )
}
