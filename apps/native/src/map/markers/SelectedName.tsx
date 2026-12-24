import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import type { MapTheme } from '@grnyte/shared/map/markers/look'
import { markerZooms } from '@grnyte/shared/map/markers/tap'
import { GeoJSONSource, Layer } from '@maplibre/maplibre-react-native'
import { ink, selectedNameId, text } from './layers/nameLayers'
import { POSITION_LAYER } from './layers/stack'
import { expression, onZoom, solidRange, toNative } from './layout/bands'
import { NAME_SIZE } from './layout/features'
import { LEAD } from './layout/nameLook'
import { footAt, nameStart, openLook, pointAt, type NameLook } from './layout/names'
import type { Place } from './places/places'

const MAX_NAME_ZOOM = 22

interface Props {
  look: NameLook
  place: Place
  /** Whether the name it replaced is gone: until then that one may not give way to it, or neither would show. */
  settled: boolean
  theme: MapTheme
}

/** The open place's name, above every other, shown as long as the place is drawn. */
export function SelectedName({ look, place, settled, theme }: Props) {
  const zooms: Zooms = markerZooms(place, place.key)
  const size = NAME_SIZE[place.kind]
  // The name hangs from the foot of the outline, which stays in place between the whole zooms a start is laid out for.
  const foot = footAt(place)
  const open = openLook(place, look)
  const starts = Array.from({ length: MAX_NAME_ZOOM + 1 }, (_, at) => {
    const drop = pointAt(foot, at)[1] - pointAt(place.at, at)[1]
    return (nameStart(place, at, 'below', open) - drop) / size + LEAD
  })
  const data: GeoJSON.Feature = {
    geometry: { coordinates: foot, type: 'Point' },
    properties: { key: place.key, name: place.name },
    type: 'Feature',
  }
  return (
    <GeoJSONSource data={data} id={`selected-foot-${place.key}`}>
      <Layer
        beforeId={POSITION_LAYER}
        id={selectedNameId(place.key)}
        layout={{
          ...text,
          'text-allow-overlap': true,
          'text-anchor': 'top',
          'text-ignore-placement': !settled,
          'text-radial-offset': expression([
            'step',
            ['zoom'],
            starts[0],
            ...starts.slice(1).flatMap((start, i) => [toNative(i + 1), start]),
          ]),
          'text-size': size,
        }}
        minzoom={solidRange(zooms).minzoom}
        paint={ink(
          theme,
          onZoom(zooms, (z) => fade('label', z, zooms)),
        )}
        type="symbol"
      />
    </GeoJSONSource>
  )
}
