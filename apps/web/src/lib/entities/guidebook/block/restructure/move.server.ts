import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { storedName } from '$lib/entities/feed/event/card/text/storedName'
import { createUpdateEvent } from '$lib/entities/feed/event/emit/event.server'
import { areas, blocks, routes } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid, movedFirst, requireRow, serialOf } from '$lib/infra/remote/access/require.server'
import { canAddBlock } from '@grnyte/shared/entities/guidebook/area/permissions'
import { destinationOrder } from '@grnyte/shared/entities/guidebook/block/order'
import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import type { moveBlocksSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { error } from '@sveltejs/kit'
import { and, inArray, isNull } from 'drizzle-orm'
import { chainRoutes, hasDeletedAncestor, refreshAreaType } from '../../area/model/area.server'
import { liveIdsIn, renumberArea } from '../order/order.server'

type Caller = Pick<Context, 'db' | 'user' | 'userRegions'>

/** Each source area's slot order before the move, which `restoreOrder` hands back on Undo. */
export async function moveBlocksRow(
  { areaId, blockIds, restoreOrder, was }: z.output<typeof moveBlocksSchema>,
  { db, user, userRegions }: Caller,
): Promise<{ previous: { areaId: number; order: number[] }[] }> {
  const destination = await requireRow(
    () => db.query.areas.findFirst({ where: and(byIdOrUuid(areas, areaId), isNull(areas.deletedAt)) }),
    (row) => canAddBlock(userRegions, row),
    formError('areas_notFound'),
  )
  if (await hasDeletedAncestor(db, destination.id)) {
    error(404, formError('areas_notFound'))
  }

  const moving = []
  for (const id of new Set(blockIds)) {
    const row = await requireRow(
      () => db.query.blocks.findFirst({ where: and(byIdOrUuid(blocks, id), isNull(blocks.deletedAt)) }),
      (block) => canEditBlock(userRegions, block) && block.regionFk === destination.regionFk,
      formError('blocks_notFound'),
    )
    if (await movedFirst(db, areas, row.areaFk, destination.id, was[String(id)])) {
      error(409, formError('blocks_movedFirst'))
    }
    if (row.areaFk !== destination.id) moving.push(row)
  }
  if (moving.length === 0) return { previous: [] }

  const sourceIds = [...new Set(moving.map((row) => row.areaFk))]
  const previous = []
  for (const sourceId of sourceIds) previous.push({ areaId: sourceId, order: await liveIdsIn(db, sourceId) })

  const ids = moving.map((row) => row.id)
  const staying = (await liveIdsIn(db, destination.id)).filter((id) => !ids.includes(id))
  await db.update(blocks).set({ areaFk: destination.id }).where(inArray(blocks.id, ids))

  const restore =
    restoreOrder && (await Promise.all(restoreOrder.map((id) => serialOf(db, blocks, id)))).filter((id) => id != null)
  await renumberArea(db, destinationOrder(staying, ids, restore))
  for (const sourceId of sourceIds) {
    await renumberArea(db, await liveIdsIn(db, sourceId))
    await refreshAreaType(db, sourceId)
  }
  await refreshAreaType(db, destination.id)
  await chainRoutes(db, destination.id, inArray(routes.blockFk, ids))

  const sources = await db.query.areas.findMany({ where: inArray(areas.id, sourceIds) })
  for (const row of moving) {
    const source = sources.find((area) => area.id === row.areaFk)
    await createUpdateEvent(db, {
      actorFk: user.id,
      newEntity: { parent: storedName(destination.name) },
      object: { id: row.id, type: 'block' },
      oldEntity: { parent: source == null ? null : storedName(source.name) },
      regionFk: row.regionFk,
    })
  }

  return { previous }
}
