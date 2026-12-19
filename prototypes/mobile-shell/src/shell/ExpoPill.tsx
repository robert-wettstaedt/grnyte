import { GlassView } from 'expo-glass-effect';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, useColorScheme, View } from 'react-native';

/**
 * Probe: the iOS sibling bar in the sheet, shaped like the tab bar's bottom accessory (D15): one
 * full-width Liquid Glass bar, previous, position and next on the leading side, the primary action
 * as tinted text on the trailing side.
 */
export function ExpoPill({ label, primary }: { label: string; primary?: string }) {
  const ink = useColorScheme() === 'dark' ? '#ffffff' : '#111111';
  const chevron = (name: 'chevron.up' | 'chevron.down', a11y: string) => (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <SymbolView name={name} size={16} weight="semibold" tintColor={ink} />
    </Pressable>
  );
  return (
    <View style={{ width: '100%', paddingHorizontal: 20 }}>
      <GlassView isInteractive style={{ flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: 24, paddingHorizontal: 6 }}>
        {chevron('chevron.up', 'Previous')}
        <Text style={{ fontSize: 15, fontWeight: '600', color: ink, fontVariant: ['tabular-nums'] }}>{label}</Text>
        {chevron('chevron.down', 'Next')}
        <View style={{ flex: 1 }} />
        {primary && (
          <Pressable accessibilityRole="button" accessibilityLabel={`Add ${primary}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, height: 44 }}>
            <SymbolView name="plus" size={15} weight="bold" tintColor="#7c4dae" />
            <Text style={{ fontSize: 15, fontWeight: '600', color: '#7c4dae' }}>Add {primary.toLowerCase()}</Text>
          </Pressable>
        )}
      </GlassView>
    </View>
  );
}
