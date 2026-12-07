import { areas, blocks, geolocations } from '$lib/db/schema'
import { blank, formError, type FormMessage } from '$lib/forms/schemas'
import { fieldsToWrite } from '$lib/forms/was'
import type * as z from '$lib/forms/zod'
import { stringifyCoords } from '$lib/map/coords'
import type { Context } from '$lib/remote/authed.server'
import { requireRowForm } from '$lib/remote/require.server'
import { and, count, eq, isNull } from 'drizzle-orm'
import { refreshAreaType } from '../area/area.server'
import { canAddBlock } from '../area/permissions'
import { createUpdateEvent, insertEvent } from '../event/event.server'
import { notifyMentions } from '../notification/notification.server'
import type { blockActionSchema, updateBlockSchema } from './dto'
import { blockPinFingerprint } from './fingerprint'
import { canEditBlock } from './permissions'
import { attachPin, lockLiveBlock, movePin, removePin } from './pin.server'

export type Refuse = (message: FormMessage, field?: 'description' | 'name') => never

type Value = z.output<typeof blockActionSchema>
type Writer = Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>

/** Create a block under a sector (or a still-untyped area, which a block turns into a sector).
 *  Location is optional: when given, a geolocation row is created and linked both ways. */
export async function createBlockRow(value: Value, { afterCommit, db, user, userRegions }: Writer, refuse: Refuse) {
  const area = await db.query.areas.findFirst({
    where: and(eq(areas.id, value.areaId), isNull(areas.deletedAt)),
  })

  if (area == null) {
    refuse(formError('areas_parentNotFound'))
  }

  if (!canAddBlock(userRegions, area)) {
    refuse(formError('form_noPermission'))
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
            and(isNull(table.deletedAt), eq(table.name, value.name), eq(table.areaFk, value.areaId)),
        })

  if (existingBlock != null) {
    refuse(formError('blocks_nameExists', { name: existingBlock.name }), 'name')
  }

  // `order` is 0-based, so the next slot is the count of existing (non-deleted) blocks.
  const [blocksCount] = await db
    .select({ count: count() })
    .from(blocks)
    .where(and(eq(blocks.areaFk, value.areaId), isNull(blocks.deletedAt)))

  const [block] = await db
    .insert(blocks)
    .values({
      areaFk: value.areaId,
      createdBy: user.id,
      // Empty stores as NULL, never '': "not set" gets one representation, so a later
      // `description IS NULL` means what it says. Same as `routes`. Trimmed, because the
      // editor reserialises an emptied document with a trailing newline (see `changed`).
      description: blank(value.description),
      name: value.name,
      order: blocksCount.count,
      regionFk: area.regionFk,
    })
    .returning()

  if (value.lat != null && value.long != null) {
    await attachPin(db, block, { estimated: value.estimated, lat: value.lat, long: value.long })
  }

  await refreshAreaType(db, value.areaId)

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
 *  so an omitted field is CLEARED; with `was` only the fields it names. The location is three-way:
 *  update the existing pin, attach a new one, or drop it entirely. */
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
  const { pin: wasPin, ...wasScalars } = was ?? {}
  // Without `was` (a tab from before changed-fields saves) the whole form writes, as before.
  const { clashes, writes } =
    was == null ? { clashes: [], writes: ['description', 'name'] as const } : fieldsToWrite(stored, next, wasScalars)
  if (clashes.length > 0) {
    refuse(formError('blocks_fieldChanged', { value: stored[clashes[0]] ?? '' }), clashes[0])
  }
  const wrote = (key: keyof typeof next) => writes.includes(key)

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

  // Read once: both the staleness proof's subject and the change line's `oldValue`.
  const storedPin =
    block.geolocationFk == null
      ? null
      : ((await db.query.geolocations.findFirst({ where: eq(geolocations.id, block.geolocationFk) })) ?? null)
  const newPin =
    value.lat != null && value.long != null ? { estimated: value.estimated, lat: value.lat, long: value.long } : null

  // Every whole-form submit carries the whole location, so one that omits it deletes the pin. A
  // `was` edit writes the pin only when it names it. Read before the first write.
  let writePin = true
  if (was == null) {
    if (value.known !== blockPinFingerprint(storedPin)) refuse(formError('blocks_pinStale'))
  } else if (wasPin === undefined) {
    writePin = false
  } else if (blockPinFingerprint(storedPin) === blockPinFingerprint(newPin)) {
    writePin = false
  } else if (blockPinFingerprint(storedPin) !== blockPinFingerprint(wasPin)) {
    refuse(formError('blocks_pinStale'))
  }

  // Sync the optional location: move the existing pin, attach a new one, or remove it. The two
  // sides of the pin are collected rather than logged here, so one submit writes one diff below.
  let geolocationFk = block.geolocationFk
  let oldLocation: null | string = null
  let newLocation: null | string = null
  if (writePin && newPin != null) {
    oldLocation = storedPin == null ? null : stringifyCoords(storedPin, storedPin.estimated)
    newLocation = stringifyCoords(newPin, newPin.estimated)

    if (storedPin == null) {
      geolocationFk = (await attachPin(db, block, newPin)).id
    } else {
      await movePin(db, storedPin.id, newPin)
    }
  } else if (writePin && geolocationFk != null) {
    // Read the pin before dropping it: `oldValue` is the only place the feed can learn where
    // the block used to be, since the row it points at is about to be gone.
    oldLocation = storedPin == null ? null : stringifyCoords(storedPin, storedPin.estimated)

    await removePin(db, { geolocationFk, id: block.id })
    geolocationFk = null
  }

  // Explicit columns, not a spread (`no-drizzle-mass-assignment`).
  await db
    .update(blocks)
    .set({
      ...(wrote('description') ? { description: blank(value.description) } : {}),
      geolocationFk,
      ...(wrote('name') ? { name: value.name } : {}),
    })
    .where(eq(blocks.id, block.id))

  // One call for the whole submit, the way `updateRoute` does it. `createUpdateEvent` compares
  // before it writes, so an unchanged pin is a no-op rather than a lie in the feed.
  await createUpdateEvent(db, {
    actorFk: user.id,
    newEntity: {
      ...Object.fromEntries(writes.map((key) => [key, next[key]])),
      ...(writePin ? { location: newLocation } : {}),
    },
    object: { id: block.id, type: 'block' },
    oldEntity: {
      ...Object.fromEntries(writes.map((key) => [key, stored[key]])),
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
