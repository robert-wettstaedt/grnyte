import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';

import { m } from '@/paraglide/messages';
import { getLocale } from '@/paraglide/runtime';
import { useI18n } from '@/shell/i18n';
import { useBarInset, useShellSettings } from '@/shell/settings';

function Row({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.row}>
      <Text style={{ fontSize: 16, flex: 1 }}>{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

export default function Profile() {
  const s = useShellSettings();
  const barInset = useBarInset();
  const { width, height } = useWindowDimensions();
  const i18n = useI18n();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: barInset + 16 }}>
      <Stack.Screen options={{ title: 'Profile' }} />
      <Text style={styles.caption}>Window {Math.round(width)} x {Math.round(height)} dp</Text>
      <View style={styles.i18n}>
        <Text testID="i18n-locale">Paraglide locale: {getLocale()} (state {i18n.locale})</Text>
        {i18n.error ? <Text testID="i18n-error" style={{ color: 'red' }}>{i18n.error}</Text> : null}
        <Text testID="i18n-title">{m.explore_title()}</Text>
        <Text testID="i18n-param">{m.explore_openArea({ name: 'Fontainebleau' })}</Text>
        <Text testID="i18n-hint">{m.settings_languageHint()}</Text>
        <Row label="Deutsch (test only)" value={i18n.locale === 'de'} onChange={(v) => i18n.setLocale(v ? 'de' : 'en')} />
      </View>
      <Row label="Custom bar (off = NativeTabs)" value={s.variant === 'pill'} onChange={(v) => s.set({ variant: v ? 'pill' : 'native' })} />
      <Row label="Labels" value={s.labels === 'labels'} onChange={(v) => s.set({ labels: v ? 'labels' : 'icons' })} />
      <Row label="Avatar as profile icon (custom bar)" value={s.profileIcon === 'avatar'} onChange={(v) => s.set({ profileIcon: v ? 'avatar' : 'person' })} />
      {Array.from({ length: 20 }, (_, i) => (
        <Text key={i} style={{ paddingVertical: 10, opacity: 0.6 }}>Logbook entry {i + 1}</Text>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  caption: { opacity: 0.6, marginBottom: 8 },
  i18n: { padding: 12, borderRadius: 12, backgroundColor: '#8882', gap: 4, marginBottom: 8 },
});
