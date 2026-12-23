import { fingerprint } from '$lib/components/forms/seed/fingerprint'
import { formError, nameSchema, stringToNumberOptional } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { stringToIntOptional } from '@grnyte/shared/forms/fields'
import {
  isValidBounds,
  mapLayerKey,
  readMapLayers,
  sortedParams,
  storedMapLayerSchema,
  type LonLatBounds,
  type MapLayer,
} from '@grnyte/shared/map/layers/stored'
import { BBOX_PLACEHOLDER } from '@grnyte/shared/map/layers/tileUrl'
import { DEFAULT_TAGS } from './tagVocabulary'

/**
 * A region's `settings` jsonb blob. The column is untyped at the database, so this is parsed where
 * the row enters the app (see `toRegionMembership`) rather than trusted.
 */
export const regionSettingsSchema = z.object({
  mapLayers: z._default(z.array(storedMapLayerSchema), []),
  // `z.string()` and not `tagNameSchema`: re-validating on read would let one over-long tag fail
  // the whole blob and take the region's map layers with it. A factory because `DEFAULT_TAGS` is frozen.
  tags: z._default(z.array(z.string()), () => [...DEFAULT_TAGS]),
})

export type RegionSettings = z.infer<typeof regionSettingsSchema>

/** What a stored `settings` blob reads as, and whether each key survived the read whole. */
export interface StoredSettings {
  /** Every stored layer parsed. False when one was dropped or the blob is unreadable, so a screen
   *  must not write this key back: what it holds is short of what is stored. */
  layersComplete: boolean
  settings: RegionSettings
  /** The stored vocabulary parsed, on the same terms. */
  tagsComplete: boolean
}

/** A region with nothing configured: no layers, and the starting vocabulary a new region gets. */
export function emptyRegionSettings(): RegionSettings {
  return regionSettingsSchema.parse({})
}

/** A layer's page segment: short, and the same for as long as its address and parameters are. */
export function mapLayerSegment(layer: MapLayer): string {
  return fingerprint(mapLayerKey(layer))
}

/** A layer's canonical tuple: what two copies of one layer agree on after any round trip through the form. */
const layerTuple = (layer: MapLayer) => [
  layer.name,
  layer.type,
  layer.url,
  layer.attributions ?? null,
  layer.minZoom ?? null,
  layer.opacity ?? null,
  sortedParams(layer),
  // Keyed, so a lone cap never reads as a lone coverage.
  ...(layer.maxZoom == null ? [] : [layer.maxZoom]),
  ...(layer.bounds == null ? [] : [{ bounds: layer.bounds }]),
]

/** A stored list as canonical text: a key that changes whenever any layer does. */
export const mapLayersText = (layers: MapLayer[]) => JSON.stringify(layers.map(layerTuple))

/** Whether two layers are the same layer with the same values. */
export const sameLayer = (a: MapLayer, b: MapLayer) => mapLayersText([a]) === mapLayersText([b])

/**
 * Read a region's `settings` column. Total by construction: it runs in the auth hook and in a
 * `$derived` over every membership, so a throw is every request by every member failing.
 *
 * Per element, not per key, so one unrecognised overlay does not drop the other three. The
 * `*Complete` flags are for screens that write a key BACK: saving what was read deletes the rest.
 */
export function readRegionSettings(raw: unknown): StoredSettings {
  // Not an object (an array, a scalar): nothing round-trips. Reachable, because Postgres
  // `'[]'::jsonb || '{...}'::jsonb` appends rather than merges.
  if (raw != null && (typeof raw !== 'object' || Array.isArray(raw))) {
    // `[]` and not the defaults: `regionTags` is the allowlist a route write is checked against,
    // so fabricated tags would become storable on real routes.
    return { layersComplete: false, settings: unknownRegionSettings(), tagsComplete: false }
  }

  const blob = (raw ?? {}) as Record<string, unknown>
  const storedLayers = blob.mapLayers
  const { exact, layers: mapLayers } = readMapLayers(storedLayers)
  // Per element here too: one unusable entry used to replace the whole vocabulary with defaults.
  const storedTags = blob.tags
  const tagList = Array.isArray(storedTags) ? storedTags : []
  const readable = tagList.filter((tag) => typeof tag === 'string')

  return {
    layersComplete: storedLayers === undefined || exact,
    settings: {
      mapLayers,
      // Absent means nothing configured, so the defaults; unreadable means unknown, so nothing.
      // Copied, never the module array: one `push` downstream would rewrite it process-wide.
      tags: storedTags === undefined ? [...DEFAULT_TAGS] : Array.isArray(storedTags) ? readable : [],
    },
    tagsComplete: storedTags === undefined || (Array.isArray(storedTags) && readable.length === tagList.length),
  }
}

/** A region nothing is known about: no row yet, or an unreadable blob. Distinct from
 *  {@link emptyRegionSettings}: a save may overwrite "nothing configured", never "not known". */
export function unknownRegionSettings(): RegionSettings {
  return { mapLayers: [], tags: [] }
}

