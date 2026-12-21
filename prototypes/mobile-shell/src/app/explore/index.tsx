import { router } from 'expo-router';
import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OptionB } from '@/shell/OptionB';
import { probe, setProbe, useProbe } from '@/shell/probe';
import { useBarInset } from '@/shell/settings';

const OPTIONS = Platform.OS === 'ios' ? (['A', 'A2', 'B'] as const) : (['A', 'A2'] as const);

function openPlace(id: string) {
  const { option } = probe();
  if (option === 'A') router.navigate(`/explore/place/${id}` as never);
  else if (option === 'A2') router.navigate(`/explore/sheet?place=${id}` as never);
  else setProbe({ bPlace: id });
}

// List probe: run every variant once in each order with no test tool attached, then list the results here.
const LIST_SEQUENCE: string[] = []; // e.g. ['core', 'legend', 'flash', 'flash', 'legend', 'core']

/** Stand-in for the map: grid lines, a tap counter and three markers near the top. */
export default function Explore() {
  const insets = useSafeAreaInsets();
  const barInset = useBarInset();
  const dark = useColorScheme() === 'dark';
  const p = useProbe();
  useEffect(() => {
    const timers = LIST_SEQUENCE.flatMap((kind, i) => [
      setTimeout(() => router.navigate(`/explore/place/list/${kind}-auto` as never), 3000 + i * 20000),
      setTimeout(() => router.dismissTo('/explore'), 3000 + i * 20000 + 17000),
    ]);
    return () => timers.forEach(clearTimeout);
  }, []);
  return (
    <View style={[styles.map, { backgroundColor: dark ? '#1f2a1f' : '#dfe9d8' }]}>
      {Array.from({ length: 40 }, (_, i) => (
        <View key={i} style={[styles.gridLine, { top: i * 40, borderColor: dark ? '#2f3d2f' : '#c9d8c0' }]} />
      ))}
      <Pressable style={StyleSheet.absoluteFill} onPress={() => setProbe({ mapTaps: p.mapTaps + 1 })} />
      <View style={[styles.search, { top: insets.top + 8 }]}>
        <Text style={{ color: '#555' }}>
          Option {p.option} · map taps {p.mapTaps} · detent {p.detent}
        </Text>
      </View>
      <View style={[styles.row, { top: insets.top + 70 }]}>
        {OPTIONS.map((o) => (
          <Pressable key={o} onPress={() => setProbe({ option: o })} style={[styles.chip, p.option === o && styles.chipOn]}>
            <Text style={{ color: p.option === o ? 'white' : '#333', fontWeight: '700' }}>{o}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.row, { top: insets.top + 130 }]}>
        {['1', '7', 'S'].map((id) => (
          <Pressable key={id} onPress={() => openPlace(id)} style={styles.marker}>
            <Text style={{ color: 'white', fontWeight: '700' }}>Place {id}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.row, { top: insets.top + 190, flexWrap: 'wrap', paddingHorizontal: 8 }]}>
        {['bar/stack', 'bar/settle', 'bar/fade', 'bar/track', 'md', 'routes', 'route/3'].map((kind) => (
          <Pressable
            key={kind}
            testID={kind.replace('/', '-')}
            onPress={() => {
              setProbe({ listPressedAt: performance.now() });
              router.navigate((kind.startsWith('route/') ? `/explore/${kind}` : `/explore/place/${kind}`) as never);
            }}
            style={[styles.marker, { backgroundColor: '#345' }]}>
            <Text style={{ color: 'white', fontWeight: '700', fontSize: 12 }}>{kind}</Text>
          </Pressable>
        ))}
      </View>
      <View style={[styles.row, { top: insets.top + 480 }]}>
        <Pressable onPress={() => router.navigate('/explore/markers' as never)} style={[styles.marker, { backgroundColor: '#264' }]}>
          <Text style={{ color: 'white', fontWeight: '700', fontSize: 12 }}>markers</Text>
        </Pressable>
      </View>
      <Text style={{ position: 'absolute', left: 8, right: 8, top: insets.top + 300, fontSize: 11, color: '#222' }}>
        {p.results.join('\n\n')}
      </Text>
      <Text style={[styles.note, { bottom: barInset + 8 }]}>map content ends here (barInset {Math.round(barInset)})</Text>
      <OptionB />
    </View>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  gridLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1 },
  search: {
    position: 'absolute', left: 16, right: 16, height: 52, borderRadius: 26,
    backgroundColor: 'white', justifyContent: 'center', paddingHorizontal: 20, elevation: 4,
  },
  row: { position: 'absolute', left: 16, right: 16, flexDirection: 'row', gap: 10, justifyContent: 'center' },
  chip: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 20, backgroundColor: 'white' },
  chipOn: { backgroundColor: '#333' },
  marker: { backgroundColor: '#7c4dae', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 24 },
  note: { position: 'absolute', alignSelf: 'center', fontSize: 12, color: '#666' },
});
