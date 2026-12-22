import { Link, Stack } from 'expo-router'
import { ScrollView } from 'react-native'
import { useBarInset } from '../../../shell/barInset'

/** Temporary: the map is behind a link until the map sheet (#1272) puts it here. */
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
      <Link href="/map" style={{ fontSize: 16, padding: 12 }} testID="openMap">
        Open the map
      </Link>
    </ScrollView>
  )
}
