import { regions } from '$lib/db/schema'
import { formError, type FormMessage } from '$lib/forms/schemas'
import { fieldEdit, type Conflict } from '$lib/forms/was'
import type * as z from '$lib/forms/zod'
import type { Context } from '$lib/remote/authed.server'
import { error, invalid } from '@sveltejs/kit'
import { eq } from 'drizzle-orm'
import type { regionMapLayersSchema, regionTagSchema, renameRegionTagSchema, updateRegionSchema } from './dto'
import { canEditRegion, canReadRegion } from './permissions'
import { mapLayersFingerprint } from './settings'
import { currentValue, lockRegionSettings, writableKey, writeRegionSettings, type WritableKey } from './settings.server'
import { addTag, removeTag, renameTag } from './tags.server'
import { MAX_TAGS } from './tagVocabulary'

export type Refuse = (message: FormMessage, field?: string, conflicts?: Conflict[]) => never

type Caller = Pick<Context, 'db' | 'userRegions'>

/** Add a word to a region's route-tag vocabulary. Tagged on nothing until somebody applies it. */
export async function addRegionTagRow({ name, regionFk }: z.output<typeof regionTagSchema>, ctx: Caller) {
  const writable = await lockEditableTags(ctx, regionFk)
  const stored = currentValue(writable)

  // Nothing else catches this: a jsonb array has no unique constraint.
  if (stored.includes(name)) {
    error(409, formError('regions_tagDuplicate'))
  }

  if (stored.length >= MAX_TAGS) {
    error(409, formError('regions_tagsTooMany', { count: MAX_TAGS }))
  }

  assertWritten(await addTag(ctx.db, writable, name))
}

/** Throws unless the caller may administer `regionFk`. */
export function assertCanEdit({ userRegions }: Pick<Context, 'userRegions'>, regionFk: number) {
  if (!canEditRegion(userRegions, regionFk)) {
    error(403, formError('form_noPermission'))
  }
}

/** Throws unless the caller is a reading member of `regionFk`. For the reads every member is
 *  entitled to, as opposed to the administrative ones {@link assertCanEdit} guards. */
export function assertIsMember({ userRegions }: Pick<Context, 'userRegions'>, regionFk: number) {
  if (!canReadRegion(userRegions, regionFk)) {
    error(403, formError('form_noPermission'))
  }
}

/** Retire a tag, deleting it from every route that carries it. See {@link removeTag}. */
export async function removeRegionTagRow({ name, regionFk }: { name: string; regionFk: number }, ctx: Caller) {
  const writable = await lockEditableTags(ctx, regionFk)
  const stored = currentValue(writable)

  // The delete underneath is unconditional, so a name this region does not have would take
  // real junction rows with it.
  if (!stored.includes(name)) {
    error(404, formError('regions_tagGone'))
  }

  assertWritten(await removeTag(ctx.db, writable, name))
}

/** Rename a tag, carrying it onto every route already tagged with it. See {@link renameTag}. */
export async function renameRegionTagRow({ from, regionFk, to }: z.output<typeof renameRegionTagSchema>, ctx: Caller) {
  const writable = await lockEditableTags(ctx, regionFk)
  const stored = currentValue(writable)

  if (!stored.includes(from)) {
    error(404, formError('regions_tagGone'))
  }

  if (from === to) {
    return
  }

  if (stored.includes(to)) {
    error(409, formError('regions_tagDuplicate'))
  }

  assertWritten(await renameTag(ctx.db, writable, from, to))
}

/**
 * Replace a region's WMS map overlays. Removing them all is legitimate, so an empty submission is
 * indistinguishable from a form that rendered before its data arrived: the payload has to prove
 * which layers it replaces. A fingerprint and not a count, because a delete plus an add leaves
 * three as three.
 */
export async function updateRegionMapLayersRow(
  { id, known, mapLayers }: z.output<typeof regionMapLayersSchema>,
  ctx: Caller,
) {
  const { db } = ctx

  // Membership first, so a non-admin is told so: the lock cannot say, since Postgres applies the
  // update policy to `for update` and a non-admin simply sees no row.
  if (!canEditRegion(ctx.userRegions, id)) {
    invalid(formError('form_noPermission'))
  }

  // Locked, not merely read. Also what makes a missing row safe: an absent blob reads as complete
  // and empty, so a matching `known` once answered a write against nothing with a success.
  const locked = await lockRegionSettings(db, id)
  if (locked == null) {
    invalid(formError('regions_notFound'))
  }

  // Two refusals, two answers: an unreadable blob is not "someone else changed this", and that
  // message would send the admin round a loop reopening cannot leave.
  const writable = writableKey(locked, 'mapLayers')
  if (writable == null) {
    invalid(formError('regions_mapLayersUnreadableBody'))
  }

  // The lock stops a concurrent writer; this stops a stale HUMAN, whose form rendered before
  // somebody else's save. Holding the row says nothing about what was on their screen.
  if (mapLayersFingerprint(currentValue(writable)) !== known) {
    invalid(formError('regions_mapLayersStale'))
  }

  if ((await writeRegionSettings(db, writable, mapLayers)) === 'zero') {
    // The row went away, or an admin was demoted mid-request. Both read as gone here; the next
    // request re-reads `userRegions` and refuses with `form_noPermission`.
    invalid(formError('regions_notFound'))
  }
}

export async function updateRegionRow(
  { id, name, was }: z.output<typeof updateRegionSchema>,
  { db, userRegions }: Caller,
  refuse: Refuse,
) {
  if (!canEditRegion(userRegions, id)) {
    invalid(formError('form_noPermission'))
  }

  // Locked, so two renames from the same name cannot both pass `fieldEdit`. Under RLS an invisible region is not found.
  const [stored] = await db.select({ name: regions.name }).from(regions).where(eq(regions.id, id)).for('update')
  if (stored == null) {
    error(404, formError('regions_notFound'))
  }
  const { conflicting, writes } = fieldEdit(stored, { name }, was)
  // Region writes log no event, so the note names no one.
  if (conflicting.length > 0) refuse(formError('queued_fieldChanged'), 'name', [{ at: null, by: null, field: 'name' }])
  if (writes.length === 0) return
  await db.update(regions).set({ name }).where(eq(regions.id, id))

  // No event row: object columns have no 'region' member, and the feed renders content changes.
}

/** Throws unless a settings write actually landed. Silence was the old behaviour and the worst
 *  one: the junction rows had already moved, so a retired tag vanished while the screen showed it. */
function assertWritten(outcome: 'ok' | 'zero') {
  if (outcome === 'zero') {
    error(404, formError('regions_notFound'))
  }
}

/**
 * Lock the region's row and return permission to rewrite its vocabulary, which comes back on the
 * proof rather than from `ctx.userRegions`: the hook parses that on another connection, so two
 * admins adding a tag at once each wrote a stale copy back and the second erased the first's word.
 *
 * Membership is checked before the lock, which cannot tell "gone" from "not allowed".
 */
async function lockEditableTags(ctx: Caller, regionFk: number): Promise<WritableKey<'tags'>> {
  assertCanEdit(ctx, regionFk)

  const locked = await lockRegionSettings(ctx.db, regionFk)
  if (locked == null) {
    error(404, formError('regions_notFound'))
  }

  // Refused before any junction row moves. A blob this build cannot read whole would have its
  // real tags permanently replaced by whatever was readable.
  const writable = writableKey(locked, 'tags')
  if (writable == null) {
    error(409, formError('regions_tagsUnreadable'))
  }

  return writable
}
