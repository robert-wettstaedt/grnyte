import { Link, Stack } from 'expo-router'
import { ScrollView } from 'react-native'
import { useBarInset } from '../../../shell/barInset'

/** Temporary: #1286 brings the map. */
export default function Explore() {
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, paddingBottom: useBarInset() }}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: 'Explore' }} />
      <Link href="/explore/place" style={{ fontSize: 16, padding: 12 }} testID="openPlace">
        Open a place
      </Link>
    </ScrollView>
  )
}
