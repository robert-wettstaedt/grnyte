import { fade, inFullView, SWAP_ZOOMS } from '@grnyte/shared/map/markers/fade';
import {
  CROWDED_DOT_SIZE, HULL_TINT_OPACITY, LABEL_PRIORITY, MAP_THEMES, MARKER_ORDER, MARKER_OUTLINE_WIDTH, MARKER_SIZE, type MarkerKind, PREVIEW_DOT_SIZE, PREVIEW_OPACITY, SELECTED_RING_WIDTH, SELECTED_SCALE, TAP_SIZE,
} from '@grnyte/shared/map/markers/look';
import { reveal } from '@grnyte/shared/map/reveal';
import { Camera, type CameraRef, GeoJSONSource, Images, Layer, Map, type MapRef } from '@maplibre/maplibre-react-native';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, useColorScheme, View } from 'react-native';

import { buildImages } from '@/shell/mapProbe/images';
import { bandOf, buildShapes, centroid, cornersOf, fadeExpression, hasScrambled, hulls, points, type Shape, toNative, toShared } from '@/shell/mapProbe/shapes';

const PRIMARY = '#7c3aed';
const FONT = 12;
const BASE = {
  version: 8 as const,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {
    osm: { type: 'raster' as const, tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© OpenStreetMap' },
  },
  layers: [{ id: 'osm', type: 'raster' as const, source: 'osm' }],
};
// Bottom to top. MapLibre places the topmost symbol layer first, so this is also who wins a collision.
const LABEL_LAYERS: MarkerKind[] = [...LABEL_PRIORITY].reverse();
const MARKER_LAYERS: MarkerKind[] = [...MARKER_ORDER].reverse();
// The stand-in detail sheet covers this share of the map, and the camera moves together with it.
const SHEET_SHARE = 0.5;
const MOVE_MS = 300;
const EDGE = 16;
const TOP_BAR = 125;
const JUMPS = [10, 11, 12.5, 13.9, 14.25, 15, 16, 17, 18];

/** Where an unseen copy of a marker keeps names away: from the middle of its own swap to the middle of the next.
 *  Splitting the drawn one here would make it blink: MapLibre fades in every symbol of a layer coming into range. */
const solidOf = ({ shown: { fullFrom, handover = 25 } }: Shape) => ({
  from: fullFrom && fullFrom - SWAP_ZOOMS / 2,
  to: handover - SWAP_ZOOMS / 2,
});

/** Marker spike (#1364): /explore/markers?z=13.5&crowded=1&svg=1&at=14.85,57.005, zoom as the web counts it. */
export default function Markers() {
  const initial = useLocalSearchParams<{ z?: string; crowded?: string; svg?: string; real?: string; at?: string }>();
  const [params, setParams] = useState(initial);
  const camera = useRef<CameraRef>(null);
  const theme = MAP_THEMES[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const map = useRef<MapRef>(null);
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const rise = useRef(new Animated.Value(0)).current;
  const [selected, setSelected] = useState('');
  const [log, setLog] = useState('tap: -');
  const [zoom, setZoom] = useState(Number(params.z ?? 13));

  const shapes = useMemo(() => buildShapes(params.crowded === '1', params.real === '1'), [params.crowded, params.real]);
  const images = useMemo(() => buildImages(shapes, theme, params.svg === '1', PRIMARY), [shapes, theme, params.svg]);
  const data = useMemo(() => ({ hulls: hulls(shapes), points: points(shapes) }), [shapes]);
  const bands = useMemo(() => {
    const first = new globalThis.Map<string, Shape>();
    for (const shape of shapes) if (!first.has(bandOf(shape))) first.set(bandOf(shape), shape);
    const stacked = (order: MarkerKind[]) => [...first.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || b.shown.fullFrom - a.shown.fullFrom);
    return { labels: stacked(LABEL_LAYERS), markers: stacked(MARKER_LAYERS) };
  }, [shapes]);

  const hullBands = bands.labels.filter((band) => band.blocks.length > 0);
  const isSelected = ['==', ['get', 'key'], selected];
  const ofBand = (shape: Shape) => ['==', ['get', 'band'], bandOf(shape)] as never;
  const dotBands = bands.markers.filter((band) => band.kind === 'block' && band.shown.fullFrom > band.zooms.fullFrom);
  const appears = ({ kind, shown }: Shape) => Math.max(0, toNative(Math.max(kind === 'block' ? 15 : 0, shown.fullFrom - SWAP_ZOOMS)));

  const open = shapes.find((s) => `${s.kind}-${s.id}` === selected);
  useEffect(() => {
    Animated.timing(rise, { toValue: open ? 1 : 0, duration: MOVE_MS, useNativeDriver: true }).start();
  }, [open, rise]);

  /** Moves the camera only as far as `shape` needs to be clear of the sheet and the screen's edges. */
  async function show(shape: Shape): Promise<string> {
    if (!map.current) return '';
    const [northWest, southEast] = await Promise.all(cornersOf(shape).map((corner) => map.current!.project(corner)));
    // A point needs room for its enlarged marker and the name below it.
    const around = shape.blocks.length > 0 ? 0 : (MARKER_SIZE[shape.kind] / 2) * SELECTED_SCALE + SELECTED_RING_WIDTH;
    const { scale, shift } = reveal(
      [northWest[0] - around, northWest[1] - around, southEast[0] + around, southEast[1] + around + (around && FONT * 2)],
      [EDGE, TOP_BAR, width - EDGE, height * (1 - SHEET_SHARE) - EDGE],
      [width / 2, height / 2],
    );
    if (scale === 1 && shift[0] === 0 && shift[1] === 0) return 'still';
    const center = await map.current.unproject([width / 2 - shift[0] / scale, height / 2 - shift[1] / scale]);
    camera.current?.easeTo({ center, zoom: (await map.current.getZoom()) + Math.log2(scale), duration: MOVE_MS });
    return `slid ${shift.map(Math.round).join(',')}${scale < 1 ? ` out ${-Math.log2(scale).toFixed(2)}` : ''}`;
  }

  async function onPress(event: { nativeEvent: { lngLat: [number, number]; point: [number, number] } }) {
    if (!map.current) return;
    const [x, y] = event.nativeEvent.point;
    const at = toShared(await map.current.getZoom());
    const half = TAP_SIZE / 2;
    const keys = (features: GeoJSON.Feature[]) => features.map((f) => f.properties?.key as string);
    const find = (hit: string[]) =>
      shapes.filter((s) => hit.includes(`${s.kind}-${s.id}`) && inFullView(at, s.shown))
        .sort((a, b) => MARKER_ORDER.indexOf(a.kind) - MARKER_ORDER.indexOf(b.kind))[0];
    const layers = bands.markers.map((band) => `marker-${bandOf(band)}`);
    const dotLayers = dotBands.map((band) => `dot-${bandOf(band)}`);
    const exact = keys(await map.current.queryRenderedFeatures([x, y], { layers }));
    const names = keys(await map.current.queryRenderedFeatures([x, y], { layers: bands.labels.map((band) => `label-${bandOf(band)}`) }));
    const markers = keys(await map.current.queryRenderedFeatures([[x - half, y - half], [x + half, y + half]], { layers }));
    const under = keys(await map.current.queryRenderedFeatures([x, y], { layers: hullBands.map((band) => `tint-${bandOf(band)}`) }));
    // A name stands for its shape for as long as it shows, also once the marker has handed over.
    const named = find(exact) ? undefined : shapes.find((s) => names.includes(`${s.kind}-${s.id}`) && fade('label', at, s.zooms) > 0.5);
    const dots = keys(await map.current.queryRenderedFeatures([[x - half, y - half], [x + half, y + half]], { layers: dotLayers }));
    // With a dot in reach the marker closest to the finger wins, not the topmost, or a dot beside a marker could never be hit.
    const [fingerLng, fingerLat] = event.nativeEvent.lngLat;
    const gap = ({ centre }: Shape) => Math.hypot((centre[0] - fingerLng) * Math.cos((fingerLat * Math.PI) / 180), centre[1] - fingerLat);
    const waiting = shapes.filter((s) => dots.includes(`${s.kind}-${s.id}`) && inFullView(at, s.zooms) && !inFullView(at, s.shown));
    const near = [...waiting, ...shapes.filter((s) => markers.includes(`${s.kind}-${s.id}`) && inFullView(at, s.shown))].sort((a, b) => gap(a) - gap(b));
    const hit = find(exact) ?? named ?? (waiting.length > 0 ? near[0] : find(markers)) ?? find(under);
    const moved = hit ? await show(hit) : '';
    setSelected(hit ? `${hit.kind}-${hit.id}` : '');
    setLog(`tap ${Math.round(x)},${Math.round(y)} z${at.toFixed(2)}: ${hit?.name ?? 'nothing'} ${moved} [markers ${markers.join(' ') || '-'}] [names ${names.join(' ') || '-'}] [hulls ${under.join(' ') || '-'}]`);
  }

  const [lng, lat] = params.at?.split(',').map(Number) ?? centroid(shapes.filter((s) => s.kind === 'block').map((s) => s.centre));
  return (
    <View style={styles.fill} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Map
        // Layers mounted later land on top of the others, whatever their place in the tree, so every switch starts afresh.
        key={`${params.crowded}-${params.real}-${params.svg}-${theme.label}`} ref={map} mapStyle={BASE} onPress={onPress as never} touchPitch={false} touchRotate={false}
        onRegionDidChange={(e) => setZoom(toShared(e.nativeEvent.zoom))}>
        <Camera ref={camera} initialViewState={{ center: [lng, lat], zoom: toNative(Number(initial.z ?? 13)) }} />
        <Images images={images} />
        <GeoJSONSource id="hulls" data={data.hulls}>
          {hullBands.map((band) => (
            <Layer
              key={bandOf(band)} id={`tint-${bandOf(band)}`} type="fill" filter={ofBand(band)}
              paint={{ 'fill-color': theme.hullTint, 'fill-opacity': fadeExpression('tint', band.zooms, HULL_TINT_OPACITY) }}
            />
          ))}
          {hullBands.map((band) => (
            <Layer
              key={bandOf(band)} id={`outline-preview-${bandOf(band)}`} type="line" filter={ofBand(band)}
              paint={{ 'line-color': theme.hullOutline, 'line-width': 1, 'line-opacity': fadeExpression('preview', band.zooms, PREVIEW_OPACITY) }}
            />
          ))}
          {hullBands.map((band) => (
            <Layer
              key={bandOf(band)} id={`outline-${bandOf(band)}`} type="line" filter={ofBand(band)}
              paint={{
                'line-color': ['case', isSelected, PRIMARY, theme.hullOutline] as never,
                'line-width': ['case', isSelected, 2.5, 1.25] as never,
                'line-opacity': fadeExpression('outline', band.zooms),
              }}
            />
          ))}
        </GeoJSONSource>
        <GeoJSONSource id="points" data={data.points}>
          {bands.markers.filter((band) => band.kind === 'block').map((band) => (
            <Layer
              key={bandOf(band)} id={`block-preview-${bandOf(band)}`} type="circle" filter={ofBand(band)}
              paint={{ 'circle-color': theme.hullOutline, 'circle-radius': PREVIEW_DOT_SIZE / 2, 'circle-opacity': fadeExpression('preview', band.zooms, PREVIEW_OPACITY) }}
            />
          ))}
          {bands.labels.map((band) => {
            // Icon and text each carry 2 points of collision padding, so a smaller gap makes a marker hide its own name.
            const under = (MARKER_SIZE[band.kind] / 2 + MARKER_OUTLINE_WIDTH + 5) / FONT;
            return (
              <Layer
                key={`label-${bandOf(band)}`} id={`label-${bandOf(band)}`} type="symbol" filter={ofBand(band)}
                minzoom={appears(band)}
                layout={{
                  'text-field': ['get', 'name'] as never,
                  'text-font': ['Open Sans Semibold'],
                  'text-size': FONT,
                  'text-anchor': 'top',
                  // Past the handover the marker is gone, so the name moves up to the hull's centre.
                  'text-offset': (band.zooms.handover == null
                    ? [0, under]
                    : ['step', ['zoom'], ['literal', [0, under]], toNative(band.zooms.handover), ['literal', [0, -0.5]]]) as never,
                  'symbol-sort-key': ['*', -1, ['get', 'count']] as never,
                }}
                paint={{ 'text-color': theme.label, 'text-halo-color': theme.halo, 'text-halo-width': 1.5, 'text-opacity': fadeExpression('label', band.shown) }}
              />
            );
          })}
          {dotBands.map((band) => {
            // The dot hands over to its own marker the way a parent does to its children.
            const zooms = { fullFrom: band.zooms.fullFrom, handover: band.shown.fullFrom };
            return (
              <Layer
                key={bandOf(band)} id={`dot-${bandOf(band)}`} type="circle" filter={ofBand(band)}
                minzoom={toNative(zooms.fullFrom - SWAP_ZOOMS)} maxzoom={toNative(zooms.handover + 0.5)}
                paint={{
                  'circle-color': theme.block, 'circle-radius': CROWDED_DOT_SIZE / 2 + MARKER_OUTLINE_WIDTH - theme.outlineWidth, 'circle-stroke-color': theme.markerOutline, 'circle-stroke-width': theme.outlineWidth,
                  'circle-opacity': fadeExpression('marker', zooms), 'circle-stroke-opacity': fadeExpression('marker', zooms),
                }}
              />
            );
          })}
          {bands.markers.map((band) => (
            <Layer
              key={bandOf(band)} id={`marker-${bandOf(band)}`} type="symbol" filter={ofBand(band)}
              // In range half a level past both ends: the map loads a layer's data per whole zoom, and late data is a gap in the swap.
              minzoom={Math.max(0, toNative(band.shown.fullFrom - SWAP_ZOOMS - 0.5))} maxzoom={toNative((band.shown.handover ?? 25) + 0.5)}
              layout={{ 'icon-image': ['get', 'image'] as never, 'icon-allow-overlap': true, 'icon-ignore-placement': true }}
              paint={{ 'icon-opacity': fadeExpression('marker', band.shown) }}
            />
          ))}
          {bands.markers.map((band) => band.kind === 'parking' ? (
            <Layer
              key={bandOf(band)} id={`selected-ring-${bandOf(band)}`} type="symbol" filter={['all', isSelected, ofBand(band)] as never}
              layout={{ 'icon-image': 'parking-ring', 'icon-allow-overlap': true, 'icon-ignore-placement': true }}
              paint={{ 'icon-opacity': fadeExpression('marker', band.zooms) }}
            />
          ) : (
            <Layer
              key={bandOf(band)} id={`selected-ring-${bandOf(band)}`} type="circle" filter={['all', isSelected, ofBand(band)] as never}
              paint={{ 'circle-color': PRIMARY, 'circle-opacity': fadeExpression('marker', band.zooms), 'circle-radius': (MARKER_SIZE[band.kind] / 2) * SELECTED_SCALE + SELECTED_RING_WIDTH }}
            />
          ))}
          {bands.markers.map((band) => (
            <Layer
              key={bandOf(band)} id={`selected-${bandOf(band)}`} type="symbol" filter={['all', isSelected, ofBand(band)] as never}
              layout={{ 'icon-image': ['get', 'image'] as never, 'icon-size': SELECTED_SCALE, 'icon-allow-overlap': true, 'icon-ignore-placement': true }}
              paint={{ 'icon-opacity': fadeExpression('marker', band.zooms) }}
            />
          ))}
          {bands.markers.map((band) => (
            <Layer
              key={bandOf(band)} id={`keep-clear-${bandOf(band)}`} type="symbol" filter={ofBand(band)}
              minzoom={Math.max(0, toNative(solidOf(band).from))} maxzoom={toNative(solidOf(band).to)}
              layout={{ 'icon-image': ['get', 'image'] as never, 'icon-size': ['case', isSelected, SELECTED_SCALE, 1] as never, 'icon-allow-overlap': true }}
              paint={{ 'icon-opacity': 0 }}
            />
          ))}
          {dotBands.map((band) => (
            <Layer
              key={bandOf(band)} id={`keep-clear-dot-${bandOf(band)}`} type="symbol" filter={ofBand(band)}
              minzoom={toNative(band.zooms.fullFrom - SWAP_ZOOMS / 2)} maxzoom={toNative(band.shown.fullFrom - SWAP_ZOOMS / 2)}
              layout={{ 'icon-image': 'dot', 'icon-allow-overlap': true }}
              paint={{ 'icon-opacity': 0 }}
            />
          ))}
        </GeoJSONSource>
      </Map>
      <View style={styles.log} pointerEvents="none">
        <Text style={styles.text}>z {zoom.toFixed(2)} {params.crowded === '1' ? 'crowded' : ''} · selected {selected || '-'}</Text>
        <Text style={styles.text}>{log}</Text>
      </View>
      <View style={styles.chips}>
        {JUMPS.map((z) => (
          <Pressable key={z} onPress={() => camera.current?.jumpTo({ center: [lng, lat], zoom: toNative(z) })} style={styles.chip}><Text style={styles.text}>{`z${z}`}</Text></Pressable>
        ))}
        {[11, 14].map((z) => (
          <Pressable
            key={`glide-${z}`} style={styles.chip}
            onPress={() => {
              camera.current?.jumpTo({ center: [lng, lat], zoom: toNative(z - 0.3) });
              setTimeout(() => camera.current?.easeTo({ center: [lng, lat], zoom: toNative(z + 0.6), duration: 3000 }), 1000);
            }}>
            <Text style={styles.text}>{`glide ${z}`}</Text>
          </Pressable>
        ))}
        {(['crowded', 'svg', ...(hasScrambled ? ['real' as const] : [])] as const).map((name) => (
          <Pressable key={name} onPress={() => setParams({ ...params, [name]: params[name] === '1' ? '0' : '1' })} style={styles.chip}>
            <Text style={styles.text}>{`${name} ${params[name] === '1' ? 'on' : 'off'}`}</Text>
          </Pressable>
        ))}
      </View>
      <Animated.View
        pointerEvents={open ? 'auto' : 'none'}
        style={[styles.sheet, { height: height * SHEET_SHARE, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [height * SHEET_SHARE, 0] }) }] }]}>
        <Text style={styles.title}>{open?.name}</Text>
        <Text style={styles.text}>Stand-in for the detail sheet. Tap empty map or Close to dismiss.</Text>
        <Pressable onPress={() => setSelected('')} style={styles.close}><Text style={styles.text}>Close</Text></Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  log: { position: 'absolute', top: 60, left: 8, right: 8, padding: 6, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.85)' },
  text: { fontSize: 11, color: '#111' },
  chips: { position: 'absolute', bottom: 130, left: 8, right: 8, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sheet: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 20, gap: 12, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: '#fff', elevation: 8 },
  title: { fontSize: 20, fontWeight: '600', color: '#111' },
  close: { alignSelf: 'flex-start', paddingHorizontal: 16, paddingVertical: 14, borderRadius: 14, backgroundColor: '#eee' },
  chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.9)' },
});
