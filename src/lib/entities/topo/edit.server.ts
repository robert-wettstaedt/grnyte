import * as schema from '$lib/db/schema'
import { blocks, files, routes, topoRoutes, topos } from '$lib/db/schema'
import { createUpdateEvent, insertEvent } from '$lib/entities/event/event.server'
import type { RemovalInput } from '$lib/entities/moderation/dto'
import { planRemoval } from '$lib/entities/moderation/subjects.server'
import { orderChanged } from '$lib/forms/fingerprint'
import { formError, type FormMessage } from '$lib/forms/schemas'
import type { Conflict } from '$lib/forms/was'
import type * as z from '$lib/forms/zod'
import type { Context } from '$lib/remote/authed.server'
import { LOCK, lockKey } from '$lib/remote/lock.server'
import { serialOf } from '$lib/remote/require.server'
import { error } from '@sveltejs/kit'
import { and, asc, desc, eq } from 'drizzle-orm'
import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js'
import { deleteFileRows, removeFileStorage } from '../file/cleanup.server'
import { parseTopoLines, stringifyTopoChange, stringifyTopoLines, type TopoAction } from './change'
import type { createTopoSchema, reorderToposSchema, replaceTopoImageSchema, saveTopoLinesSchema } from './dto'
import { topoLinesFingerprint, topoLinesWasFingerprint } from './fingerprint'
import { requireEditableTopo, requireEditableTopoBlock, requireEditableTopoWithFile } from './guards.server'
import { convertPathToPoints } from './mapper'
import { listedFirst } from './order'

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
 * Save the full line set for a topo in one shot: the batched dirty session's Save. Upserts each
 * line by `routeFk` (a route has at most one line per photo) and deletes lines no longer present.
 */
