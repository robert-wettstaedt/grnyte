import { Stack, useLocalSearchParams } from 'expo-router'
import { ScrollView } from 'react-native'
import { useBarInset } from '../../../shell/barInset'
import { ThemedText } from '../../../theme/ThemedText'

/** Temporary pushed page, to check that it keeps the bar. */
export default function Event() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, paddingBottom: useBarInset() }}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: `Event ${id}` }} />
      <ThemedText testID="eventPage">Event {id}</ThemedText>
    </ScrollView>
  )
}
