import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { storedName } from '$lib/entities/feed/event/card/text/storedName'
import { createUpdateEvent } from '$lib/entities/feed/event/emit/event.server'
import { blocks, geolocations, routes, type Block } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { byIdOrUuid } from '$lib/infra/remote/access/require.server'
import { resolved } from '@grnyte/shared/entities/device/mergeFields'
import { canDeleteBlock, canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { mergeBlocksSchema } from '@grnyte/shared/entities/guidebook/block/schema'
import { stringifyCoords } from '@grnyte/shared/geo/coords'
import { error } from '@sveltejs/kit'
import { eq, inArray } from 'drizzle-orm'
import { chainRoutes, refreshAreaType, stampDeletedAt } from '../../area/model/area.server'
import { mergePair, refuseChangedSurvivor, refuseNewConflicts, type MergeRefuse } from '../../merge/model/pair.server'
import { repoint, repointLevel } from '../../merge/write/repoint.server'
import { removeGeolocation } from '../geolocation/geolocation.server'
import { liveIdsIn, renumberArea } from '../order/order.server'

// The pin is resolved on its own, below.
const BLOCK_MERGE_FIELDS = (
  Object.keys(mergeBlocksSchema.shape.values.shape) as (keyof z.output<typeof mergeBlocksSchema>['values'])[]
).filter((key) => key !== 'geolocationFk' && key !== 'geolocationFrom')

type Plan = { source: Block; survivor: Block }

/** The caller's half: gates, the survivor's fields and one pin, the source's routes, the retirement. */
export async function planBlockMerge(
  { sourceId, survivorId, values, was }: z.output<typeof mergeBlocksSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
  refuse: MergeRefuse,
): Promise<null | Plan> {
  const pair = await mergePair(
    db,
    'blocks',
    (id) => db.query.blocks.findFirst({ where: byIdOrUuid(blocks, id) }),
    { sourceId, survivorId },
    {
      canDelete: (row) => canDeleteBlock(userRegions, user.id, row),
      canEdit: (row) => canEditBlock(userRegions, row),
      notFound: formError('blocks_notFound'),
    },
  )
  if (pair == null) return null
  const { source, survivor } = pair

  const { geolocationFk, geolocationFrom, ...chosen } = values
  const chosenPin = geolocationFrom == null ? geolocationFk : { source, survivor }[geolocationFrom].geolocationFk
  if (chosenPin != null && chosenPin !== source.geolocationFk && chosenPin !== survivor.geolocationFk) {
    error(400, formError('blocks_notFound'))
  }
  // One pin survives: the chosen one, else the survivor's, else the source's. The other is deleted, never orphaned.
  const pin = chosenPin ?? survivor.geolocationFk ?? source.geolocationFk
  // Read before either pin can be deleted: the history entry names where the block was and is.
  const pins = await db
    .select()
    .from(geolocations)
    .where(
      inArray(
        geolocations.id,
        [survivor.geolocationFk, pin].filter((id) => id != null),
      ),
    )
  const geolocationOf = (id: null | number) => {
    const row = pins.find((p) => p.id === id)
    return row == null ? null : stringifyCoords(row, row.estimated)
  }
  const patch: Partial<Block> = { ...(resolved(survivor, source, BLOCK_MERGE_FIELDS, chosen) as Partial<Block>) }
  const pinPatch = pin === survivor.geolocationFk ? {} : { geolocationFk: pin }
  await refuseChangedSurvivor(db, 'blocks', survivor, { ...patch, ...pinPatch }, was, refuse)
  const pinAnswered = geolocationFk == null && geolocationFrom == null ? [] : ['geolocationFk']
  await refuseNewConflicts(
    db,
    'blocks',
    { source, survivor },
    [...BLOCK_MERGE_FIELDS, 'geolocationFk'],
    [...Object.keys(chosen), ...pinAnswered],
    was,
    refuse,
  )
  await keepOnePin(db, source, survivor, pin)
  if (pin !== survivor.geolocationFk) patch.geolocationFk = pin
  if (Object.keys(patch).length > 0)
    await db
      .update(blocks)
      .set({
        description: patch.description,
        geolocationFk: patch.geolocationFk,
        name: patch.name,
      } satisfies Record<Exclude<keyof typeof values, 'geolocationFrom'>, unknown>)
      .where(eq(blocks.id, survivor.id))

  // Every route, deleted ones too, so a later restore lands it under the survivor.
  await db.update(routes).set({ blockFk: survivor.id }).where(eq(routes.blockFk, source.id))
  if (survivor.areaFk !== source.areaFk) await chainRoutes(db, survivor.areaFk, eq(routes.blockFk, survivor.id))

  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity: {
      description: patch.description,
      location: geolocationOf(pin),
      mergedFrom: storedName(source.name, source.order),
      name: patch.name,
    },
    object: { id: survivor.id, type: 'block' },
    oldEntity: {
      description: patch.description === undefined ? undefined : survivor.description,
      location: geolocationOf(survivor.geolocationFk),
      mergedFrom: null,
      name: patch.name === undefined ? undefined : survivor.name,
    },
    regionFk: survivor.regionFk,
  })
  await stampDeletedAt(db, { blockIds: [source.id] }, new Date(), null)
  await db.update(blocks).set({ mergedInto: survivor.id }).where(eq(blocks.id, source.id))
  await renumberArea(db, await liveIdsIn(db, source.areaFk))
  await refreshAreaType(db, source.areaFk)

  return { source, survivor: { ...survivor, ...patch } }
}

/** The privileged half: topos, photos and everything else people attached to the source. */
export async function repointBlockMerge(
  db: Context['db'],
  { source, survivor }: Plan,
  { afterCommit, user }: Pick<Context, 'afterCommit' | 'user'>,
) {
  // Topos move whole, so the moved routes' lines stay on the photos they trace.
  await repoint(db, 'topos', 'block_fk', source.id, survivor.id)
  await repoint(db, 'files', 'block_fk', source.id, survivor.id)
  await repointLevel(db, 'blocks', source.id, survivor, { afterCommit, user })
}

/** One pin survives on the survivor; the source's other pin and the survivor's replaced one are deleted. */
async function keepOnePin(db: Context['db'], source: Block, survivor: Block, pin: null | number) {
  if (source.geolocationFk != null && source.geolocationFk !== pin) {
    await removeGeolocation(db, { geolocationFk: source.geolocationFk, id: source.id })
  }
  if (pin === survivor.geolocationFk) return
  await db.update(blocks).set({ geolocationFk: null }).where(eq(blocks.id, source.id))
  if (survivor.geolocationFk != null)
    await removeGeolocation(db, { geolocationFk: survivor.geolocationFk, id: survivor.id })
  if (pin != null) await db.update(geolocations).set({ blockFk: survivor.id }).where(eq(geolocations.id, pin))
}
