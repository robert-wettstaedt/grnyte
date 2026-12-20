import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import type { BlockListItem } from '$lib/entities/guidebook/block/model/dto'
import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
import type { UserListItem } from '$lib/entities/membership/user/model/dto'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { EntityCandidate } from './search.svelte'

/**
 * The context line under an entity row: an optional leading region crumb, then the
 * containment chain, with blanks dropped.
 *
 * Exported so the `?q=` results page builds the same line as the dropdown. Every segment is a
 * `DisplayName` minted by its mapper, so absent is the only case left to drop: it used to drop
 * empty ones too, which made a nameless area vanish rather than read "Unnamed".
 *
 * Not `crumb is DisplayName`: a user-defined predicate ASSERTS the narrowing, laundering a raw
 * string exactly like a cast. The inferred predicate does not.
 */
export function entityCrumbs(
  region: DisplayName | undefined,
  rest: Array<DisplayName | null | undefined>,
): DisplayName[] {
  return [region, ...rest].filter((crumb) => crumb != null)
}

/**
 * Maps entity DTOs to search candidates, for readers that go through the entity functions (recent items,
 * references, the search).
 * `regionCrumb` names a region in the crumbs, as there.
 */
export function entityItemMappers(regionCrumb?: (regionFk: number) => DisplayName | undefined) {
  const region = (regionFk: null | number | undefined) => (regionFk == null ? undefined : regionCrumb?.(regionFk))
  const crumbs = (regionFk: null | number | undefined, rest: Array<DisplayName | null | undefined>) =>
    entityCrumbs(region(regionFk), rest)

  return {
    areas: (area: AreaDetail): EntityCandidate => ({
      context: crumbs(area.regionFk, [area.areas.at(-1)?.name]),
      id: area.id,
      label: area.name,
      type: 'areas',
    }),

    blocks: (block: BlockListItem): EntityCandidate => ({
      context: crumbs(block.regionFk, [block.areas.at(-1)?.name]),
      id: block.id,
      label: block.name,
      type: 'blocks',
    }),

    routes: (route: RouteListItem): EntityCandidate => ({
      context: crumbs(route.regionFk, [route.areaName, route.blockName]),
      id: route.id,
      label: route.name,
      type: 'routes',
    }),

    users: (user: UserListItem): EntityCandidate => ({
      // A user isn't in one place, so its crumb is the region(s) it shares with the searcher: only shown when
      // `regionCrumb` opts in.
      context: crumbs(
        null,
        user.regionFks.map((regionFk) => regionCrumb?.(regionFk)),
      ),
      id: user.id,
      label: user.username,
      type: 'users',
    }),
  }
}
