import type { Zooms } from '@grnyte/shared/map/markers/fade'
import { HULL_ORDER, LABEL_PRIORITY, MARKER_ORDER, type MarkerKind } from '@grnyte/shared/map/markers/look'
import { labelZooms, markerRadius, markerZooms } from '@grnyte/shared/map/markers/tap'
import type { Place } from '../places/places'
import { bandOf } from './bands'
import { nameStart, sureZoom, type NameLook } from './names'

export type Scheme = 'dark' | 'light'

/** Points. An area's name may be larger than a block's. */
export const NAME_SIZE: Record<MarkerKind, number> = { area: 13, block: 12, parking: 12, sector: 12 }

/** The image a marker draws. Everything that changes the picture is in the name: MapLibre keeps the first image
 *  registered under one. */
export function imageOf({ count, grades, kind, text }: Place, scheme: Scheme): string {
  if (kind === 'parking') return `parking-${scheme}`
  if (kind === 'block') return `block-${scheme}-${text}`
  return `${kind}-${scheme}-${count}-${[...grades].map(([grade, n]) => `${grade}x${n}`).join('_')}`
}

/** A block without room for its marker is a dot from block zoom until its room zoom. */
const dotZooms = ({ kind, room = 0, zooms }: Place): undefined | Zooms =>
  kind === 'block' && room > zooms.fullFrom ? { fullFrom: zooms.fullFrom, handover: room } : undefined

/** The whole zooms where a name sits below its marker: from full view until the name always shows. */
const belowZooms = ({ zooms }: Place): number[] => {
  const until = sureZoom(zooms) ?? zooms.fullFrom
  return Array.from({ length: Math.max(0, until - zooms.fullFrom) }, (_, i) => zooms.fullFrom + i)
}

/** Every marker's point, with what each layer filters and reads. No property name holds a dot: iOS reads none there. */
export function pointFeatures(places: Place[], look: NameLook & { scheme: Scheme }): GeoJSON.FeatureCollection {
  return {
    features: places.map((place) => {
      const beside = markerRadius(place) + look.gap
      const starts = belowZooms(place)
        .map((zoom) => [zoom, nameStart(place, zoom, 'below', look)])
        .filter(([, start]) => start !== beside)
        .map(([zoom, start]) => [`n${zoom}`, start / NAME_SIZE[place.kind]])
      const dot = dotZooms(place)
      return {
        geometry: { coordinates: place.at, type: 'Point' },
        properties: {
          ...Object.fromEntries(starts),
          ...(dot && { dot: bandOf(dot) }),
          image: imageOf(place, look.scheme),
          key: place.key,
          label: shownBand(place, labelZooms(place)),
          marker: shownBand(place, markerZooms(place)),
          name: place.name,
          ...(place.kind === 'block' && { preview: bandOf(place.zooms) }),
          // MapLibre places the lowest first: within a kind the one with more routes keeps its name.
          sort: -place.count,
        },
        type: 'Feature',
      }
    }),
    type: 'FeatureCollection',
  }
}

/** Markers and names have no preview, so it sets no band apart. */
const shownBand = ({ kind }: Place, { fullFrom, handover }: Zooms) => `${kind}_${bandOf({ fullFrom, handover })}`

const hullBand = ({ lone, zooms }: Place) => bandOf(zooms) + (lone ? '_lone' : '')

/** The layers a set of places needs, each list bottom to top. */
export interface LayerPlan {
  dots: Band[]
  hulls: (Band & { kind: MarkerKind; lone: boolean })[]
  /** `below` are the whole zooms where the name sits below its marker. */
  labels: (Band & { below: number[]; kind: MarkerKind })[]
  markers: (Band & { kind: MarkerKind })[]
  previews: Band[]
  /** The zooms that have names which always show. */
  sure: number[]
}

interface Band {
  band: string
  zooms: Zooms
}

/** The outline of every area and sector. */
export function hullFeatures(places: Place[]): GeoJSON.FeatureCollection {
  return {
    features: places
      .filter((place) => place.hull != null)
      .map((place) => ({
        geometry: { coordinates: [place.hull!], type: 'Polygon' },
        properties: { band: hullBand(place), key: place.key, kind: place.kind },
        type: 'Feature',
      })),
    type: 'FeatureCollection',
  }
}

export function layerPlan(places: Place[]): LayerPlan {
  const shapes = places.filter((place) => place.hull != null)
  const dots = places.map(dotZooms).filter((zooms) => zooms != null)
  const previews = places.filter(({ kind }) => kind === 'block').map(({ zooms }) => zooms)
  const plain = (all: Zooms[]) =>
    distinct(
      all.map((zooms) => ({ band: bandOf(zooms), zooms })),
      [],
      () => 'block',
    )
  return {
    dots: plain(dots),
    hulls: distinct(
      shapes.map((place) => ({
        band: hullBand(place),
        kind: place.kind,
        lone: place.lone === true,
        zooms: place.zooms,
      })),
      HULL_ORDER,
      ({ kind }) => kind,
    ),
    labels: distinct(
      places.map((place) => {
        const zooms = labelZooms(place)
        return { band: shownBand(place, zooms), below: belowZooms(place), kind: place.kind, zooms }
      }),
      LABEL_PRIORITY,
      ({ kind }) => kind,
    ),
    markers: distinct(
      places.map((place) => {
        const zooms = markerZooms(place)
        return { band: shownBand(place, zooms), kind: place.kind, zooms }
      }),
      MARKER_ORDER,
      ({ kind }) => kind,
    ),
    previews: plain(previews),
    sure: [...new Set(shapes.map(({ zooms }) => sureZoom(zooms)).filter((zoom) => zoom != null))].sort((a, b) => a - b),
  }
}

function distinct<T extends Band>(all: T[], order: MarkerKind[], kindOf: (one: T) => MarkerKind): T[] {
  const first = new Map(all.map((one) => [one.band, one]))
  // Highest in `order` last, so on top; within a kind the one that shows later.
  return [...first.values()].sort(
    (a, b) => order.indexOf(kindOf(b)) - order.indexOf(kindOf(a)) || a.zooms.fullFrom - b.zooms.fullFrom,
  )
}

/** The ids of the layers that draw names, for asking the map which name lies under a finger. */
export const nameLayers = (plan: LayerPlan): string[] => [
  ...plan.labels.flatMap(({ band, below }) => [...(below.length > 0 ? [`name-${band}-below`] : []), `name-${band}`]),
  ...plan.sure.map((zoom) => `sure-${zoom}`),
  'selected-name',
]
