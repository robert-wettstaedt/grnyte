import { HALF_SIZE } from '#geo/mercator'

/** Where a request's box goes, in EPSG:3857 metres. MapLibre fills the same placeholder itself. */
export const BBOX_PLACEHOLDER = '{bbox-epsg-3857}'

/** The part of a stored region layer its address comes from. */
export interface AddressedLayer {
  params?: null | Record<string, string>
  type: 'template' | 'wms'
  url: string
}

/** The address of one 256 px tile. */
export function bboxTileUrl(template: string, z: number, x: number, y: number): string {
  const size = (2 * HALF_SIZE) / 2 ** z
  const minX = -HALF_SIZE + x * size
  const maxY = HALF_SIZE - y * size

  return fillBbox(template, `${minX},${maxY - size},${minX + size},${maxY}`)
}

export function fillBbox(template: string, box: string): string {
  return template.replaceAll(BBOX_PLACEHOLDER, box)
}

/** A layer's address, ready to request once its box is filled in. */
export function layerTemplate({ params, type, url }: AddressedLayer): string {
  return type === 'template'
    ? url.split(BBOX_PLACEHOLDER).map(encodeRaw).join(BBOX_PLACEHOLDER)
    : wmsTemplate(url, params)
}

/** Browsers send `{"…"}` in a query as it is, and ArcGIS answers 400; `%XX` stays as it is. */
const encodeRaw = (text: string) => text.replace(/[\s"<>\\^`{|}]/g, (char) => encodeURIComponent(char))

/** A GetMap request as OpenLayers' `TileWMS` writes it: stored parameters win, except over the box and the size. */
function wmsTemplate(url: string, stored: null | Record<string, string> | undefined): string {
  const params: Record<string, string> = {
    REQUEST: 'GetMap',
    SERVICE: 'WMS',
    VERSION: '1.3.0',
    // eslint-disable-next-line perfectionist/sort-objects -- the order OpenLayers sends them in
    FORMAT: 'image/png',
    STYLES: '',
    TRANSPARENT: 'TRUE',
    ...stored,
  }
  params.WIDTH = '256'
  params.HEIGHT = '256'
  params[params.VERSION.startsWith('1.3') ? 'CRS' : 'SRS'] = 'EPSG:3857'
  params.BBOX = BBOX_PLACEHOLDER

  const query = Object.entries(params).map(([key, value]) =>
    key === 'BBOX' ? `${key}=${value}` : `${key}=${encodeURIComponent(value)}`,
  )
  // `TileWMS` spreads tiles over a host range such as `{a-c}`; one of its hosts answers for all of them.
  const endpoint = url.replace(/\{(?:([a-z])-[a-z]|(\d+)-\d+)\}/, '$1$2').replace(/[?&]$/, '')

  return endpoint + (endpoint.includes('?') ? '&' : '?') + query.join('&')
}
