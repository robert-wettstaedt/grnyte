import { Stack, useLocalSearchParams } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { useBarInset } from '../../../shell/barInset'

/** Temporary pushed page, to check that it keeps the bar. */
export default function Event() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return (
    <ScrollView
      contentContainerStyle={{ padding: 24, paddingBottom: useBarInset() }}
      contentInsetAdjustmentBehavior="automatic"
    >
      <Stack.Screen options={{ title: `Event ${id}` }} />
      <Text testID="eventPage">Event {id}</Text>
    </ScrollView>
  )
}
