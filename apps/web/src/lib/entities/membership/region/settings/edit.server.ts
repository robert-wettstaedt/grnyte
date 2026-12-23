import { fieldEdit } from '$lib/components/forms/seed/was'
import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import type { MergeRefuse } from '$lib/entities/guidebook/merge/model/pair.server'
import { forecastCells, forecastLinks, forecastRecords, regions } from '$lib/infra/db/schema/schema'
import type { Context } from '$lib/infra/remote/access/authed.server'
import { canEditRegion, canReadRegion } from '@grnyte/shared/entities/membership/region/permissions'
import { mapLayerKey, type MapLayer } from '@grnyte/shared/map/layers/stored'
import { error, invalid } from '@sveltejs/kit'
import { eq } from 'drizzle-orm'
import type {
  regionForecastSchema,
  regionMapLayersSchema,
  regionTagSchema,
  renameRegionTagSchema,
  updateRegionSchema,
} from '../model/dto'
import { sameLayer, type RegionSettings } from './settings'
import { currentValue, lockRegionSettings, writableKey, writeRegionSettings, type WritableKey } from './settings.server'
import { addTag, removeTag, renameTag } from './tags.server'
import { MAX_TAGS } from './tagVocabulary'

type Caller = Pick<Context, 'db' | 'userRegions'>

/** Add a word to a region's route-tag vocabulary. Tagged on nothing until somebody applies it. */
export async function addRegionTagRow({ name, regionFk }: z.output<typeof regionTagSchema>, ctx: Caller) {
  const writable = await lockEditable(ctx, regionFk, 'tags', 'regions_tagsUnreadable')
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

/** What switching the forecast off removes. Privileged: the tables have no delete policy, so as the caller this
 *  would delete nothing and say nothing. The day's request count stays, or a switch would reset the budget. */
export async function dropRegionForecast(db: Context['db'], regionFk: number) {
  for (const table of [forecastRecords, forecastLinks, forecastCells]) {
    await db.delete(table).where(eq(table.regionFk, regionFk))
  }
}

/** Retire a tag, deleting it from every route that carries it. See {@link removeTag}. */
export async function removeRegionTagRow({ name, regionFk }: { name: string; regionFk: number }, ctx: Caller) {
  const writable = await lockEditable(ctx, regionFk, 'tags', 'regions_tagsUnreadable')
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
  const writable = await lockEditable(ctx, regionFk, 'tags', 'regions_tagsUnreadable')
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

/** Switch a region's forecast on or off. Its rows go with {@link dropRegionForecast}. */
export async function setRegionForecastRow({ on, regionFk }: z.output<typeof regionForecastSchema>, ctx: Caller) {
  const writable = await lockEditable(ctx, regionFk, 'forecast', 'regions_forecastUnreadable')
  assertWritten(await writeRegionSettings(ctx.db, writable, on))
}

/** Add, edit or remove one of a region's map layers: a layer is known by its address, and one changed
 *  or removed since the form loaded is a conflict. Every other layer is written back as stored. */
// fallow-ignore-next-line complexity -- one branch per add, edit, remove, resend and conflict case
export async function updateRegionMapLayersRow(
  { id, layer, was }: z.output<typeof regionMapLayersSchema>,
  ctx: Caller,
  refuse: MergeRefuse,
) {
  const { db } = ctx

  // Membership first, so a non-admin is told so: the lock cannot say, since Postgres applies the
  // update policy to `for update` and a non-admin simply sees no row.
  if (!canEditRegion(ctx.userRegions, id)) {
    invalid(formError('form_noPermission'))
  }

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

  const stored = currentValue(writable)
  const at = was == null ? -1 : stored.findIndex((row) => mapLayerKey(row) === mapLayerKey(was))
  const target = stored[at]
  const conflict = () => refuse(formError('queued_fieldChanged'), 'layer', [{ at: null, by: null, field: 'layer' }])

  let next: MapLayer[]
  if (layer == null) {
    // Already gone, by a resend or by someone else.
    if (target == null) return
    if (!sameLayer(target, was!)) conflict()
    next = stored.filter((_, index) => index !== at)
  } else {
    // Applied: a resend, or an edit that moved the address and so has no `target` after it applied.
    if (target == null ? stored.some((row) => sameLayer(row, layer)) : sameLayer(target, layer)) return
    if (was != null && (target == null || !sameLayer(target, was))) conflict()
    if (stored.some((row, index) => index !== at && mapLayerKey(row) === mapLayerKey(layer))) {
      refuse(formError('regions_mapLayerDuplicate'), 'layer.url')
    }
    next = target == null ? [...stored, layer] : stored.map((row, index) => (index === at ? layer : row))
  }

  if ((await writeRegionSettings(db, writable, next)) === 'zero') {
    // The row went away, or an admin was demoted mid-request. Both read as gone here; the next
    // request re-reads `userRegions` and refuses with `form_noPermission`.
    invalid(formError('regions_notFound'))
  }
}

export async function updateRegionRow(
  { id, name, was }: z.output<typeof updateRegionSchema>,
  { db, userRegions }: Caller,
  refuse: MergeRefuse,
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
 * Lock the region's row and return permission to rewrite one key, whose value comes back on the
 * proof rather than from `ctx.userRegions`: the hook parses that on another connection, so two
 * admins adding a tag at once each wrote a stale copy back and the second erased the first's word.
 *
 * Membership is checked before the lock, which cannot tell "gone" from "not allowed".
 */
async function lockEditable<K extends keyof RegionSettings>(
  ctx: Caller,
  regionFk: number,
  key: K,
  unreadable: Parameters<typeof formError>[0],
): Promise<WritableKey<K>> {
  assertCanEdit(ctx, regionFk)

  const locked = await lockRegionSettings(ctx.db, regionFk)
  if (locked == null) {
    error(404, formError('regions_notFound'))
  }

  // Refused before any junction row moves. A blob this build cannot read whole would have its
  // real value permanently replaced by whatever was readable.
  const writable = writableKey(locked, key)
  if (writable == null) {
    error(409, formError(unreadable))
  }

  return writable
}
