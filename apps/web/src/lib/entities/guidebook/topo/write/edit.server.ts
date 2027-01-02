import { formError, type FormMessage } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { createUpdateEvent, insertEvent } from '$lib/entities/feed/event/emit/event.server'
import type { RemovalInput } from '$lib/entities/moderation/moderation/model/dto'
import { planRemoval } from '$lib/entities/moderation/moderation/model/subjects.server'
import * as schema from '$lib/infra/db/schema/schema'
import { blocks, files, routes, topoRoutes, topos } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { LOCK, lockKey } from '$lib/infra/remote/access/lock.server'
import { serialOf } from '$lib/infra/remote/access/require.server'
import { orderChanged } from '@grnyte/shared/entities/device/fingerprint'
import {
  parseTopoLines,
  stringifyTopoChange,
  stringifyTopoLines,
  type TopoAction,
} from '@grnyte/shared/entities/guidebook/topo/change'
import { listedFirst } from '@grnyte/shared/entities/guidebook/topo/order'
import type { reorderToposSchema, saveTopoLinesSchema } from '@grnyte/shared/entities/guidebook/topo/schema'
import type { Conflict } from '@grnyte/shared/queue/queue'
import { convertPathToPoints } from '@grnyte/shared/topo/path'
import { error } from '@sveltejs/kit'
import { and, asc, desc, eq } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { deleteFileRows, removeFileStorage } from '../../file/cleanup/cleanup.server'
import type { createTopoSchema, replaceTopoImageSchema } from '../model/dto'
import { requireEditableTopo, requireEditableTopoBlock, requireEditableTopoWithFile } from './guards.server'

/** Where a topo change lands in the feed: on the block, since a topo has no page or row of its
 *  own. The area is reachable from there through `blocks.area_fk`. */
interface TopoEventTarget {
  blockId?: null | number
  regionId: number
  /** Absent for a reorder: it is the strip that changed, not a photo. */
  topoId?: number
}

/**
 * Log a topo change that has no before/after pair: a photo added, swapped, removed, or the
 * strip reordered. What happened is in the metadata, because the row has nothing else to say it
 * with.
 */
const insertTopoEvent = (
  db: PostgresJsDatabase<typeof schema>,
  user: NonNullable<App.Locals['user']>,
  action: Exclude<TopoAction, 'lines'>,
  { blockId, regionId, topoId }: TopoEventTarget,
) => {
  if (blockId == null) {
    return
  }

  // The block is the object; its area is reachable through `blocks.area_fk`. What the change is
  // ABOUT rides in metadata, which is also what scopes the fold: two topos on one block are two
  // events rather than one that quietly absorbs the second.
  return insertEvent(db, {
    actorFk: user.id,
    metadata: stringifyTopoChange({ action, topoId }),
    object: { id: blockId, type: 'block' },
    regionFk: regionId,
    verb: action === 'photoRemoved' ? 'remove' : 'update',
  })
}

/**
 * The image a topo may be pointed at: this block's, and not already some other topo's.
 *
 * Both halves matter because `deleteTopo` and `replaceTopoImage` DESTROY the image they let go of.
 * The block test is what stops an editor naming any file id they can read and having it deleted for
 * them. The second is what stops two topos on one block sharing a row: pointing topo A at topo B's
 * image passes the block test, and the delete that follows either takes B's photo with it or fails
 * outright, because `topos_file_fk_files_id_fk` is NO ACTION and the row is still referenced.
 *
 * A 404 for the wrong block, so the id space stays opaque, and a 409 for a claimed one, which is no
 * secret: the caller can already see every image this block has. Neither is reachable from the
 * editor, which uploads a fresh file for every call.
 *
 * `blockFk` is nullable on both sides, and a null one refuses rather than matching: a topo with no
 * block has no images of its own, and `null !== null` is false, so comparing the two directly would
 * have let any unattached file through.
 */
async function requireFreeBlockImage(
  db: PostgresJsDatabase<typeof schema>,
  fileId: string,
  blockFk: null | number,
): Promise<void> {
  // Held to commit, so a second claim of this file waits and then reads it taken (409, not a 23505).
  await lockKey(db, LOCK.topoFile, fileId)
  const file = await db.query.files.findFirst({ columns: { blockFk: true }, where: eq(files.id, fileId) })
  if (blockFk == null || file?.blockFk !== blockFk) {
    error(404, formError('media_notFound'))
  }

  const claimed = await db.query.topos.findFirst({ columns: { id: true }, where: eq(topos.fileFk, fileId) })
  if (claimed != null) {
    error(409, formError('topos_alreadyTopo'))
  }
}

