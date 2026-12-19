import { Stack, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';

export default function Event() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <View style={{ padding: 16 }}>
      <Stack.Screen options={{ title: `Event ${id}` }} />
      <Text>System back returns to the feed, the tab keeps its stack.</Text>
    </View>
  );
}
