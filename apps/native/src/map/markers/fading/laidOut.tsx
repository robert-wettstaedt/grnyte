import { over } from '../layers/stack'
import { StillLayer } from '../layers/StillLayer'
import { filterOf } from '../layout/bands'
import type { Fading } from './stages'

const SOURCES = ['hulls', 'points'] as const
const probeId = (source: string) => `probe-${source}`
const WORLD = [
  [-180, -85],
  [180, -85],
  [180, 85],
  [-180, 85],
  [-180, -85],
]

/** What the map draws right now of the features a filter lets through, in `layers`. Nothing without a map. */
export type Query = (asked: { filter: ReturnType<typeof filterOf>; layers: string[] }) => Promise<Drawn[]> | undefined

interface Drawn {
  properties?: null | { of?: unknown }
}

/** `features` with the probe of `set`: a shape over the whole world that the map draws unseen, so any tile laid out
 *  with this data answers for it, wherever the map looks. */
export const withProbe = (
  { features, type }: GeoJSON.FeatureCollection,
  source: (typeof SOURCES)[number],
  set: number,
): GeoJSON.FeatureCollection => ({
  features: [
    ...features,
    { geometry: { coordinates: [WORLD], type: 'Polygon' }, properties: { of: source, probe: set }, type: 'Feature' },
  ],
  type,
})

/** Draws the probe of its source. A fill: MapLibre leaves a symbol layer at opacity 0 out of its answers. */
export const probeLayer = (source: (typeof SOURCES)[number]) => (
  <StillLayer
    beforeId={over('tint', 'area')}
    filter={['has', 'probe']}
    id={probeId(source)}
    key={probeId(source)}
    paint={{ 'fill-opacity': 0 }}
    type="fill"
  />
)

/** Whether the map draws a tile of each source that was laid out with the data of this set. */
export async function isLaidOut({ set }: Pick<Fading, 'set'>, drawn: Query) {
  const found = await drawn({ filter: filterOf(['==', ['get', 'probe'], set]), layers: SOURCES.map(probeId) })
  return found == null || SOURCES.every((source) => found.some(({ properties }) => properties?.of === source))
}