/**
 * The image a topo owns, and may therefore have deleted with it: only ever its own block's.
 *
 * Written once because both callers need exactly this and the reasoning is long. Rows written
 * before {@link requireFreeBlockImage} existed may still point elsewhere, and these are the
 * statements that remove bytes. `canDeleteFile` would be the wrong gate: it wants region delete or
 * ownership of the ascent, while managing a block's topo photos is an edit, so requiring it would
 * refuse the ordinary swap `replaceTopoImage` exists for.
 */
const ownBlockImage = <T extends { blockFk: null | number }>(
  blockFk: null | number,
  file: null | T | undefined,
): T[] => (file != null && file.blockFk === blockFk ? [file] : [])

/**
 * Create a topo from an already-finalized image. The image is uploaded via the shared flow with
 * `entityType: 'block'` (topo images are block-attached `files` rows stored under `/topos`), then
 * this inserts the `topos` row pointing at it, appended after the block's existing photos.
 * ponytail: two calls (finalizeImage then createTopo) leave a brief orphan window if createTopo
 * fails; the file is a normal block image swept by the same cleanup story. Upgrade = fold finalize
 * into this command if the window ever bites.
 */
export async function createTopoRow(
  { blockId, fileId }: z.output<typeof createTopoSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
) {
  const block = await requireEditableTopoBlock(db, userRegions, blockId)

  // `canEditTopo` authorized the block; `fileId` was a second client value nothing looked at, so
  // an editor could point a topo at any file id they could read, and `deleteTopo` then destroys
  // `topo.file` and its bytes without ever consulting `canDeleteFile`. That is how a caller
  // holding only region edit deletes somebody else's ascent photo or route video.
  await requireFreeBlockImage(db, fileId, blockId)

  const existing = await db.query.topos.findMany({ columns: { order: true }, where: eq(topos.blockFk, blockId) })
  const nextOrder = existing.reduce((max, topo) => Math.max(max, topo.order ?? 0), 0) + 1

  const [created] = await db
    .insert(topos)
    .values({ blockFk: blockId, fileFk: fileId, order: nextOrder, regionFk: block.regionFk })
    .onConflictDoNothing({ target: topos.fileFk })
    .returning()
  // `topos.file_fk` is unique: a concurrent create for the same image lands here, not in the check above.
  if (created == null) {
    error(409, formError('topos_alreadyTopo'))
  }

  await insertTopoEvent(db, user, 'photoAdded', {
    blockId: block.id,
    regionId: block.regionFk,
    topoId: created.id,
  })

  return { data: { id: created.id } }
}

/**
 * Delete a topo: its lines, the row, and its backing image. The irreversible storage removal
 * runs after commit.
 */
export async function deleteTopoRow(
  { id, removal }: { id: number; removal?: RemovalInput },
  { afterCommit, db, user, userRegions }: Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>,
) {
  // Serials are never reused, so a topo gone was deleted: a queued resend applies once. A removal keeps its 404.
  if (removal == null && (await db.query.topos.findFirst({ columns: { id: true }, where: eq(topos.id, id) })) == null) {
    return { removal: undefined }
  }
  const topo = await requireEditableTopoWithFile(db, userRegions, id)
  const planned = await planRemoval(db, { id, kind: 'topo', regionFk: topo.regionFk }, removal, { user, userRegions })

  // topo_routes → topos → files: FK order matters (routes reference the topo, the topo the file).
  await db.delete(topoRoutes).where(eq(topoRoutes.topoFk, id))
  await db.delete(topos).where(eq(topos.id, id))
  const storage = await deleteFileRows(db, ownBlockImage(topo.blockFk, topo.file))

  await insertTopoEvent(db, user, 'photoRemoved', {
    blockId: topo.blockFk,
    regionId: topo.regionFk,
    topoId: id,
  })

  afterCommit(() => removeFileStorage(storage))
  return { removal: planned }
}

