import { fileIdSchema } from '$lib/entities/file/dto'
import { rowId } from '$lib/forms/schemas'
import * as z from '$lib/forms/zod'

export interface TopoLine {
  gradeFk: number | undefined
  /** `topo_routes` row id. */
  id: number
  name: string
  /** The stored path text as synced, which a save's `was` hashes (design D2). */
  path: string
  points: TopoPoint[]
  routeId: number
  topType: 'top' | 'topout'
}

/** One parsed point of a topo line, in its stored coordinate space (0–1 fractions or legacy pixels). */
export interface TopoPoint {
  id: string
  type: 'middle' | 'start' | 'top'
  x: number
  y: number
}

export interface TopoView {
  /** Who uploaded the photo. */
  createdBy?: number
  /** `topos` row id. */
  id: number
  /** Stored EXIF-oriented pixel height; see {@link TopoView.imageWidth}. */
  imageHeight?: number
  /** `files.path` for the topo image, fed to the `Image` component. */
  imagePath: string
  /** Stored EXIF-oriented pixel width of the topo image: lets the viewer size its
   *  box and overlay before the photo loads. Missing for files not yet backfilled. */
  imageWidth?: number
  lines: TopoLine[]
  /** The device changed its lines and the server's copy has not replaced them yet (PowerSync build). */
  pending?: boolean
}

export const createTopoSchema = z.object({ blockId: z.number(), fileId: fileIdSchema })

export const replaceTopoImageSchema = z.object({ fileId: fileIdSchema, topoId: z.number() })

export const reorderToposSchema = z.object({
  blockId: rowId,
  orderedIds: z.array(z.number()),
  /** `orderFingerprint` of the topo ids in the stored order before the drop: refused when it changed since. */
  was: z.optional(z.string()),
})

const topoLineSchema = z.object({
  // `M x,y L x,y … Z`, and nothing else. The feed encodes a set of these into one string
  // and slices it back apart on the separators, so a path holding one would re-slice the
  // entry it sits in; `convertPathToPoints` reads no other notation either.
  path: z.string().check(z.regex(/^[mlz0-9.,\- ]*$/i, 'Unsupported path notation')),
  /** By uuid from a device, so a line keeps its key once a route made offline uploads. */
  routeFk: rowId,
  // Not `topoRouteTopTypeEnum`: a value import from the drizzle schema would ship it to the client.
  topType: z.enum(['top', 'topout'] satisfies TopoLine['topType'][]),
})

export const saveTopoLinesSchema = z.object({
  /** Fingerprint of the lines the editor loaded. Defaulted, not optional: '' never equals a
   *  real fingerprint, so a client that sends none is refused. */
  known: z._default(z.optional(z.string()), ''),
  lines: z.array(topoLineSchema),
  topoId: z.number(),
  /** Route ids whose line this save drew or erased, for a restore after a refusal; the write ignores it. */
  touched: z.optional(z.array(rowId)),
  /** `topoLinesWasFingerprint` of the lines the editor loaded; replaces `known` when present (design D2). */
  was: z.optional(z.string()),
  /** Each touched route's stored path when the editor captured it, null where it had none: names a refusal's lines. */
  wasLines: z.optional(z.record(z.string(), z.nullable(z.string()))),
})
