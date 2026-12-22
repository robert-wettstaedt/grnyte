import type { IconName } from '$lib/components/display/visual/Icon/icons'
import { areaList } from '$lib/entities/guidebook/area/model/resources.svelte'
import { blockList } from '$lib/entities/guidebook/block/model/resources.svelte'
import { routeList } from '$lib/entities/guidebook/route/model/resources.svelte'
import { userList } from '$lib/entities/membership/user/model/resources.svelte'
import type { DisplayName } from '$lib/entities/ref/displayName'
import type { EntityKind } from '$lib/entities/ref/href'
import { m } from '$lib/paraglide/messages'
import { expectingMore, type QueryPhase } from '$lib/sync/resource/resource.svelte'
import { quietly } from '$lib/ui/connectivity/pill.svelte'
import { entityItemMappers } from './entityItems'

/** A lightweight entity reference: the shape the `@` picker suggests and inserts. */
export interface EntityItem {
  id: number
  label: string
  type: EntityType
}

/** The searchable/linkable entity kinds. Markdown `!type:id!` references spell the same
 *  kinds on their own, as `ReferenceType` in the shared library: a new kind goes in both.
 *
 *  Narrowed from {@link EntityKind} rather than spelled again, so the two cannot drift. */
export type EntityType = Extract<EntityKind, 'areas' | 'blocks' | 'routes' | 'users'>

/** Leading icon per entity type. Shared by the `@` picker list, the search-bar
 *  dropdown and the search-results page so their row visuals can't drift. */
export const ENTITY_TYPE_ICON: Record<EntityType, IconName> = {
  areas: 'area',
  blocks: 'block',
  routes: 'route',
  users: 'user',
}

/** A picker candidate: an entity plus an optional context line (one crumb, or a crumb path). */
export interface EntityCandidate extends EntityItem {
  context?: string | string[]
}

/** One rendered section of a candidate list: the live search groups by entity type,
 *  the flyout's recent/new sections mix types under one heading. */
export interface EntityGroup {
  items: EntityCandidate[]
  /** Stable list key. */
  key: string
  /** Section heading, already localised. */
  label: string
  /** When set, the heading carries a Clear button wired to this. Only a section built
   *  from something persisted (the viewed-entity list) has anything to clear. */
  onclear?: () => void
}

/** Localised section heading per entity type. Shared by the same lists. */
export function entityGroupLabel(type: EntityType): string {
  switch (type) {
    case 'areas':
      return m.editor_groupAreas()
    case 'blocks':
      return m.editor_groupBlocks()
    case 'routes':
      return m.editor_groupRoutes()
    case 'users':
      return m.editor_groupPeople()
  }
}

// Section order in the dropdown and the per-section cap: each type reads only this many hits in full.
const GROUP_ORDER: EntityType[] = ['users', 'areas', 'blocks', 'routes']
const PER_GROUP_LIMIT = 6

export type SearchOutcome = 'answered' | 'error' | 'pending' | 'unavailable'

interface EntitySearchOptions {
  /** Per-type row cap; defaults to {@link PER_GROUP_LIMIT}. */
  limit?: number
  /** Only query while the picker is open. */
  open: () => boolean
  /** Current query (the text typed after the `@` trigger, or into the search bar). */
  query: () => string
  /**
   * When set, prepends a region name to each candidate's crumbs: used by the
   * global search when the signed-in user spans more than one region. Returning
   * `undefined` (or omitting the option) leaves crumbs untouched.
   */
  regionCrumb?: (regionFk: number) => DisplayName | undefined
  /** Regions to search users within; empty hides the People group. */
  regionFks: () => number[]
}

/**
 * The query text, settled. Closing clears it, so a reopened picker never registers the previous
 * term; typing waits, because only the value that is still there is worth a round trip.
 *
 * The getter reads nothing but `settled`. Deriving it from `query` would put `query` in the REQUEST's
 * dependencies, and `createResource` rebuilds on a dependency changing rather than on the value
 * changing, leaking the $effect.root each discarded `Query` opened.
 *
 * No leading edge: the queries register during render and this lands a tick later, so publishing
 * the first character early adds a term rather than replacing the empty one. Measured, not assumed.
 */
export function debouncedQuery(query: () => string, ms: number, open: () => boolean): () => string {
  let settled = $state(query())

  // Deliberately never reads `settled`, so writing it cannot re-trigger this effect.
  $effect(() => {
    // Clearing on CLOSE rather than on reopen is what keeps the stale term from ever being read:
    // reopening is a later gesture, so this has long since landed by then.
    const next = open() ? query() : ''

    if (next === '') {
      settled = ''
      return
    }

    const timer = setTimeout(() => (settled = next), ms)
    return () => clearTimeout(timer)
  })

  return () => settled
}

