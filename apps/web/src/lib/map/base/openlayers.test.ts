import { decodePath, encodePath } from '@grnyte/shared/geo/polyline'
import { bboxTileUrl, layerTemplate } from '@grnyte/shared/map/layers/tileUrl'
import Polyline from 'ol/format/Polyline'
import { LineString } from 'ol/geom'
import { fromLonLat, get as getProjection } from 'ol/proj.js'
import TileWMS from 'ol/source/TileWMS.js'
import { describe, expect, it } from 'vitest'

// OpenLayers wrote every path stored before the shared codec, and `TileWMS` asked for every WMS tile
// before the shared address builder, so it is the reference for both.

type Path = [number, number][]

const format = new Polyline({ geometryLayout: 'XY' })

const olEncode = (path: Path) =>
  format.writeGeometry(new LineString(path.map(([lat, long]) => fromLonLat([long, lat]))), {
    dataProjection: 'EPSG:4326',
    featureProjection: 'EPSG:3857',
  })

const olDecode = (encoded: string) =>
  (format.readGeometry(encoded) as LineString).getCoordinates().map(([long, lat]) => [lat, long])

/** Seeded (mulberry32), so a failure repeats. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Paths of 2 to 12 points anywhere on the map; every second one sits on the codec's rounding boundary. */
function randomPaths(count: number): Path[] {
  const next = random(1261)
  return Array.from({ length: count }, (_, i) =>
    Array.from({ length: 2 + Math.floor(next() * 11) }, (): [number, number] => {
      const point: [number, number] = [next() * 170 - 85, next() * 360 - 180]
      return i % 2 === 0 ? point : [Math.floor(point[0] * 1e5) / 1e5 + 5e-6, Math.floor(point[1] * 1e5) / 1e5 + 5e-6]
    }),
  )
}

describe('the path codec against OpenLayers', () => {
  it('writes the same text for random paths, half of them on a rounding boundary', () => {
    const paths = randomPaths(2000)
    expect(paths.map(encodePath)).toEqual(paths.map(olEncode))
  })

  it('writes the same text above the latitude where the square map ends', () => {
    const path: Path = [
      [86, 10],
      [-89.9, -170],
      [90, 0],
    ]
    expect(encodePath(path)).toBe(olEncode(path))
  })

  it.each([
    ['a whole path', '_p~iF~ps|U_ulLnnqC_mqNvxq`@'],
    ['nothing', ''],
    ['a path cut in the middle of a point', '_p~iF~ps|U_ulL'],
    ['a value that never ends', '_p~iF~ps|U~~~~~~~~~~~~~~~~'],
    ['an over-long value', '_p~iF~ps|U~~~~~~~~~~~~~~~~??'],
    ['junk', 'not a path \0 é€'],
  ])('reads %s the same', (_, encoded) => {
    expect(decodePath(encoded)).toEqual(olDecode(encoded))
  })
})

/** An address as its endpoint, its decoded parameters in order without the box's value, and the box as numbers. */
function parse(address: string) {
  const [endpoint, query] = address.split('?')
  const params = query.split('&').map((param) => param.split('=').map(decodeURIComponent))
  const box = params
    .findLast(([key]) => key === 'BBOX')![1]
    .split(',')
    .map(Number)
  return { box, endpoint, params: params.map(([key, value]) => (key === 'BBOX' ? [key] : [key, value])) }
}

describe('a WMS tile address against TileWMS', () => {
  const tiles = [
    [0, 0, 0],
    [5, 4, 24],
    [16, 34567, 22109],
  ]

  it.each<[string, string, Record<string, string>]>([
    ['the defaults', 'https://x.test/wms', { LAYERS: 'dop' }],
    ['version 1.1.1', 'https://x.test/wms', { LAYERS: 'dop', VERSION: '1.1.1' }],
    [
      'parameters the tile decides',
      'https://x.test/wms',
      { BBOX: '1,2,3,4', CRS: 'EPSG:25832', HEIGHT: '900', LAYERS: 'dop', REQUEST: 'GetFeatureInfo', WIDTH: '900' },
    ],
    ['a value with a space and a comma', 'https://x.test/wms', { LAYERS: 'dop, relief & more' }],
    ['an endpoint with a query', 'https://x.test/wms?map=a', { LAYERS: 'dop' }],
  ])('asks for the same tile with %s', (_, url, params) => {
    const source = new TileWMS({ params, url })
    const template = layerTemplate({ params, type: 'wms', url })

    for (const [z, x, y] of tiles) {
      const reference = source.tileUrlFunction([z, x, y], 1, getProjection('EPSG:3857')!)!
      const { box, ...rest } = parse(reference)
      // Both sum a tile's edges in another order, so the last digits differ, far below a millimetre.
      expect(parse(bboxTileUrl(template, z, x, y))).toEqual({
        ...rest,
        box: box.map((edge) => expect.closeTo(edge, 6)),
      })
    }
  })
})
