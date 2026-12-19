import { Image } from 'expo-image';
import { memo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import type { Block, Route } from './data';

/** A stand-in for the PWA's RouteRow: topo thumbnail with drawn lines, grade chip, stars, status, description. */
export const RouteRow = memo(function RouteRow({ route, svg }: { route: Route; svg: boolean }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingVertical: 10 }}>
      <View style={{ width: 52, height: 52, borderRadius: 10, overflow: 'hidden', backgroundColor: '#8883' }}>
        <Image source={route.image.src} style={{ width: 52, height: 52 }} contentFit="cover" recyclingKey={route.id} />
        {svg && (
          <Svg viewBox="0 0 1 1" preserveAspectRatio="none" style={{ position: 'absolute', width: 52, height: 52 }}>
            {route.lines.map((l, i) => (
              <Path key={`h${i}`} d={l.d} stroke="#000" strokeOpacity={i ? 0.2 : 0.6} strokeWidth={0.09} fill="none" strokeLinecap="round" />
            ))}
            {route.lines.map((l, i) => (
              <Path key={`c${i}`} d={l.d} stroke={l.color} strokeOpacity={i ? 0.33 : 1} strokeWidth={0.05} fill="none" strokeLinecap="round" />
            ))}
            <Circle cx={route.lines[0].sx} cy={route.lines[0].sy} r={0.06} fill={route.lines[0].color} />
          </Svg>
        )}
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ backgroundColor: route.color, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 }}>
            <Text style={{ color: 'white', fontWeight: '700', fontSize: 13 }}>{route.grade}</Text>
          </View>
          <Text numberOfLines={1} style={{ flex: 1, fontSize: 16, fontWeight: '600', color: '#888' }}>
            {route.n}. {route.name}
          </Text>
          {route.status && (
            <View style={{ borderRadius: 8, borderWidth: 1, borderColor: '#22c55e', paddingHorizontal: 6 }}>
              <Text style={{ color: '#22c55e', fontSize: 12 }}>{route.status}</Text>
            </View>
          )}
        </View>
        <Text style={{ color: '#e8a333', fontSize: 13 }}>{'★'.repeat(route.stars)}{'☆'.repeat(3 - route.stars)}</Text>
        {route.description && <Text numberOfLines={2} style={{ color: '#888', fontSize: 14 }}>{route.description}</Text>}
      </View>
    </View>
  );
});

export const BlockHeader = memo(function BlockHeader({ block }: { block: Block }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 8, backgroundColor: '#2a2a2e' }}>
      <Text style={{ color: 'white', fontWeight: '700', fontSize: 15 }}>{block.title}</Text>
      <Text style={{ color: '#bbb', fontSize: 13 }}>{block.data.length} routes · 350 m</Text>
    </View>
  );
});