/** Persist a new photo order for a block (drag-reorder). Order = index in the given list. */
export async function reorderToposRow(
  { blockId, orderedIds, was }: z.output<typeof reorderToposSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
) {
  const block = await requireEditableTopoBlock(db, userRegions, (await serialOf(db, blocks, blockId)) ?? -1)

  // Only reorder the block's own topos: a stale client snapshot (or a crafted call)
  // may contain ids of deleted topos or of another block entirely.
  // `order, id`, as the device reads `order, nid`: `order` defaults to 0, so slots can be shared.
  const own = await db.query.topos.findMany({
    columns: { id: true },
    orderBy: [asc(topos.order), asc(topos.id)],
    where: eq(topos.blockFk, block.id),
  })
  const before = own.map((topo) => topo.id)

  // Renumber ALL of the block's topos: an omitted one (a stale snapshot missing a new photo) left on its old `order`
  // would collide with a new index.
  const after = listedFirst(before, orderedIds)
  if (orderChanged(before, after, was)) error(409, formError('topos_orderChanged'))
  // Already as asked: applied whatever order the device started from.
  if (after.every((id, index) => id === before[index])) return

  for (const [index, id] of after.entries()) {
    await db.update(topos).set({ order: index }).where(eq(topos.id, id))
  }

  await insertTopoEvent(db, user, 'reordered', { blockId: block.id, regionId: block.regionFk })
}

/**
 * Swap a topo's image for a newly-finalized one, keeping its lines. Coordinates are normalized
 * (0–1), so they stay proportional on the new photo. The old image is removed after commit.
 */
export async function replaceTopoImageRow(
  { fileId, topoId }: z.output<typeof replaceTopoImageSchema>,
  { afterCommit, db, user, userRegions }: Pick<Context, 'afterCommit' | 'db' | 'user' | 'userRegions'>,
) {
  const topo = await requireEditableTopoWithFile(db, userRegions, topoId)

  // Nothing to swap, and the one call that would destroy the image the topo still points at:
  // the update below is a no-op against the same id, and the delete then hits a NO ACTION
  // foreign key. Answered as success because it is one, in the only sense the caller meant.
  if (fileId === topo.fileFk) {
    return { data: { id: topoId } }
  }

  // Same rule as `createTopo`: the incoming image must belong to this topo's block and to no
  // other topo. Without the first the payload's `fileId` went straight into `fileFk` while the
  // line below hard deletes whatever was there, so two calls turn region edit into "delete any
  // file I can read".
  await requireFreeBlockImage(db, fileId, topo.blockFk)

  await db.update(topos).set({ fileFk: fileId }).where(eq(topos.id, topoId))
  const storage = await deleteFileRows(db, ownBlockImage(topo.blockFk, topo.file))

  await insertTopoEvent(db, user, 'photoReplaced', {
    blockId: topo.blockFk,
    regionId: topo.regionFk,
    topoId,
  })

  afterCommit(() => removeFileStorage(storage))

  return { data: { id: topoId } }
}

/**
 * Save the routes a topo editor drew, redrew or erased, one change per route (a route has at most one line per
 * photo). Each applies off its `was`; any conflict refuses the save before its first write.
 */
