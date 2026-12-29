import { rowId } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { fileIdSchema } from '$lib/entities/guidebook/file/model/dto'
import { convertPathToPoints, type TopoPoint } from '@grnyte/shared/topo/path'

export interface TopoLine {
  gradeFk: number | undefined
  /** `topo_routes` row id. */
  id: number
  name: string
  /** The stored path text as synced, which a save's `was` carries back. */
  path: string
  points: TopoPoint[]
  routeId: number
  topType: 'top' | 'topout'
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
  was: z.string(),
})

const topoLineSchema = z.object({
  // `M x,y L x,y … Z`, and nothing else. The feed encodes a set of these into one string
  // and slices it back apart on the separators, so a path holding one would re-slice the
  // entry it sits in; `convertPathToPoints` reads no other notation either.
  path: z.string().check(
    z.regex(/^[mlz0-9.,\- ]*$/i, 'Unsupported path notation'),
    // The apps' own reader, so that no line is stored that they leave out.
    z.refine((path) => path.trim() === '' || convertPathToPoints(path).length > 0, 'Unreadable path'),
  ),
  // Not `topoRouteTopTypeEnum`: a value import from the drizzle schema would ship it to the client.
  topType: z.enum(['top', 'topout'] satisfies TopoLine['topType'][]),
})

export const saveTopoLinesSchema = z.object({
  /** One per route the editor drew, redrew or erased; `line` null erases. `was` is the stored line the editor
   *  captured (null: none), only compared, so its path skips the notation check. */
  changes: z.array(
    z.object({
      line: z.nullable(topoLineSchema),
      /** By uuid from a device, so a line keeps its key once a route made offline uploads. */
      routeFk: rowId,
      was: z.nullable(z.object({ path: z.string(), topType: topoLineSchema.shape.topType })),
    }),
  ),
  topoId: z.number(),
})