/**
 * Split a pasted request URL into the bare endpoint and its parameters. Null unless it is an
 * absolute http(s) URL carrying `LAYERS`.
 *
 * Parameter names are uppercased because OpenLayers reads `VERSION` and `LAYERS` off the record
 * verbatim and merges the rest over its own uppercase defaults.
 */
const parseWmsUrl = (input: string): null | { params: Record<string, string>; url: string } => {
  let parsed: URL

  try {
    parsed = new URL(input)
  } catch {
    return null
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return null
  }

  const params = Object.fromEntries([...parsed.searchParams].map(([key, value]) => [key.toUpperCase(), value]))

  if (params.LAYERS == null) {
    return null
  }

  return { params, url: parsed.origin + parsed.pathname }
}

const formatWmsUrl = (params: Record<string, string>, url: string): string => {
  const parsed = new URL(url)

  for (const [key, value] of Object.entries(params)) {
    parsed.searchParams.set(key, value)
  }

  return parsed.toString()
}

function parseLayerUrl(input: string) {
  if (input.includes(BBOX_PLACEHOLDER)) {
    // Verbatim, never through `URL`, which would percent-encode the braces and any JSON.
    return input.startsWith('https://') ? { type: 'template' as const, url: input } : null
  }

  const wms = parseWmsUrl(input)

  return wms == null ? null : { ...wms, type: 'wms' as const }
}

/** How a pasted URL and a stored endpoint convert into each other. Validating and splitting are
 *  one parse, so an unchecked string cannot reach the conversion. */
export const layerUrl = z.codec(
  z.string({ error: formError('form_required') }),
  z.discriminatedUnion('type', [
    z.object({ params: z.record(z.string(), z.string()), type: z.literal('wms'), url: z.string() }),
    z.object({ type: z.literal('template'), url: z.string() }),
  ]),
  {
    decode: (value, payload) => {
      // Trimmed: a pasted newline would make the same service key as a second overlay.
      const parsed = parseLayerUrl(value.trim())

      if (parsed == null) {
        payload.issues.push({
          code: 'custom',
          input: value,
          message: formError('form_wmsUrlInvalid', { placeholder: BBOX_PLACEHOLDER }),
        })
        return z.NEVER
      }

      return parsed
    },
    encode: (layer) => (layer.type === 'template' ? layer.url : formatWmsUrl(layer.params, layer.url)),
  },
)

const zoomField = z.pipe(
  stringToIntOptional,
  z.optional(
    z
      .int()
      .check(z.gte(0, { error: formError('form_numInvalid') }), z.lte(28, { error: formError('form_numInvalid') })),
  ),
)

/** The coverage as typed or filled in: `west,south,east,north`, empty for none. */
const boundsField = z.pipe(
  z.optional(z.string()),
  z.transform((value, payload): LonLatBounds | undefined => {
    const text = (value ?? '').trim()

    if (text === '') {
      return undefined
    }

    const parts = text.split(',').map((part) => part.trim())
    const numbers = parts.map(Number)

    // `Number`, not the decimal regex: a stored edge near 0 reads back as `1e-7`.
    if (parts.some((part) => part === '') || !isValidBounds(numbers)) {
      payload.issues.push({ code: 'custom', input: value, message: formError('form_boundsInvalid') })
      return z.NEVER
    }

    return numbers
  }),
)

/** One layer as the settings form submits it. Edited as a single pasted URL because remote-form
 *  field paths cannot express a record's dynamic keys. */
export const mapLayerSchema = z.pipe(
  z.object({
    // One credit per line, rather than a repeatable field inside a repeatable field.
    attributions: z.optional(z.string()),
    bounds: boundsField,
    maxZoom: zoomField,
    minZoom: zoomField,
    name: nameSchema,
    opacity: z.pipe(
      stringToNumberOptional,
      z.optional(
        z
          .number()
          .check(z.gte(0, { error: formError('form_numInvalid') }), z.lte(1, { error: formError('form_numInvalid') })),
      ),
    ),
    url: layerUrl,
  }),
  z.transform(({ attributions, bounds, maxZoom, minZoom, name, opacity, url }): MapLayer => {
    const credits = (attributions ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)

    return {
      attributions: credits.length === 0 ? null : credits,
      // Absent rather than null, so a layer without them stays readable by older tabs' strict parse.
      ...(bounds == null ? {} : { bounds }),
      ...(maxZoom == null ? {} : { maxZoom }),
      minZoom: minZoom ?? null,
      name,
      opacity: opacity ?? null,
      ...url,
    }
  }),
)

/** The inverse of {@link mapLayerSchema}, to seed the form from a stored layer. An absent value is
 *  the empty string, which is what the field codecs decode back to absent. */
export function toLayerForm(layer: MapLayer): z.input<typeof mapLayerSchema> {
  return {
    attributions: layer.attributions?.join('\n') ?? '',
    bounds: layer.bounds?.join(',') ?? '',
    maxZoom: layer.maxZoom == null ? '' : String(layer.maxZoom),
    minZoom: layer.minZoom == null ? '' : String(layer.minZoom),
    name: layer.name,
    opacity: layer.opacity == null ? '' : String(layer.opacity),
    url: layer.type === 'template' ? layer.url : formatWmsUrl(layer.params ?? {}, layer.url),
  }
}
