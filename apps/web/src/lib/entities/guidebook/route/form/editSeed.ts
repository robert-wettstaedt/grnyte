import { restoreFields, restoreList, type RefusedWrite } from '$lib/components/forms/seed/was'
import type * as z from '$lib/components/forms/validation/zod'
import { rowRef } from '$lib/entities/device/deviceId.svelte'
import { wasOf } from '@grnyte/shared/forms/was'
import { climberKey, type RouteDetail, type RouteFormInput, type updateRouteSchema } from '../model/dto'

type Seed = ReturnType<typeof routeEditSeed>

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

const sameSet = (a: string[], b: string[]) => [...a].sort().join('\n') === [...b].sort().join('\n')
const faKeys = (climbers: { name: string }[] = []) => climbers.map(climberKey)

/** The seeded value of every field this save changed; a list goes whole, so the server applies its diff (design D1). */
export function routeEditWas(
  seed: Seed,
  values: RouteFormInput,
): NonNullable<z.input<typeof updateRouteSchema>['was']> {
  return {
    ...wasOf(seed, values, ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']),
    ...(sameSet(faKeys(seed.firstAscensionists), faKeys(values.firstAscensionists))
      ? {}
      : { firstAscensionists: seed.firstAscensionists }),
    ...(sameSet(seed.tags, values.tags ?? []) ? {} : { tags: seed.tags }),
  }
}

/** A refused edit group (each write's args) laid on the device's route: the form values, and the route the fields
 *  seed their grade, rating, tags and climbers from. `was` stays the device's, from {@link routeEditSeed}. */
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
