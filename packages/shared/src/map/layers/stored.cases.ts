import type { MapLayer } from '#map/layers/stored'

export const FULL = {
  attributions: ['Data: Survey Office', 'Imagery: Region'],
  minZoom: 12,
  name: 'Topographic',
  opacity: 0.5,
  params: { FORMAT: 'image/png', LAYERS: 'topo' },
  type: 'wms',
  url: 'https://wms.example.com/service',
} satisfies MapLayer

export const TEMPLATE_URL =
  'https://gis.example.com/arcgis/rest/services/Relief/MapServer/export?bbox={bbox-epsg-3857}&bboxSR=3857&f=image'

export const TEMPLATE = {
  attributions: ['Relief: State Office'],
  minZoom: 14,
  name: 'Relief',
  opacity: 0.7,
  type: 'template',
  url: TEMPLATE_URL,
} satisfies MapLayer

export const BARE = {
  attributions: null,
  minZoom: null,
  name: 'Bare layer',
  opacity: null,
  params: { LAYERS: 'topo' },
  type: 'wms',
  url: 'https://wms.example.com/service',
} satisfies MapLayer
