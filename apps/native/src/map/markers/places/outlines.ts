import { outlineOf, type LonLat } from '@grnyte/shared/map/markers/hull'

type Outline = ReturnType<typeof outlineOf>

/** Sets of blocks remembered per area: a filter and its reset take turns. */
const SETS = 3

const known = new Map<string, { outline: Outline; spots: LonLat[] }[]>()

/** `outlineOf` for the area `id`, and the same object again while its blocks stay where they are: a large region has a
 *  thousand, and what is worked out from an outline is kept by its `hull`. */
export function keptOutline(id: number, spots: LonLat[], type: null | string, holdsAreas = false): Outline {
  const key = `${id}-${type}-${holdsAreas}`
  const kept = known.get(key) ?? []
  const match = kept.find((one) => sameSpots(one.spots, spots)) ?? {
    outline: outlineOf(spots, type, holdsAreas),
    spots,
  }
  known.set(key, [match, ...kept.filter((one) => one !== match)].slice(0, SETS))
  return match.outline
}

const sameSpots = (a: LonLat[], b: LonLat[]) =>
  a.length === b.length && a.every(([long, lat], i) => long === b[i][0] && lat === b[i][1])