export async function saveTopoLinesRow(
  { changes: sent, topoId }: z.output<typeof saveTopoLinesSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
  refuse: (message: FormMessage, field: 'lines', conflicts: Conflict[]) => never,
) {
  const topo = await requireEditableTopo(db, userRegions, topoId)

  // Lines may only reference one of the block's own LIVE routes: regionFk is stamped from
  // the topo, so an unchecked routeFk would let a crafted call attach a foreign route, and a
  // soft-deleted route must not gain a fresh line (its line must survive for a restore).
  const blockRoutes =
    topo.blockFk == null
      ? []
      : await db.query.routes.findMany({
          // `name` is only for the feed: the change line names the routes whose lines were
          // drawn, erased or moved, which no id would tell the reader.
          columns: { deletedAt: true, id: true, name: true, uuid: true },
          where: eq(routes.blockFk, topo.blockFk),
        })
  // A device names routes by uuid, an older one by serial: both resolve to the serial here.
  const serialOf = new Map<number | string, number>(
    blockRoutes.flatMap((route) => [
      [route.id, route.id],
      [route.uuid, route.id],
    ]),
  )
  const liveRouteIds = new Set(blockRoutes.filter((route) => route.deletedAt == null).map((route) => route.id))
  // The last change per route wins: one route, one row.
  const changes = new Map(sent.map((change) => [serialOf.get(change.routeFk) ?? 0, change]))
  if ([...changes].some(([route, change]) => change.line != null && !liveRouteIds.has(route))) {
    error(400, formError('topos_routeNotOnBlock'))
  }

  const existing = await db.query.topoRoutes.findMany({ where: eq(topoRoutes.topoFk, topoId) })
  // What the editor can see: path-less rows, soft-deleted routes' lines and unparseable paths are none of it, so
  // an erase there is already done and never deletes them.
  const visible = (row: { path: null | string; routeFk: null | number }): row is { path: string; routeFk: number } =>
    row.routeFk != null &&
    liveRouteIds.has(row.routeFk) &&
    (row.path?.trim() ?? '') !== '' &&
    convertPathToPoints(row.path!).length > 0
  const storedOf = (route: number) => existing.find((row) => row.routeFk === route && visible(row))
  const same = (
    row: undefined | { path: null | string; topType: string },
    value: null | { path: string; topType: string },
  ) => (row == null ? value == null : value != null && row.path === value.path && row.topType === value.topType)

  // Stored as sent is a resend, done; stored as `was` writes; anything else changed since.
  const writes = [...changes].filter(([route, change]) => !same(storedOf(route), change.line))
  const conflicting = writes.filter(([route, change]) => !same(storedOf(route), change.was)).map(([route]) => route)
  if (conflicting.length > 0) {
    refuse(formError('queued_fieldChanged'), 'lines', await lineChanges(db, topo.blockFk, topoId, conflicting))
  }
  if (writes.length === 0) return

  for (const [route, { line }] of writes) {
    if (line == null) {
      await db.delete(topoRoutes).where(eq(topoRoutes.id, storedOf(route)!.id))
      continue
    }
    // Unique on (topo, route): a path-less row, or a concurrent save that inserted first, becomes an update.
    await db
      .insert(topoRoutes)
      .values({ path: line.path, regionFk: topo.regionFk, routeFk: route, topoFk: topoId, topType: line.topType })
      .onConflictDoUpdate({
        set: { path: line.path, topType: line.topType },
        target: [topoRoutes.topoFk, topoRoutes.routeFk],
      })
  }

  // After is the rows this call leaves behind, not the payload: a route soft-deleted between saves drops
  // out of the payload but keeps its line, so the payload would log an erase nobody made.
  const routeNames = new Map(blockRoutes.map((route) => [route.id, route.name]))
  const drawn = (line: { path: null | string; routeFk: null | number; topType: string }) =>
    line.routeFk != null && line.path != null && line.path.trim() !== ''
      ? [{ name: routeNames.get(line.routeFk) ?? '', path: line.path, routeFk: line.routeFk, topType: line.topType }]
      : []

  // The written routes' rows give way to what this call stored for them.
  const written = new Set(writes.map(([route]) => route))
  const kept = existing.filter((row) => row.routeFk == null || !written.has(row.routeFk))
  const stored = writes.flatMap(([routeFk, { line }]) => (line == null ? [] : [{ ...line, routeFk }]))

  if (topo.blockFk != null) {
    await createUpdateEvent(db, {
      actorFk: user.id,
      metadata: stringifyTopoChange({ action: 'lines', topoId }),
      newEntity: { topo: stringifyTopoLines([...kept, ...stored].flatMap(drawn)) },
      object: { id: topo.blockFk, type: 'block' },
      oldEntity: { topo: stringifyTopoLines(existing.flatMap(drawn)) },
      regionFk: topo.regionFk,
    })
  }
}

/** Per route, the newest logged lines change of this topo that moved its path: its actor and time. */
async function lineChanges(
  db: Context['db'],
  blockId: null | number,
  topoId: number,
  routeFks: number[],
): Promise<Conflict[]> {
  const logged =
    blockId == null || routeFks.length === 0
      ? []
      : await db
          .select({
            at: schema.events.createdAt,
            by: schema.events.actorFk,
            new: schema.changes.newValue,
            old: schema.changes.oldValue,
          })
          .from(schema.changes)
          .innerJoin(schema.events, eq(schema.events.id, schema.changes.eventFk))
          .where(
            and(
              eq(schema.events.blockFk, blockId),
              eq(schema.events.metadata, stringifyTopoChange({ action: 'lines', topoId })),
              eq(schema.changes.columnName, 'topo'),
            ),
          )
          .orderBy(desc(schema.events.createdAt), desc(schema.events.id))
  const pathOf = (value: null | string, route: number) =>
    parseTopoLines(value).find((line) => line.routeFk === route)?.path ?? null
  return routeFks.map((line) => {
    const change = logged.find((row) => pathOf(row.old, line) !== pathOf(row.new, line))
    return { at: change?.at.toISOString() ?? null, by: change?.by ?? null, field: 'lines', line }
  })
}
