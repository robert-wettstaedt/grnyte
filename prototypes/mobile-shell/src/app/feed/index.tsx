import { Link, Stack } from 'expo-router';
import { FlatList, Pressable, Text, View } from 'react-native';

import { useBarInset } from '@/shell/settings';

const DATA = Array.from({ length: 60 }, (_, i) => ({ id: String(i + 1) }));

export default function Feed() {
  const barInset = useBarInset();
  return (
    <>
      <Stack.Screen options={{ title: 'Feed' }} />
      <FlatList
        data={DATA}
        contentContainerStyle={{ paddingBottom: barInset }}
        keyExtractor={(d) => d.id}
        renderItem={({ item }) => (
          <Link href={`/feed/${item.id}`} asChild>
            <Pressable style={{ padding: 16, borderBottomWidth: 1, borderColor: '#8883' }}>
              <View>
                <Text style={{ fontSize: 16, fontWeight: '600' }}>Event {item.id}</Text>
                <Text style={{ opacity: 0.7 }}>Someone logged an ascent. Scroll to see content under the bar.</Text>
              </View>
            </Pressable>
          </Link>
        )}
      />
    </>
  );
}
