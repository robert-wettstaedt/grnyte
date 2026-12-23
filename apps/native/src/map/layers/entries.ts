import { mapLayerKey, type LonLatBounds, type MapLayer } from '@grnyte/shared/map/layers/stored'
import { m } from '../../paraglide/messages'

/** The keys of the two rows that are no region layer. */
export const OSM = 'osm'
export const MARKERS = 'markers'

/** A row of the layers sheet. */
export interface LayerEntry {
  inView: boolean
  /** What the switch acts on. Not the label: two layers may share a name. */
  key: string
  kind: 'markers' | 'osm' | 'region'
  label: string
}

/** What the map shows, with the zoom as the shared rules count it. */
export interface LayerView {
  bounds: LonLatBounds
  zoom: number
}

/** The rows for merged region layers. `inView` ignores the switches: a layer switched off is still listed by place. */
export const layerEntries = (layers: MapLayer[], view: LayerView | undefined): LayerEntry[] => [
  { inView: true, key: OSM, kind: 'osm', label: 'OpenStreetMap' },
  ...layers.map((layer): LayerEntry => ({
    inView: view == null || drawsIn(layer, view),
    key: mapLayerKey(layer),
    kind: 'region',
    label: layer.name,
  })),
  { inView: true, key: MARKERS, kind: 'markers', label: m.map_markers() },
]

function drawsIn({ bounds, minZoom }: MapLayer, view: LayerView): boolean {
  if (minZoom != null && view.zoom < minZoom) return false
  if (bounds == null) return true
  const [west, south, east, north] = view.bounds
  return bounds[0] <= east && bounds[2] >= west && bounds[1] <= north && bounds[3] >= south
}
