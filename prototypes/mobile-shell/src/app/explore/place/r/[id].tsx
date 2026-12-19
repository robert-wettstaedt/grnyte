import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';

export default function RouteInSheet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Stack.Screen options={{ title: `Route ${id}` }} />
      <Text style={{ fontSize: 22, fontWeight: '700' }}>Route {id} (inside the sheet)</Text>
      {Array.from({ length: 20 }, (_, i) => <Text key={i} style={{ paddingVertical: 10 }}>Ascent {i + 1}</Text>)}
    </ScrollView>
  );
}
