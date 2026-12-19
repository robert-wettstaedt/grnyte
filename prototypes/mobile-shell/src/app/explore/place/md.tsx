import type { Nodes, Root } from 'mdast';
import { Fragment, useMemo, type ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import expected from '@/shell/mdProbe/expected.json';
import { toHtml, toTree } from '@/shell/mdProbe/pipeline';
import { GRADES, SAMPLES } from '@/shell/mdProbe/samples';

const tryIt = (f: () => unknown): string => {
  try {
    return String(f());
  } catch (e) {
    return 'THROWS ' + String((e as Error)?.message ?? e).slice(0, 80);
  }
};

const features = () => ({
  engine: (globalThis as { HermesInternal?: unknown }).HermesInternal ? 'hermes' : 'other',
  TextDecoder: typeof TextDecoder,
  decodeFatal: tryIt(() => new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array([0xc5, 0x81]))),
  decodeBad: tryIt(() => new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array([0xff]))),
  btoa: tryIt(() => btoa('a')),
  unicodeProp: tryIt(() => /\p{L}/u.test('Ł')),
  toReversed: tryIt(() => [1, 2].toReversed().join()),
  urlProtocol: tryIt(() => new URL('javascript:alert(1)', 'https://grnyte.invalid').protocol),
  urlRel: tryIt(() => new URL('/routes/1', 'https://grnyte.invalid').protocol),
});

// A deliberately small mdast renderer: enough to show the tree maps onto RN text.
function render(node: Nodes, key: number | string): ReactNode {
  const kids = 'children' in node ? node.children.map((c, i) => render(c as Nodes, i)) : null;
  const h = (node.data as { hName?: string; hProperties?: { style?: string } } | undefined);
  switch (node.type) {
    case 'root': return <View key={key} style={{ gap: 8 }}>{kids}</View>;
    case 'paragraph': return <Text key={key} style={{ fontSize: 15, color: '#ddd' }}>{kids}</Text>;
    case 'heading': return <Text key={key} style={{ fontSize: 22 - node.depth * 2, fontWeight: '700', color: 'white' }}>{kids}</Text>;
    case 'text': return <Fragment key={key}>{node.value}</Fragment>;
    case 'emphasis': return <Text key={key} style={{ fontStyle: 'italic' }}>{kids}</Text>;
    case 'delete': return <Text key={key} style={{ textDecorationLine: 'line-through' }}>{kids}</Text>;
    case 'inlineCode': return <Text key={key} style={{ fontFamily: 'Menlo' }}>{node.value}</Text>;
    case 'strong': {
      if (h?.hName === 'span' && h.hProperties?.style) {
        const bg = h.hProperties.style.replace('background: ', '');
        return <Text key={key} style={{ backgroundColor: bg, color: '#000', fontWeight: '700' }}> {kids} </Text>;
      }
      return <Text key={key} style={{ fontWeight: '700' }}>{kids}</Text>;
    }
    case 'link': return <Text key={key} style={{ color: '#9cf' }} accessibilityRole="link">{kids}</Text>;
    case 'list': return <View key={key} style={{ gap: 2 }}>{node.children.map((c, i) => <View key={i} style={{ flexDirection: 'row' }}><Text style={{ color: '#ddd' }}>{node.ordered ? `${i + 1}. ` : c.checked != null ? (c.checked ? '☑ ' : '☐ ') : '• '}</Text><View style={{ flex: 1 }}>{render(c as Nodes, i)}</View></View>)}</View>;
    case 'listItem': return <View key={key}>{kids}</View>;
    case 'blockquote': return <View key={key} style={{ borderLeftWidth: 3, borderColor: '#666', paddingLeft: 8 }}>{kids}</View>;
    case 'thematicBreak': return <View key={key} style={{ height: 1, backgroundColor: '#555' }} />;
    case 'break': return <Fragment key={key}>{'\n'}</Fragment>;
    case 'table': return <View key={key}>{node.children.map((r, i) => <View key={i} style={{ flexDirection: 'row', gap: 12 }}>{r.children.map((c, j) => <Text key={j} style={{ color: '#ddd', fontWeight: i === 0 ? '700' : '400' }}>{c.children.map((x, k) => render(x as Nodes, k))}</Text>)}</View>)}</View>;
    default: return <Text key={key} style={{ color: '#f66' }}>[{node.type}]</Text>;
  }
}

export default function MarkdownProbe() {
  const result = useMemo(() => {
    const f = features();
    const exp = expected as Record<string, string>;
    const lines: string[] = [];
    let pass = 0;
    let total = 0;
    for (const [k, md] of Object.entries(SAMPLES)) {
      for (const nolinks of [false, true]) {
        const id = nolinks ? `${k}:nolinks` : k;
        total++;
        const got = tryIt(() => toHtml(md, GRADES, nolinks));
        if (got === exp[id]) pass++;
        else lines.push(`DIFF ${id}\n got: ${got.slice(0, 300)}\n exp: ${exp[id].slice(0, 300)}`);
      }
    }
    // Timing: a long route description (about 6 KB), parsed and transformed 20 times.
    const long = Object.values(SAMPLES).join('\n\n').repeat(6);
    const t0 = performance.now();
    for (let i = 0; i < 20; i++) toTree(long, GRADES);
    const perTree = (performance.now() - t0) / 20;
    const t1 = performance.now();
    toTree(SAMPLES.refs, GRADES);
    const short = performance.now() - t1;
    return { f, pass, total, lines, perTree, short, size: long.length };
  }, []);
  const tree = useMemo<Root>(() => toTree(Object.values(SAMPLES).join('\n\n'), GRADES), []);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: '#111' }} contentContainerStyle={{ padding: 16, gap: 12 }}>
      <Text testID="md-result" style={{ color: result.pass === result.total ? '#6f6' : '#f66', fontWeight: '700', fontSize: 16 }}>
        HTML match {result.pass}/{result.total} · tree {result.perTree.toFixed(1)} ms per {result.size} chars · short {result.short.toFixed(1)} ms
      </Text>
      <Text style={{ color: '#ccc', fontFamily: 'Menlo', fontSize: 11 }}>{JSON.stringify(result.f, null, 1)}</Text>
      {result.lines.map((l) => <Text key={l} style={{ color: '#fa8', fontFamily: 'Menlo', fontSize: 10 }}>{l}</Text>)}
      {render(tree, 'root')}
    </ScrollView>
  );
}
