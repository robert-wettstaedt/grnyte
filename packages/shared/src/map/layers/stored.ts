import * as z from '#forms/zod'

/** `[west, south, east, north]` in degrees, the order MapLibre's raster `bounds` takes. */
export type LonLatBounds = [number, number, number, number]

/** Web Mercator's latitude limit; OpenLayers cannot project an extent past it. */
export const MAX_MERCATOR_LAT = 85.0511

/** One rule for the stored read, the form and a service's answer, so none can save what another drops. */
export function isValidBounds(value: readonly number[]): value is LonLatBounds {
  if (value.length !== 4 || !value.every(Number.isFinite)) {
    return false
  }

  const [west, south, east, north] = value

  return (
    west < east &&
    south < north &&
    west >= -180 &&
    east <= 180 &&
    south >= -MAX_MERCATOR_LAT &&
    north <= MAX_MERCATOR_LAT
  )
}

/**
 * An overlay as stored: a WMS endpoint plus the parameters that select the layer, or a `template`
 * address whose `{bbox-epsg-3857}` the map fills per tile (MapLibre reads that form as is).
 *
 * Two schemas over one shape: a loose parse decides what the map draws (an unknown key is dropped
 * and the layer still shows), a strict one decides only whether the editor may write it back.
 */
const sharedShape = {
  attributions: z.nullish(z.array(z.string())),
  // The map requests no tiles outside it. A bad value drops just this layer, like `maxZoom`.
  bounds: z.nullish(
    z.tuple([z.number(), z.number(), z.number(), z.number()]).check(z.refine((value) => isValidBounds(value))),
  ),
  // Past it the map enlarges the last tiles: some services return a placeholder beyond their data.
  // Whole and in range, or OL's grid throws building the map; a bad value drops just this layer.
  maxZoom: z.nullish(z.int().check(z.gte(0), z.lte(28))),
  minZoom: z.nullish(z.number()),
  name: z.string(),
  opacity: z.nullish(z.number()),
  url: z.string(),
}
const wmsShape = { ...sharedShape, params: z.nullish(z.record(z.string(), z.string())), type: z.literal('wms') }
const templateShape = { ...sharedShape, type: z.literal('template') }

/** Reading, which is deliberately forgiving: an unknown key is dropped and the layer still draws. */
export const storedMapLayerSchema = z.discriminatedUnion('type', [z.object(wmsShape), z.object(templateShape)])

/** The same shape, but rejecting a layer carrying anything else. Only ever used to answer whether
 *  a layer can be written BACK, never to decide what the map draws. */
const exactMapLayerSchema = z.discriminatedUnion('type', [z.strictObject(wmsShape), z.strictObject(templateShape)])

export type MapLayer = z.infer<typeof storedMapLayerSchema>

/**
 * What makes two stored overlays the same one: the endpoint plus the parameters that select the
 * layer. One endpoint commonly serves several layers through `LAYERS`, so the URL alone would hide
 * one of them.
 *
 * Deliberately not `fingerprint`: this is a grouping key, never stored and never posted, so it
 * carries none of that function's forever-compatibility duty. Its hash names a layer's admin page.
 */
export function mapLayerKey(layer: MapLayer): string {
  return JSON.stringify([layer.url, sortedParams(layer) ?? []])
}

/**
 * Layers from every region the user belongs to, with an overlay stored in more than one region
 * collapsed into one. Drawing it twice means double the tile requests and a compounded opacity.
 *
 * Merged most-permissive, so nobody loses visibility they had in a region on its own, except the
 * zoom cap, which takes the strictest (see `mergedCap`). Order is each group's FIRST occurrence: a
 * member of two regions then sees the earlier region's stacking unchanged.
 */
export function mergeMapLayers(layers: MapLayer[]): MapLayer[] {
  const groups = new Map<string, MapLayer[]>()

  for (const layer of layers) {
    const key = mapLayerKey(layer)
    const group = groups.get(key)

    if (group == null) {
      groups.set(key, [layer])
    } else {
      group.push(layer)
    }
  }

  return [...groups.values()].map(mergeLayerGroup)
}

