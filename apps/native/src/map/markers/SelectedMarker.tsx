import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import { markerZooms } from '@grnyte/shared/map/markers/tap'
import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native'
import { Platform } from 'react-native'
import { drawnRange, expression, noPadding, onZoom, solidRange } from './layout/bands'
import type { Place } from './places/places'

interface Props {
  again: object
  /** The layer this marker goes under. */
  beforeId: string
  place: Place
  ring: string
  /** Whether the name under the smaller marker is gone: until then the ring may not push it away. */
  settled: boolean
}

/** The open place's marker, above every other: larger, on a ring in the primary colour. */
export function SelectedMarker({ again, beforeId, place, ring, settled }: Props) {
  const zooms: Zooms = markerZooms(place, place.key)
  const data: GeoJSON.Feature = { geometry: { coordinates: place.at, type: 'Point' }, properties: {}, type: 'Feature' }
  return (
    <GeoJSONSource data={data} id="selected">
      <Layer
        beforeId={beforeId}
        id="selected-marker"
        layout={{ ...again, 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'icon-image': ring }}
        paint={{ 'icon-opacity': expression(onZoom(zooms, (z) => fade('marker', z, zooms))) }}
        type="symbol"
        {...drawnRange(zooms)}
      />
      {/* Its unseen copy, as for every marker: the ring is larger than the copy of the marker under it. */}
      {settled && (
        <Layer
          beforeId={beforeId}
          id="clear-selected"
          layout={{
            ...again,
            'icon-allow-overlap': true,
            'icon-image': ring,
            'icon-padding': expression(noPadding(Platform.OS)),
          }}
          paint={{ 'icon-opacity': 0 }}
          type="symbol"
          {...solidRange(zooms)}
        />
      )}
    </GeoJSONSource>
  )
}
