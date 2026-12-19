import { Platform, ScrollView, Text } from 'react-native';

const d = new Date(Date.UTC(2026, 11, 15, 14, 30));
const I: any = Intl;
const cases: [string, (l: string) => string][] = [
  ['Collator numeric', (l) => ['b10', 'b2', 'a'].sort(new Intl.Collator(l, { numeric: true }).compare).join(',')],
  ['DTF month short UTC', (l) => new Intl.DateTimeFormat(l, { month: 'short', timeZone: 'UTC' }).format(d)],
  ['DTF dateStyle full UTC', (l) => new Intl.DateTimeFormat(l, { dateStyle: 'full', timeZone: 'UTC' }).format(d)],
  ['DTF medium+short', (l) => new Intl.DateTimeFormat(l, { dateStyle: 'medium', timeStyle: 'short' }).format(d)],
  ['DTF d/m/y', (l) => new Intl.DateTimeFormat(l, { day: 'numeric', month: 'short', year: 'numeric' }).format(d)],
  ['DTF month narrow', (l) => new Intl.DateTimeFormat(l, { month: 'narrow', timeZone: 'UTC' }).format(d)],
  ['NF plain', (l) => new Intl.NumberFormat(l).format(12345.6)],
  ['NF compact en', () => new Intl.NumberFormat('en', { maximumFractionDigits: 1, notation: 'compact' }).format(11000)],
  ['NF unit km', (l) => new Intl.NumberFormat(l, { maximumFractionDigits: 1, style: 'unit', unit: 'kilometer' }).format(3.4)],
  ['NF unit MB narrow', (l) => new Intl.NumberFormat(l, { maximumFractionDigits: 1, style: 'unit', unit: 'megabyte', unitDisplay: 'narrow' }).format(1.5)],
  ['NF percent', (l) => new Intl.NumberFormat(l, { maximumFractionDigits: 0, style: 'percent' }).format(0.42)],
  ['ListFormat conj', (l) => new I.ListFormat(l, { style: 'long', type: 'conjunction' }).format(['A', 'B', 'C'])],
  ['ListFormat disj', (l) => new I.ListFormat(l, { type: 'disjunction' }).format(['A', 'B'])],
  ['RelativeTimeFormat', (l) => new I.RelativeTimeFormat(l, { numeric: 'auto' }).format(-1, 'day')],
  ['Locale maximize', (l) => new I.Locale(l).maximize().region],
  ['PluralRules', (l) => new I.PluralRules(l).select(1)],
  ['Segmenter', (l) => typeof I.Segmenter],
];

export default function IntlTest() {
  const rows = ['en', 'de'].flatMap((l) =>
    cases.map(([name, fn]) => {
      let out: string;
      try { out = String(fn(l)); } catch (e: any) { out = 'ERROR ' + (e?.message ?? e); }
      return `${l} | ${name}: ${out}`;
    }),
  );
  console.log('INTLTEST ' + Platform.OS + '\n' + rows.join('\n'));
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 80 }}>
      <Text selectable style={{ fontSize: 11, color: 'gray' }}>{Platform.OS} hermes={String(!!(global as any).HermesInternal)}</Text>
      {rows.map((r) => <Text selectable key={r} style={{ fontSize: 11, color: r.includes('ERROR') ? 'red' : 'gray' }}>{r}</Text>)}
    </ScrollView>
  );
}
