import type { LatLng } from '@grnyte/shared/map/camera'
import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native'
import { useTheme } from '../../theme/useTheme'
import { POSITION_LAYER } from '../markers/layers/stack'
import { filterOf } from '../markers/layout/bands'

/** A path that is being drawn on a map, in the pin's colors: its line, and a dot per point, the first one larger. */
export function PathLayers({ points }: { points: readonly LatLng[] }) {
  const { onTint, tint } = useTheme()
  const line = points.map(([lat, long]) => [long, lat])
  const lines = filterOf(['==', ['geometry-type'], 'LineString'])
  const data: GeoJSON.FeatureCollection = {
    features: [
      ...(line.length > 1
        ? [{ geometry: { coordinates: line, type: 'LineString' as const }, properties: {}, type: 'Feature' as const }]
        : []),
      ...line.map((coordinates, at) => ({
        geometry: { coordinates, type: 'Point' as const },
        properties: { first: at === 0 },
        type: 'Feature' as const,
      })),
    ],
    type: 'FeatureCollection',
  }
  return (
    <GeoJSONSource data={data} id="drawn-path">
      <Layer
        beforeId={POSITION_LAYER}
        filter={lines}
        id="drawn-path-edge"
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': onTint, 'line-width': 7 }}
        type="line"
      />
      <Layer
        beforeId={POSITION_LAYER}
        filter={lines}
        id="drawn-path-line"
        layout={{ 'line-cap': 'round', 'line-join': 'round' }}
        paint={{ 'line-color': tint, 'line-width': 4 }}
        type="line"
      />
      <Layer
        beforeId={POSITION_LAYER}
        filter={filterOf(['==', ['geometry-type'], 'Point'])}
        id="drawn-path-points"
        paint={{
          'circle-color': tint,
          'circle-radius': ['case', ['get', 'first'], 7, 5],
          'circle-stroke-color': onTint,
          'circle-stroke-width': 2,
        }}
        type="circle"
      />
    </GeoJSONSource>
  )
}