// fallow-ignore-next-line complexity -- the lines `was` and `known` checks and the upsert/erase pass share one transaction
export async function saveTopoLinesRow(
  { known, lines: sent, topoId, was, wasLines }: z.output<typeof saveTopoLinesSchema>,
  { db, user, userRegions }: Pick<Context, 'db' | 'user' | 'userRegions'>,
  refuse: (message: FormMessage, field: 'lines', conflicts: Conflict[]) => never,
) {
  const topo = await requireEditableTopo(db, userRegions, topoId)

  // Lines may only reference one of the block's own LIVE routes: regionFk is stamped from
  // the topo, so an unchecked routeFk would let a crafted call attach a foreign route, and a
  // soft-deleted route must not gain a fresh line (it is on its way out, see the delete loop).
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
  const uuidOf = new Map(blockRoutes.map((route) => [route.id, route.uuid]))
  const liveRouteIds = new Set(blockRoutes.filter((route) => route.deletedAt == null).map((route) => route.id))
  const lines = sent.map((line) => ({ ...line, routeFk: serialOf.get(line.routeFk) ?? 0 }))
  if (lines.some((line) => !liveRouteIds.has(line.routeFk))) {
    error(400, formError('topos_routeNotOnBlock'))
  }

  // Last-writer-wins dedupe: a payload with the same routeFk twice must not create two rows
  // for one route on one photo (the UI can't then remove the duplicate).
  const linesByRoute = new Map(lines.map((line) => [line.routeFk, line]))
  const desiredRoutes = new Set(linesByRoute.keys())

  const existing = await db.query.topoRoutes.findMany({ where: eq(topoRoutes.topoFk, topoId) })

  // A replacement, not a patch: the delete loop below drops every drawn line the submit omits, so
  // it has to prove which set it replaces. Read before the first write.
  //
  // Measured over the rows the EDITOR can see: path-less rows, soft-deleted routes' lines and
  // unparseable paths are all invisible there, so counting one would refuse that photo forever.
  // One predicate for the proof and the delete, so they can never measure different sets.
  const visible = (row: { path: null | string; routeFk: null | number }): row is { path: string; routeFk: number } =>
    row.routeFk != null &&
    liveRouteIds.has(row.routeFk) &&
    (row.path?.trim() ?? '') !== '' &&
    convertPathToPoints(row.path!).length > 0
  if (was == null) {
    const storedDrawn = existing.flatMap((row) => (visible(row) ? [row.routeFk] : []))
    const byUuid = storedDrawn.map((route) => uuidOf.get(route)!)
    if (known !== topoLinesFingerprint(storedDrawn) && known !== topoLinesFingerprint(byUuid)) {
      error(409, formError('topos_linesStale'))
    }
  } else {
    // Stored text as sent, so a resend finds its own lines and answers applied.
    const storedLines = existing.flatMap((row) => (visible(row) ? [row] : []))
    const stored = topoLinesWasFingerprint(storedLines)
    if (stored === topoLinesWasFingerprint([...linesByRoute.values()])) return
    const storedByUuid = topoLinesWasFingerprint(
      storedLines.map((row) => ({ ...row, routeFk: uuidOf.get(row.routeFk)! })),
    )
    if (was !== stored && was !== storedByUuid) {
      // A touched line conflicts when the stored one is neither what the editor captured nor what it sends.
      const storedPaths = new Map(existing.flatMap((row) => (visible(row) ? [[row.routeFk, row.path] as const] : [])))
      const conflicting = Object.entries(wasLines ?? {})
        .map(([route, path]) => [serialOf.get(/^\d+$/.test(route) ? Number(route) : route) ?? 0, path] as const)
        .filter(([route, path]) => {
          const now = storedPaths.get(route) ?? null
          return now !== path && now !== (linesByRoute.get(route)?.path ?? null)
        })
        .map(([route]) => route)
      refuse(formError('queued_fieldChanged'), 'lines', await lineChanges(db, topo.blockFk, topoId, conflicting))
    }
  }

  const existingByRoute = new Map(existing.map((row) => [row.routeFk, row]))

  for (const line of linesByRoute.values()) {
    const row = existingByRoute.get(line.routeFk)
    if (row == null || row.path !== line.path || row.topType !== line.topType) {
      // Unique on (topo, route): a concurrent save that inserted first becomes an update.
      await db
        .insert(topoRoutes)
        .values({
          path: line.path,
          regionFk: topo.regionFk,
          routeFk: line.routeFk,
          topoFk: topoId,
          topType: line.topType,
        })
        .onConflictDoUpdate({
          set: { path: line.path, topType: line.topType },
          target: [topoRoutes.topoFk, topoRoutes.routeFk],
        })
    }
  }

  // Delete only lines the user could see and remove: a `visible` line (non-empty, parseable path)
  // on a live route that is no longer in the set. Path-less association rows and rows for
  // soft-deleted routes are invisible in the editor, so leave them (a path-less row would be
  // hard-deleted out from under `deleteRoute`; a deleted route's line must survive for restore).
  const erased = (row: { path: null | string; routeFk: null | number }) =>
    visible(row) && !desiredRoutes.has(row.routeFk)

  for (const row of existing) {
    if (erased(row)) {
      await db.delete(topoRoutes).where(eq(topoRoutes.id, row.id))
    }
  }

  // The lines this photo carried before and after, which is the one topo change that has a
  // real before/after pair. `createUpdateEvent` writes only when the two differ (so a
  // Save that moved nothing logs nothing) and folds a second save within the window into
  // the first row, keeping its original `oldValue`: draw, save, redraw, save reads as one
  // change from where the photo started to where it ended up.
  //
  // The after side is the rows this call LEAVES BEHIND rather than the payload it was
  // handed, and neither side is filtered by what is live. A route soft-deleted between two
  // saves drops out of the editor and out of the second payload, but its line row survives
  // (the loop above skips it), so reading the payload would report it as erased. Under the
  // fold that reaches a reader: the first row keeps an `oldValue` that still names the
  // route, and the card grows a red "Erased X" chip for an erase nobody performed.
  const routeNames = new Map(blockRoutes.map((route) => [route.id, route.name]))
  const drawn = (line: { path: null | string; routeFk: null | number; topType: string }) =>
    line.routeFk != null && line.path != null && line.path.trim() !== ''
      ? [{ name: routeNames.get(line.routeFk) ?? '', path: line.path, routeFk: line.routeFk, topType: line.topType }]
      : []

  // The upserted lines speak for the rows they replaced, so those are dropped from the kept set.
  const kept = existing.filter((row) => !erased(row) && !(row.routeFk != null && desiredRoutes.has(row.routeFk)))

  if (topo.blockFk != null) {
    await createUpdateEvent(db, {
      actorFk: user.id,
      metadata: stringifyTopoChange({ action: 'lines', topoId }),
      newEntity: { topo: stringifyTopoLines([...kept, ...linesByRoute.values()].flatMap(drawn)) },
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
