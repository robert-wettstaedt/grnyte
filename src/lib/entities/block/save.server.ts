import { areas, blocks, geolocations } from '$lib/db/schema'
import { blank, formError, type FormMessage } from '$lib/forms/schemas'
import { fieldEdit, type Conflict } from '$lib/forms/was'
import type * as z from '$lib/forms/zod'
import { stringifyCoords } from '$lib/map/coords'
import type { Context } from '$lib/remote/authed.server'
import { byIdOrUuid, insertOnce, madeBefore, requireRowForm } from '$lib/remote/require.server'
import { and, count, eq, isNull } from 'drizzle-orm'
import { refreshAreaType } from '../area/area.server'
import { goneParent } from '../area/guards.server'
import { canAddBlock, canEditArea } from '../area/permissions'
import { createUpdateEvent, insertEvent, lastChanges } from '../event/event.server'
import { notifyMentions } from '../notification/notification.server'
import type { createBlockSchema, updateBlockSchema } from './dto'
import { blockGeolocationFingerprint } from './fingerprint'
import { attachGeolocation, lockLiveBlock, moveGeolocation, removeGeolocation } from './geolocation.server'
import { canEditBlock } from './permissions'

export type Refuse = (
  message: FormMessage,
  field?: 'areaId' | 'description' | 'name' | 'pin',
  conflicts?: Conflict[],
) => never

type Value = z.output<typeof createBlockSchema>
type Writer = Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>

/** Create a block under a sector (or a still-untyped area, which a block turns into a sector).
 *  Location is optional: when given, a geolocation row is created and linked both ways. */
export async function createBlockRow(value: Value, { afterCommit, db, user, userRegions }: Writer, refuse: Refuse) {
  const made = await madeBefore(db, blocks, value.uuid, user.id, formError('blocks_notFound'))
  if (made != null) return made

  const area = await db.query.areas.findFirst({
    where: and(byIdOrUuid(areas, value.areaId), isNull(areas.deletedAt)),
  })

  if (area == null) {
    refuse(await goneParent(db, areas, value.areaId, formError('areas_parentNotFound')), 'areaId')
  }

  if (!canEditArea(userRegions, area)) {
    refuse(formError('form_noPermission'))
  }
  // An editor of its region: the area holds areas meanwhile.
  if (!canAddBlock(userRegions, area)) {
    refuse(formError('areas_parentHoldsAreas', { name: area.name }), 'areaId')
  }

  // Reject a duplicate name in the same area. Skip blank names: those render as
  // "Block {order}" (see the mapper), so several unnamed blocks are fine.
  const existingBlock =
    value.name.length === 0
      ? null
      : await db.query.blocks.findFirst({
          // Live siblings only, as in createArea: a cleared block reserving its name blocks a
          // create against something no screen shows the reader.
          where: (table, { and, eq, isNull }) =>
            and(isNull(table.deletedAt), eq(table.name, value.name), eq(table.areaFk, area.id)),
        })

  if (existingBlock != null) {
    refuse(formError('blocks_nameExists', { name: existingBlock.name }), 'name')
  }

  // `order` is 0-based, so the next slot is the count of existing (non-deleted) blocks.
  const [blocksCount] = await db
    .select({ count: count() })
    .from(blocks)
    .where(and(eq(blocks.areaFk, area.id), isNull(blocks.deletedAt)))

  const created = await insertOnce(
    db,
    blocks,
    {
      areaFk: area.id,
      createdBy: user.id,
      // Empty stores as NULL, never '': "not set" gets one representation, so a later
      // `description IS NULL` means what it says. Same as `routes`. Trimmed, because the
      // editor reserialises an emptied document with a trailing newline (see `changed`).
      description: blank(value.description),
      name: value.name,
      order: blocksCount.count,
      regionFk: area.regionFk,
      uuid: value.uuid,
    },
    formError('blocks_notFound'),
    refuse,
  )
  if ('data' in created) return created
  const block = created.row

  if (value.lat != null && value.long != null) {
    await attachGeolocation(db, block, { estimated: value.estimated, lat: value.lat, long: value.long })
  }

  await refreshAreaType(db, area.id)

  // No name and no parent stored: a block soft-deletes, so `blocks.name` and `blocks.area_fk`
  // stay readable through the object key when the card renders.
  await insertEvent(db, {
    actorFk: user.id,
    object: { id: block.id, type: 'block' },
    regionFk: block.regionFk,
    verb: 'create',
  })

  afterCommit(() =>
    notifyMentions({
      actorFk: user.id,
      body: value.description,
      object: { id: block.id, type: 'block' },
      regionFk: block.regionFk,
    }),
  )

  return { data: { id: block.id } }
}

