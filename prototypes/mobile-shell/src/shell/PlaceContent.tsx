import { useState } from 'react';
import { router } from 'expo-router';
import { Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

const KIND = ['Area', 'Sub-area', 'Block', 'Block'];

/** The body every option shows for a place. `short` makes it barely taller than a half sheet. */
export function PlaceContent(props: {
  id: string;
  onOpen: (child: string) => void;
  onRoute: (route: string, where: 'sheet' | 'stack') => void;
  onClose?: () => void;
}) {
  const { id } = props;
  const short = id.startsWith('S');
  const depth = id.length - 1;
  const [text, setText] = useState('');
  const [viewport, setViewport] = useState(0);
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      // Android hands drags between the sheet and this list only through nested scrolling
      // (fix from the reference app's sheet scroll view), and a pixel of overflow keeps that handoff alive.
      nestedScrollEnabled
      onLayout={(e) => setViewport(e.nativeEvent.layout.height)}
      contentContainerStyle={[
        { padding: 16, gap: 8 },
        Platform.OS === 'android' && viewport > 0 ? { minHeight: viewport + 1 } : null,
      ]}>
      {props.onClose && (
        <Pressable onPress={props.onClose} accessibilityLabel="Close" style={{ alignSelf: 'flex-end', padding: 8 }}>
          <Text style={{ fontSize: 17 }}>✕</Text>
        </Pressable>
      )}
      <Text style={{ fontSize: 22, fontWeight: '700' }}>{KIND[Math.min(depth, 3)]} {id}</Text>
      {!short && (
        <>
          {Array.from({ length: 3 }, (_, i) => `${id}${i + 1}`).map((child) => (
            <Pressable key={child} onPress={() => props.onOpen(child)} style={{ padding: 14, borderRadius: 12, backgroundColor: '#8882' }}>
              <Text style={{ fontSize: 16 }}>Open {KIND[Math.min(depth + 1, 3)]} {child}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => props.onRoute(`${id}-r`, 'sheet')} style={{ padding: 14, borderRadius: 12, backgroundColor: '#7c4dae33' }}>
            <Text style={{ fontSize: 16 }}>Route page inside the sheet</Text>
          </Pressable>
          <Pressable onPress={() => props.onRoute(`${id}-r`, 'stack')} style={{ padding: 14, borderRadius: 12, backgroundColor: '#7c4dae33' }}>
            <Text style={{ fontSize: 16 }}>Route page on the Explore stack</Text>
          </Pressable>
          <Pressable onPress={() => setTimeout(() => router.navigate('/feed/1' as never), 1500)} style={{ padding: 14, borderRadius: 12, backgroundColor: '#e8a33333' }}>
            <Text style={{ fontSize: 16 }}>Link in 1.5 s: Feed event</Text>
          </Pressable>
          <Pressable onPress={() => setTimeout(() => router.navigate('/explore/route/link-r' as never), 1500)} style={{ padding: 14, borderRadius: 12, backgroundColor: '#e8a33333' }}>
            <Text style={{ fontSize: 16 }}>Link in 1.5 s: route page</Text>
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Type here (keyboard probe)"
            style={{ padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#8886', color: '#888' }}
          />
        </>
      )}
      {Array.from({ length: short ? 4 : 30 }, (_, i) => (
        <View key={i} style={{ paddingVertical: 10 }}>
          <Text>Route {i + 1} of place {id}</Text>
        </View>
      ))}
    </ScrollView>
  );
}
