import { Stack } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { InboxScreen } from '../../../inbox/page/InboxScreen'
import { m } from '../../../paraglide/messages'

export default function Notifications() {
  return (
    <>
      <Stack.Screen options={{ title: m.notifications_title() }} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <InboxScreen />
      </SafeAreaProvider>
    </>
  )
}
