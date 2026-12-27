import type { EventObjectType } from '#entities/feed/event/object'
import { fileParent } from '#entities/guidebook/file/parent'

/**
 * The one hop up from an event's object: an area's parent, a block's area, a route's block, an
 * ascent's route, and whatever a file landed on.
 */
export function eventParentRef(fks: {
  areaParentFk: null | number | undefined
  ascentRouteFk: null | number | undefined
  blockAreaFk: null | number | undefined
  file: null | Parameters<typeof fileParent>[0] | undefined
  routeBlockFk: null | number | undefined
}): undefined | { id: number | string; type: EventObjectType } {
  if (fks.areaParentFk != null) return { id: fks.areaParentFk, type: 'area' }
  if (fks.blockAreaFk != null) return { id: fks.blockAreaFk, type: 'area' }
  if (fks.routeBlockFk != null) return { id: fks.routeBlockFk, type: 'block' }
  if (fks.ascentRouteFk != null) return { id: fks.ascentRouteFk, type: 'route' }
  if (fks.file != null) return fileParent(fks.file)

  // A user has none: a person's region membership is not a place.
  return undefined
}
