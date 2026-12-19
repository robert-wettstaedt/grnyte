import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { setProbe } from '@/shell/probe';

const GRADES = ['5', '5+', '6A', '6A+', '6B', '6B+', '6C', '7A', '7A+', '7B', '7C', '8A'];

// Route page probe: the pill is the tab bar's bottom accessory while this page is focused (iOS 26+).
export default function RouteOnStack() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const n = Number(id);
  useFocusEffect(useCallback(() => {
    setProbe({ accessory: `${n} of 12` });
    return () => setProbe({ accessory: null });
  }, [n]));
  const section = (title: string, body: string) => (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 17, fontWeight: '600' }}>{title}</Text>
      <Text style={{ fontSize: 15, opacity: 0.75, lineHeight: 21 }}>{body}</Text>
    </View>
  );
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 20 }}>
      <Stack.Screen options={{ title: `${n}. Kante Direkt` }} />
      <View style={{ aspectRatio: 4 / 3, borderRadius: 12, backgroundColor: '#8a9a7b', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: 'white', fontWeight: '600' }}>Topo</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <Text style={{ backgroundColor: '#fa815f', color: 'white', fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' }}>{GRADES[(n - 1) % 12]}</Text>
        <Text style={{ fontSize: 15 }}>★★☆ · Block Big Boulder · 12 ascents</Text>
      </View>
      {section('Description', 'Start sitting at the obvious rail, move right to the sloper and top out over the bulge. Good landing, one pad is enough.')}
      {section('First ascent', 'Someone, 2019')}
      <View style={{ gap: 4 }}>
        <Text style={{ fontSize: 17, fontWeight: '600' }}>Ascents</Text>
        {Array.from({ length: 30 }, (_, i) => (
          <View key={i} style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: '#8883' }}>
            <Text style={{ fontSize: 15 }}>Climber {i + 1} · {i % 3 === 0 ? 'Flash' : 'Redpoint'}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