/**
 * A region's stored `mapLayers`, read layer by layer, so one the map cannot draw does not drop the others.
 * `exact` is whether every layer came through whole: a screen may write the list back only then.
 */
export function readMapLayers(stored: unknown): { exact: boolean; layers: MapLayer[] } {
  const list: unknown[] = Array.isArray(stored) ? stored : []
  return {
    exact: Array.isArray(stored) && list.every((layer) => exactMapLayerSchema.safeParse(layer).success),
    layers: list.flatMap((layer) => {
      const parsed = storedMapLayerSchema.safeParse(layer)
      return parsed.success ? [parsed.data] : []
    }),
  }
}

/** A WMS layer's params in key order, or null when it has none (templates never do). Plain
 *  comparison, not `localeCompare`, for the reason `fingerprint` gives. */
export function sortedParams(layer: MapLayer): [string, string][] | null {
  const params = layer.type === 'wms' ? layer.params : null

  return params == null ? null : Object.entries(params).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
}

export function unionBounds(boxes: LonLatBounds[]): LonLatBounds {
  return [
    Math.min(...boxes.map((box) => box[0])),
    Math.min(...boxes.map((box) => box[1])),
    Math.max(...boxes.map((box) => box[2])),
    Math.max(...boxes.map((box) => box[3])),
  ]
}

/** A credit only one of the duplicates carries still has to show: over-crediting is the safe
 *  direction for a licence. */
function mergedAttributions(group: MapLayer[]): null | string[] {
  const credits = [...new Set(group.flatMap((layer) => layer.attributions ?? []))]

  return credits.length === 0 ? null : credits
}

/** Absent reaches OpenLayers as `undefined`: no zoom floor, full opacity. So it is the most
 *  permissive value and wins outright rather than sorting as a number. */
function mergedBound(values: (null | number | undefined)[], pick: (...numbers: number[]) => number): null | number {
  const set = values.filter((value) => value != null)

  return set.length === values.length ? pick(...set) : null
}

/** The rectangle around every duplicate's coverage, or none when any has none: a missing coverage
 *  means everywhere. Always sets the key, so the first duplicate's spread rectangle cannot survive. */
function mergedBounds(group: MapLayer[]): { bounds: LonLatBounds | undefined } {
  const all = group.flatMap((layer) => (layer.bounds == null ? [] : [layer.bounds]))

  if (all.length !== group.length) {
    return { bounds: undefined }
  }

  return { bounds: unionBounds(all) }
}

/** The lowest cap any region set: a cap hides only a service's placeholder, never data, so the
 *  strictest one costs sharpness at worst. Absent when none did, like an uncapped stored layer. */
function mergedCap(group: MapLayer[]): { maxZoom?: number } {
  const caps = group.flatMap((layer) => (layer.maxZoom == null ? [] : [layer.maxZoom]))

  return caps.length === 0 ? {} : { maxZoom: Math.min(...caps) }
}

/** Compared trimmed and case-insensitively, because admins type these by hand and a stray capital
 *  would otherwise read as a second layer. The first region's spelling is the one kept. */
function mergedName(group: MapLayer[]): string {
  const names: string[] = []
  const seen = new Set<string>()

  for (const { name } of group) {
    const normalized = name.trim().toLowerCase()

    if (!seen.has(normalized)) {
      seen.add(normalized)
      names.push(name)
    }
  }

  return names.join(' / ')
}

function mergeLayerGroup(group: MapLayer[]): MapLayer {
  const [first] = group

  if (group.length === 1) {
    return first
  }

  return {
    ...first,
    attributions: mergedAttributions(group),
    ...mergedBounds(group),
    ...mergedCap(group),
    minZoom: mergedBound(
      group.map((layer) => layer.minZoom),
      Math.min,
    ),
    name: mergedName(group),
    opacity: mergedBound(
      group.map((layer) => layer.opacity),
      Math.max,
    ),
  }
}
