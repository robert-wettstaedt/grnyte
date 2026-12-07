import { areas, blocks } from '$lib/db/schema'
import { formError } from '$lib/forms/schemas'
import type * as z from '$lib/forms/zod'
import type { Context } from '$lib/remote/authed.server'
import { requireRow } from '$lib/remote/require.server'
import { and, asc, eq, isNull, type SQL } from 'drizzle-orm'
import { insertEvent, writeChanges } from '../event/event.server'
import type { reorderBlocksSchema } from './dto'
import { BLOCK_ORDER_METADATA } from './order'
import { canEditBlock } from './permissions'

/**
 * The server half of the block ordering rule; `order.ts` says why the tie-break is `id`.
 *
 * Deliberately NOT named `inAreaOrder` to match its twin: nothing stops a `.svelte` file importing
 * this (no lint rule covers a `.server.ts` suffix), and two exports under one name would put
 * drizzle in the client bundle on one wrong autocomplete.
 */
export function inAreaOrderSql(table: Pick<typeof blocks, 'id' | 'order'>): SQL[] {
  return [asc(table.order), asc(table.id)]
}

export const liveIdsIn = async (db: Pick<Context['db'], 'select'>, areaId: number) =>
  (
    await db
      .select({ id: blocks.id })
      .from(blocks)
      .where(and(eq(blocks.areaFk, areaId), isNull(blocks.deletedAt)))
      .orderBy(...inAreaOrderSql(blocks))
  ).map((row) => row.id)

/** Give these blocks the slots 0..n-1 in the order given; the caller decides the order. */
export async function renumberArea(db: Pick<Context['db'], 'update'>, orderedIds: readonly number[]) {
  // One UPDATE per block, fine at this size; a single CASE update is the upgrade for hundreds.
  let order = 0
  for (const id of orderedIds) {
    await db.update(blocks).set({ order }).where(eq(blocks.id, id))
    order += 1
  }
}

/** Persist a new block order for an area. `orderedIds` is what the client could see, top to
 *  bottom, and deliberately not all of them: submitted ids take the slots those blocks already
 *  held, everything absent keeps its own. Foreign and stale ids are dropped. */
export async function reorderBlocksRow(
  { areaId, orderedIds }: z.output<typeof reorderBlocksSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
) {
  const area = await requireRow(
    () => db.query.areas.findFirst({ where: and(eq(areas.id, areaId), isNull(areas.deletedAt)) }),
    (row) => canEditBlock(userRegions, row),
    formError('areas_notFound'),
  )

  // The same rule the client reads blocks by (`./order`), so the slots match what was seen.
  const before = await liveIdsIn(db, areaId)
  const belongsToArea = new Set(before)

  // The whole area, not only what was sent: numbering just those left duplicates behind, and
  // putting them in front reordered blocks the reader never saw.
  const queue = [...new Set(orderedIds)].filter((id) => belongsToArea.has(id))
  const submitted = new Set(queue)
  const after = before.map((id) => (submitted.has(id) ? queue.shift()! : id))
  await renumberArea(db, after)

  const moved = after.flatMap((id, position) => {
    const was = before.indexOf(id)
    return was === position
      ? []
      : [
          {
            columnName: `order:${id}`,
            newValue: String(position),
            object: { id, type: 'block' as const },
            oldValue: String(was),
          },
        ]
  })
  if (moved.length === 0) return

  const event = await insertEvent(db, {
    actorFk: user.id,
    metadata: BLOCK_ORDER_METADATA,
    object: { id: areaId, type: 'area' },
    regionFk: area.regionFk,
    verb: 'update',
  })
  await writeChanges(db, event, moved)
}
