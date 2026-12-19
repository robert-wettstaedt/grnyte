import { SectionList as LegendSectionList } from '@legendapp/list/section-list';
import { FlashList } from '@shopify/flash-list';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, SectionList, Text, View } from 'react-native';

import { BLOCKS, FLAT, STICKY } from '@/shell/listProbe/data';
import { BlockHeader, RouteRow } from '@/shell/listProbe/RouteRow';
import { useFrameStats } from '@/shell/listProbe/stats';
import { probe, setProbe } from '@/shell/probe';

/**
 * List probe: 2,000 route rows in block sections inside the sheet, in one of three list libraries.
 * `kind` is core | legend | flash, with an optional `-nosvg` suffix that drops the drawn lines.
 */
export default function ListProbe() {
  const { kind } = useLocalSearchParams<{ kind: string }>();
  const [lib] = kind.split('-');
  const svg = !kind.includes('nosvg');
  const stats = useFrameStats();
  const [mount, setMount] = useState(0);
  useLayoutEffect(() => setMount(Math.round(performance.now() - probe().listPressedAt)), []);

  // `-auto` runs the measurement without a test tool: 16 fast animated jumps down, 6 up, then stop.
  // A test driver's own inspection stalls the UI thread on iOS, which would end up in the numbers.
  const list = useRef<any>(null);
  const { start, stop } = stats;
  useEffect(() => {
    if (!kind.endsWith('auto')) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let y = 0;
    const jump = (dy: number) => {
      y = Math.max(0, y + dy);
      if (lib === 'core') list.current?.getScrollResponder()?.scrollTo({ y, animated: true });
      else list.current?.scrollToOffset({ offset: y, animated: true });
    };
    timers.push(setTimeout(start, 3000));
    for (let i = 0; i < 16; i++) timers.push(setTimeout(() => jump(3000), 3400 + i * 400));
    for (let i = 0; i < 6; i++) timers.push(setTimeout(() => jump(-3000), 11000 + i * 400));
    timers.push(
      setTimeout(() => {
        stop();
        setProbe({ results: [...probe().results, `${kind}: ${stats.last.current}`] });
      }, 15000),
    );
    return () => timers.forEach(clearTimeout);
  }, [kind, lib, start, stop]);

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: `${lib}${svg ? '' : ' no svg'}` }} />
      {/* Pinned low and above the list: the iOS header is translucent and would cover a bar at the top. */}
      <View style={{ position: 'absolute', zIndex: 10, left: 8, right: 8, bottom: 120, flexDirection: 'row', gap: 8, padding: 8, alignItems: 'center', backgroundColor: '#000c', borderRadius: 12 }}>
        <Pressable onPress={stats.start} testID="start" style={{ padding: 10, borderRadius: 8, backgroundColor: '#22c55e' }}>
          <Text style={{ color: 'white', fontWeight: '700' }}>Start</Text>
        </Pressable>
        <Pressable onPress={stats.stop} testID="stop" style={{ padding: 10, borderRadius: 8, backgroundColor: '#ef4444' }}>
          <Text style={{ color: 'white', fontWeight: '700' }}>Stop</Text>
        </Pressable>
        <Text testID="result" style={{ flex: 1, fontSize: 10, color: '#888' }}>mount {mount} ms · {stats.result}</Text>
      </View>
      {lib === 'core' && (
        <SectionList
          ref={list}
          nestedScrollEnabled
          sections={BLOCKS}
          keyExtractor={(r) => r.id}
          stickySectionHeadersEnabled
          renderSectionHeader={({ section }) => <BlockHeader block={section} />}
          renderItem={({ item }) => <RouteRow route={item} svg={svg} />}
        />
      )}
      {lib === 'legend' && (
        <LegendSectionList
          ref={list}
          nestedScrollEnabled
          sections={BLOCKS}
          keyExtractor={(r) => r.id}
          stickySectionHeadersEnabled
          recycleItems
          estimatedItemSize={84}
          renderSectionHeader={({ section }) => <BlockHeader block={section} />}
          renderItem={({ item }) => <RouteRow route={item} svg={svg} />}
        />
      )}
      {lib === 'flash' && (
        <FlashList
          ref={list}
          nestedScrollEnabled
          data={FLAT}
          keyExtractor={(item) => (item.type === 'header' ? item.block.id : item.route.id)}
          getItemType={(item) => item.type}
          stickyHeaderIndices={STICKY}
          renderItem={({ item }) =>
            item.type === 'header' ? <BlockHeader block={item.block} /> : <RouteRow route={item.route} svg={svg} />
          }
        />
      )}
    </View>
  );
}
