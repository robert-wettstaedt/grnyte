import { Stack, useLocalSearchParams } from 'expo-router'
import { View } from 'react-native'
import { PlacePicker } from '../../picker/PlacePicker'
import { useDemo } from '../../picker/stories.fixture'
import { useBarInset } from '../../shell/barInset'

// Temporary: the picker in the app with fixed rows, until move brings its screen (#1995 deletes it with its route).

export function PickerDemo() {
  // `?query=moss` opens it with a search, as a screen that comes back to one.
  const { query } = useLocalSearchParams<{ query?: string }>()
  const { picked, props } = useDemo({ query })
  return (
    <View style={{ flex: 1, paddingBottom: useBarInset() }}>
      <Stack.Screen options={{ title: picked ?? 'Pick a place' }} />
      <PlacePicker {...props} />
    </View>
  )
}
