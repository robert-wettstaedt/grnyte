import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
import type { MessageKey } from '$lib/ui/i18n/message'
import { resolved } from '@grnyte/shared/entities/device/mergeFields'

export type MergeKind = 'areas' | 'blocks' | 'routes'

/** One side of a merge as the sheet compares it: the stored values, never the display fallbacks. */
export interface MergeSide {
  crumbs: string[]
  fields: Record<string, unknown>
  /** For a block, its pin: the location field picks between two of these. */
  geolocation?: { id: number; lat: number; long: number }
  id: number
  name: string
  /** The parent its siblings share: the area of an area or block, the block of a route. */
  parentId: null | number
  regionFk: number
  /** What a queued merge names it by, so a row made offline works too. */
  uuid: string
}

/** The fields each level asks about, in the order the sheet lists them, with their labels. */
export const MERGE_FIELDS: Record<MergeKind, readonly { key: string; label: MessageKey }[]> = {
  areas: [
    { key: 'name', label: 'events_fieldName' },
    { key: 'description', label: 'events_fieldDescription' },
  ],
  blocks: [
    { key: 'name', label: 'events_fieldName' },
    { key: 'description', label: 'events_fieldDescription' },
    { key: 'geolocationFk', label: 'events_fieldLocation' },
  ],
  routes: [
    { key: 'name', label: 'events_fieldName' },
    { key: 'gradeFk', label: 'events_fieldGrade' },
    { key: 'description', label: 'events_fieldDescription' },
    { key: 'firstAscentYear', label: 'events_fieldFirstAscentYear' },
    { key: 'rating', label: 'events_fieldRating' },
  ],
}

export const crumbs = (row: { areas: { name: string }[] }) => row.areas.map((ancestor) => ancestor.name)

export const areaSide = (area: AreaDetail): MergeSide => ({
  crumbs: crumbs(area),
  fields: { description: area.description, name: area.rawName },
  id: area.id,
  name: area.name,
  parentId: area.parentFk ?? null,
  regionFk: area.regionFk,
  uuid: area.uuid,
})

export const blockSide = (block: BlockDetail): MergeSide => ({
  crumbs: crumbs(block),
  fields: { description: block.description, geolocationFk: block.geolocation?.id ?? null, name: block.rawName },
  geolocation: block.geolocation,
  id: block.id,
  name: block.name,
  parentId: block.areaFk,
  regionFk: block.regionFk,
  uuid: block.uuid,
})

/** The set grade, never the community one, and no rating as null rather than 0 stars. */
export const routeSide = (route: RouteDetail): MergeSide => ({
  crumbs: [route.areaName, route.blockName].filter((crumb) => crumb != null),
  fields: {
    description: route.description,
    firstAscentYear: route.firstAscentYear ?? null,
    gradeFk: route.rawGradeFk ?? null,
    name: route.rawName,
    rating: route.rawRating === 0 ? null : route.rawRating,
  },
  id: route.id,
  name: route.name,
  parentId: route.blockFk,
  regionFk: route.regionFk,
  uuid: route.uuid,
})

/** A merge's args: both rows by uuid, and the survivor's shown value of each field the server's patch overwrites
 *  (`resolved`), so a field changed since refuses it. */
export function mergeArgs(kind: MergeKind, source: MergeSide, survivor: MergeSide, values: Record<string, unknown>) {
  const keys = MERGE_FIELDS[kind].map((field) => field.key)
  const patched = Object.keys(resolved(survivor.fields, source.fields, keys, values))
  const was = Object.fromEntries(patched.map((key) => [key, survivor.fields[key] ?? null]))
  if (!('geolocationFk' in values)) return { sourceId: source.uuid, survivorId: survivor.uuid, values, was }
  // A geolocation made on the device has a negative id the server never sees, so it is named by side.
  const { geolocationFk, ...rest } = values
  const geolocationFrom = geolocationFk === survivor.fields.geolocationFk ? 'survivor' : 'source'
  // shortcut: a device-made survivor geolocation goes unchecked; upgrade if geolocations get a uuid.
  if (typeof was.geolocationFk === 'number' && was.geolocationFk < 0) delete was.geolocationFk
  return { sourceId: source.uuid, survivorId: survivor.uuid, values: { ...rest, geolocationFrom }, was }
}