/** Edit a block's name, description and/or location. Without `was` every one of the three is written,
 *  so an omitted field is CLEARED; with `was` only the fields it names. */
// fallow-ignore-next-line complexity -- the per-field `was` compare (design D1), one branch per field inside one transaction
export async function updateBlockRow(
  { id, was, ...value }: z.output<typeof updateBlockSchema>,
  { afterCommit, db, user, userRegions }: Writer,
  refuse: Refuse,
) {
  const block = await requireRowForm(
    () => (id == null ? Promise.resolve(undefined) : lockLiveBlock(db, id)),
    (row) => canEditBlock(userRegions, row),
    formError('blocks_notFound'),
  )

  const stored = { description: block.description, name: block.name }
  const next = { description: value.description, name: value.name }
  // Read once: both the staleness proof's subject and the change line's `oldValue`.
  const storedPin =
    block.geolocationFk == null
      ? null
      : ((await db.query.geolocations.findFirst({ where: eq(geolocations.id, block.geolocationFk) })) ?? null)
  // A tab from before changed-fields saves sends no `was` and replaces every field, pin included,
  // so it proves the pin it replaces; past that gate it is a `was` of the stored values.
  if (was == null && value.known !== blockGeolocationFingerprint(storedPin)) refuse(formError('blocks_locationStale'))
  const { pin: wasPin, ...wasScalars } = was ?? { ...stored, pin: storedPin }
  const { conflicting, newEntity, oldEntity, writes, wrote } = fieldEdit(stored, next, wasScalars)
  const newPin =
    value.lat != null && value.long != null ? { estimated: value.estimated, lat: value.lat, long: value.long } : null
  // The pin writes only when `was` names it and it moved; one moved by someone else since is a conflict.
  const writePin =
    wasPin !== undefined && blockGeolocationFingerprint(storedPin) !== blockGeolocationFingerprint(newPin)
  const conflicted = [
    ...conflicting,
    ...(writePin && blockGeolocationFingerprint(storedPin) !== blockGeolocationFingerprint(wasPin)
      ? (['pin'] as const)
      : []),
  ]
  if (conflicted.length > 0) {
    const conflicts = await lastChanges(db, { id: block.id, type: 'block' }, conflicted, { pin: 'location' })
    refuse(formError('queued_fieldChanged'), conflicted[0], conflicts)
  }

  // Reject a duplicate name in the same area, excluding this block. Blank names are fine
  // (they render as "Block {order}"), so skip the check when the name is cleared.
  const existingBlock =
    !wrote('name') || value.name.length === 0
      ? null
      : await db.query.blocks.findFirst({
          where: (table, { and, eq, isNull, ne }) =>
            and(
              isNull(table.deletedAt),
              eq(table.name, value.name),
              eq(table.areaFk, block.areaFk),
              ne(table.id, block.id),
            ),
        })

  if (existingBlock != null) {
    refuse(formError('blocks_nameExists', { name: existingBlock.name }), 'name')
  }

  // `oldValue` is the only place the feed learns where a removed pin was.
  const oldLocation = writePin && storedPin != null ? stringifyCoords(storedPin, storedPin.estimated) : null
  let newLocation: null | string = null
  if (writePin && newPin != null) {
    newLocation = stringifyCoords(newPin, newPin.estimated)

    if (storedPin == null) {
      await attachGeolocation(db, block, newPin)
    } else {
      await moveGeolocation(db, storedPin.id, newPin)
    }
  } else if (writePin && block.geolocationFk != null) {
    await removeGeolocation(db, { geolocationFk: block.geolocationFk, id: block.id })
  }

  if (writes.length > 0) {
    await db
      .update(blocks)
      .set({
        ...(wrote('description') ? { description: blank(value.description) } : {}),
        ...(wrote('name') ? { name: value.name } : {}),
      })
      .where(eq(blocks.id, block.id))
  }

  // One call for the whole submit, the way `updateRoute` does it. `createUpdateEvent` compares
  // before it writes, so an unchanged pin is a no-op rather than a lie in the feed.
  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity: {
      ...newEntity,
      ...(writePin ? { location: newLocation } : {}),
    },
    object: { id: block.id, type: 'block' },
    oldEntity: {
      ...oldEntity,
      ...(writePin ? { location: oldLocation } : {}),
    },
    regionFk: block.regionFk,
  })

  if (wrote('description')) {
    afterCommit(() =>
      notifyMentions({
        actorFk: user.id,
        body: value.description,
        object: { id: block.id, type: 'block' },
        // Without this every save re-notifies everybody the description already named.
        previousBody: block.description,
        regionFk: block.regionFk,
      }),
    )
  }
}
