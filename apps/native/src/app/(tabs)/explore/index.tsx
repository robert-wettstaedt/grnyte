import { Link, Stack } from 'expo-router'
import { ScrollView } from 'react-native'
import { useBarInset } from '../../../shell/barInset'
import { useTheme } from '../../../theme/useTheme'

/** Temporary: the map is behind a link until the map sheet (#1272) puts it here. */
export default function Explore() {
  const link = { color: useTheme().tint, fontSize: 16, padding: 12 }
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, paddingBottom: useBarInset() }}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: 'Explore' }} />
      <Link href="/explore/place" style={link} testID="openPlace">
        Open a place
      </Link>
      <Link href="/map" style={link} testID="openMap">
        Open the map
      </Link>
      <Link href="/media" style={link} testID="openMedia">
        Open the photos
      </Link>
    </ScrollView>
  )
}
