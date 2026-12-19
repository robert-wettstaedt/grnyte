import { NativeTabs } from 'expo-router/native-tabs';
import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';

// The route pill as UITabBarController's bottom accessory (iOS 26+). Two instances render, one per placement.
export function RouteAccessory({ label }: { label: string }) {
  const placement = NativeTabs.BottomAccessory.usePlacement();
  const n = Number(label.split(' ')[0]);
  const step = (d: number) => router.replace(`/explore/route/${((n - 1 + d + 12) % 12) + 1}` as never);
  const chevron = (name: 'chevron.up' | 'chevron.down', a11y: string) => (
    <Pressable onPress={() => step(name === 'chevron.up' ? -1 : 1)} accessibilityRole="button" accessibilityLabel={a11y} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
      <SymbolView name={name} size={16} weight="semibold" tintColor="#222" />
    </Pressable>
  );
  const log = (
    <Pressable onPress={() => Alert.alert('Log ascent', `Would open the logbook form for route ${n}.`)} accessibilityRole="button" accessibilityLabel="Log ascent" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 40 }}>
      <SymbolView name="plus" size={15} weight="bold" tintColor="#7c4dae" />
      <Text style={{ fontSize: 15, fontWeight: '600', color: '#7c4dae' }}>Log ascent</Text>
    </Pressable>
  );
  if (placement === 'inline') {
    return <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4 }}>{chevron('chevron.up', 'Previous')}{chevron('chevron.down', 'Next')}<View style={{ flex: 1 }} />{log}</View>;
  }
  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 6 }}>
      {chevron('chevron.up', 'Previous')}
      <Text style={{ fontSize: 15, fontWeight: '600', color: '#222', fontVariant: ['tabular-nums'] }}>{label}</Text>
      {chevron('chevron.down', 'Next')}
      <View style={{ flex: 1 }} />
      {log}
    </View>
  );
}
