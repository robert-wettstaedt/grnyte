import { userAscentList } from '$lib/entities/logbook/ascent/model/resources.svelte'
import { userFavoriteList } from '$lib/entities/logbook/favorite/model/resources.svelte'
import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import type { ParsedRouteFilter } from '@grnyte/shared/map/explore/filter'
import { ownRoutes } from '@grnyte/shared/map/explore/own'
import type { QueryPhase } from '@grnyte/shared/sync/phase'

/**
 * Routes matching the current filter. Combines a server-side route query with
 * the ascent-status and favorites filters, which Zero can't express
 * (`not(exists())` / polymorphic favorites) and so run client-side against the
 * signed-in user's ascents and favorited routes.
 *
 * @param routes the server-filtered route resource: `routeMapList` (slim rows,
 *   the map) or `routeList` (full list items, the area routes sheet).
 * @param filter reactive getter for the parsed URL filter.
 * @param userId reactive getter for the signed-in user's id.
 */
export function filteredRouteList<T extends { id: number }>(
  routes: QueryResource<T[]>,
  filter: () => ParsedRouteFilter,
  userId: () => number | undefined,
): QueryResource<T[]> {
  // The user's ascents/favorites only sync while their respective filter is on.
  const userAscents = userAscentList(userId, () => filter().ascentStatus != null)
  const userFavorites = userFavoriteList(userId, () => filter().favoritesOnly)

  const keeps = $derived(
    ownRoutes(
      filter(),
      userAscents.data,
      userFavorites.data.map((favorite) => favorite.routeId),
    ),
  )
  // The same array while neither is on, so the markers it feeds do not flash.
  const data = $derived(
    filter().ascentStatus == null && !filter().favoritesOnly
      ? routes.data
      : routes.data.filter((route) => keeps(route.id)),
  )

  // The client-side filters read the user's ascents and favorites, so the result is only whole once
  // those are too.
  const settled = $derived(
    routes.phase.kind === 'answered' &&
      (filter().ascentStatus == null || userAscents.phase.kind === 'answered') &&
      (!filter().favoritesOnly || userFavorites.phase.kind === 'answered'),
  )

  return {
    get data() {
      return data
    },
    // The routes' own phase, held back from `answered` until the lists the filters read are too.
    // Empty reflects the *filtered* result, so filters removing every route still show the empty state.
    get phase(): QueryPhase {
      const base = routes.phase
      if (base.kind !== 'answered' && base.kind !== 'arriving' && base.kind !== 'partial') {
        return base
      }
      if (settled || (base.kind === 'answered' && base.empty)) {
        return { empty: data.length === 0, kind: 'answered' }
      }
      return isOnline() ? { kind: 'arriving' } : { kind: 'partial' }
    },
  }
}
