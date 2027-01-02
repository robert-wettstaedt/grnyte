import { rowId } from '#forms/fields'
import * as z from '#forms/zod'
import { convertPathToPoints } from '#topo/path'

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
    z.refine((path) => path === '' || convertPathToPoints(path).length > 0, 'Unreadable path'),
  ),
  // The values of the `topo_routes.top_type` column.
  topType: z.enum(['top', 'topout']),
})

/** Where a line ends: at the top hold or over the top of the block. */
export type TopType = z.infer<typeof topoLineSchema>['topType']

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
