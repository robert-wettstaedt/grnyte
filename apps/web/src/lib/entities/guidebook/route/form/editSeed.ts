import { rowRef } from '$lib/entities/device/deviceId.svelte'
import { climberKey } from '@grnyte/shared/entities/guidebook/route/climbers'
import { restoreFields, restoreList, type RefusedWrite } from '@grnyte/shared/forms/was'
import type { RouteDetail, RouteFormInput } from '../model/dto'

/** What a route edit form loads, in the shape its inputs hold. Also the basis of its `was`. */
export function routeEditSeed(route: RouteDetail) {
  return {
    blockId: String(route.blockFk),
    description: route.description,
    firstAscensionists: route.firstAscents.map(({ name, userFk }) => ({
      name,
      userFk: userFk == null ? '' : String(userFk),
    })),
    firstAscentYear: route.firstAscentYear == null ? '' : String(route.firstAscentYear),
    gradeFk: route.rawGradeFk == null ? '' : String(route.rawGradeFk),
    id: rowRef(route),
    name: route.rawName,
    // 0 is unrated, which the rating field holds as ''.
    rating: route.rawRating ? String(route.rawRating) : '',
    tags: [...route.tags],
  } satisfies Partial<RouteFormInput>
}

/** What names an entry of the form's lists. */
export const ROUTE_LISTS = { firstAscensionists: climberKey, tags: String }

/** A refused edit group (each write's args) laid on the device's route: the form values, and the route the fields
 *  seed their grade, rating, tags and climbers from. */
export function routeRestore(route: RouteDetail, parsed: RefusedWrite[]) {
  const device = routeEditSeed(route)
  const values = {
    ...restoreFields(device, parsed, ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']),
    firstAscensionists: restoreList(device.firstAscensionists, parsed, 'firstAscensionists', climberKey),
    tags: restoreList(device.tags, parsed, 'tags'),
  }
  const shown: RouteDetail = {
    ...route,
    firstAscents: values.firstAscensionists.map(({ name, userFk }) => ({
      name,
      userFk: userFk ? Number(userFk) : undefined,
    })),
    rawGradeFk: values.gradeFk ? Number(values.gradeFk) : undefined,
    rawRating: values.rating ? Number(values.rating) : 0,
    tags: values.tags,
  }
  return { route: shown, values }
}
