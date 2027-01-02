import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { insertEvent, writeChanges } from '$lib/entities/feed/event/emit/event.server'
import { areas, blocks } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid, requireRow } from '$lib/infra/remote/access/require.server'
import { orderChanged } from '@grnyte/shared/entities/device/fingerprint'
import { reorderedSlots } from '@grnyte/shared/entities/guidebook/block/order'
import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import type { reorderBlocksSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { error } from '@sveltejs/kit'
import { and, asc, eq, isNull, type SQL } from 'drizzle-orm'
import { BLOCK_ORDER_METADATA } from './order'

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
  { areaId, orderedIds, was }: z.output<typeof reorderBlocksSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
) {
  const area = await requireRow(
    () => db.query.areas.findFirst({ where: and(byIdOrUuid(areas, areaId), isNull(areas.deletedAt)) }),
    (row) => canEditBlock(userRegions, row),
    formError('areas_notFound'),
  )

  // The same rule the client reads blocks by (`./order`), so the slots match what was seen.
  const stored = await db
    .select({ id: blocks.id, uuid: blocks.uuid })
    .from(blocks)
    .where(and(eq(blocks.areaFk, area.id), isNull(blocks.deletedAt)))
    .orderBy(...inAreaOrderSql(blocks))
  const before = stored.map((row) => row.id)
  const serial = new Map<number | string, number>(
    stored.flatMap((row) => [[row.id, row.id] as const, [row.uuid, row.id] as const]),
  )

  // The whole area, not only what was sent: numbering just those left duplicates behind, and
  // putting them in front reordered blocks the reader never saw.
  const after = reorderedSlots(
    before,
    orderedIds.flatMap((id) => serial.get(id) ?? []),
  )
  // Already as asked: applied whatever order the device started from, and still renumbered to repair shared slots.
  if (
    orderChanged(
      before,
      after,
      was,
      stored.map((row) => row.uuid),
    )
  ) {
    error(409, formError('blocks_orderChanged'))
  }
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
    object: { id: area.id, type: 'area' },
    regionFk: area.regionFk,
    verb: 'update',
  })
  await writeChanges(db, event, moved)
}