/**
 * Reactive entity search over the synced rows: each type matches its bare rows in JS and reads only its first
 * `limit` hits in full. Nothing runs (and no user list is read) until the caller opens it.
 */
export function entitySearch({ limit, open, query, regionCrumb, regionFks }: EntitySearchOptions) {
  const perGroup = limit ?? PER_GROUP_LIMIT
  const map = entityItemMappers(regionCrumb)

  // Quietly: a search list has its own loading state, so it never holds the screen's pill.
  const { areas, blocks, routes, users } = quietly(() => ({
    areas: areaList(() => ({ content: query(), limit: perGroup }), { enabled: open }),
    blocks: blockList(() => ({ content: query(), limit: perGroup }), { enabled: open }),
    routes: routeList(() => ({ content: query(), pageSize: perGroup, sort: 'rating', sortOrder: 'desc' }), {
      enabled: open,
    }),
    users: userList(() => ({ content: query(), limit: perGroup, regionFks: regionFks() }), {
      enabled: () => open() && regionFks().length > 0,
    }),
  }))

  // The groups this term has shown so far, in the order they first did. Plain variables: they are
  // bookkeeping read while rendering, never a reason to render again.
  let placed: EntityType[] = []
  let placedTerm: string | undefined
  let shown: EntityGroup[] = []
  let shownTerm = ''
  // `groups` is read only while open, so a close is seen here: the next opening starts from nothing.
  $effect(() => {
    if (open()) return
    shown = []
    shownTerm = ''
  })

  const candidates = $derived<Record<EntityType, EntityCandidate[]>>({
    areas: areas.data.map(map.areas),
    blocks: blocks.data.map(map.blocks),
    routes: routes.data.map(map.routes),
    users: users.data.map(map.users),
  })

  return {
    /** Flattened candidates in display order: drives keyboard navigation. */
    get flat(): EntityCandidate[] {
      return this.groups.flatMap((group) => group.items)
    },

    /** Non-empty groups, in the order they arrived for this term (already filtered + capped). */
    get groups(): EntityGroup[] {
      const all = candidates
      if (placedTerm !== query()) {
        placed = []
        placedTerm = query()
      }
      // Local reads answer a frame apart: a term's first groups wait until none has nothing on hand, so they take
      // the usual order rather than arrival order. The previous term's groups stay up meanwhile.
      const loading = sources(areas, blocks, routes, users, regionFks().length > 0).some(
        (phase) => phase.kind === 'loading',
      )
      // Only for the same search typed on: another term, or a reopen, never sees the previous results.
      const term = query()
      if (placed.length === 0 && loading) {
        const related = term.startsWith(shownTerm) || shownTerm.startsWith(term)
        return open() && shownTerm !== '' && term !== '' && related ? shown : []
      }
      shownTerm = term
      placed = placeGroups(
        placed,
        GROUP_ORDER.filter((type) => all[type].length > 0),
      )
      shown = placed
        .filter((type) => all[type].length > 0)
        .map((type) => ({ items: all[type], key: type, label: entityGroupLabel(type) }))
      return shown
    },

    /** What an empty result means; see {@link searchOutcome}. */
    get outcome(): SearchOutcome {
      return searchOutcome(sources(areas, blocks, routes, users, regionFks().length > 0))
    },

    /**
     * Best-effort synchronous label lookup for rehydrating `!type:id!` tokens
     * from whatever the picker currently has loaded. Reliable id→name resolution
     * on load belongs to the render resolver (`markdownReferences`), not here.
     */
    resolveLabel(type: EntityType, id: string): string | undefined {
      const numericId = Number(id)
      return candidates[type].find((item) => item.id === numericId)?.label
    },
  }
}

/** Where each result group goes: shown ones keep their place and a later one goes below them, never
 *  above the rows being read. Groups arriving together take the usual section order. */
export function placeGroups(placed: readonly EntityType[], present: readonly EntityType[]): EntityType[] {
  return [...placed, ...GROUP_ORDER.filter((type) => present.includes(type) && !placed.includes(type))]
}

/** One verdict for every search surface: "no matches" only once every source answered. */
export function searchOutcome(phases: readonly QueryPhase[]): SearchOutcome {
  if (phases.some(expectingMore)) return 'pending'
  if (phases.some((phase) => phase.kind === 'error')) return 'error'
  return phases.every((phase) => phase.kind === 'answered') ? 'answered' : 'unavailable'
}

/** The phases a search waits on. Users only with a region to search, otherwise that query never runs. */
export function sources(
  areas: { phase: QueryPhase },
  blocks: { phase: QueryPhase },
  routes: { phase: QueryPhase },
  users: { phase: QueryPhase },
  withUsers: boolean,
): QueryPhase[] {
  return [areas, blocks, routes, ...(withUsers ? [users] : [])].map(({ phase }) => phase)
}
