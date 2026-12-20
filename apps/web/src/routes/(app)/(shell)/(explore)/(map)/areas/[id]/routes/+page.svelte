<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import RouteList from '$lib/components/display/entity/EntityRow/RouteList.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import { countRoutesByGrade } from '$lib/entities/guidebook/attributes/grade/chart/counts'
  import { blockList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
  import { routeList } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { userAscentStatus } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { haversineMetres, type Coords } from '$lib/map/base/map'
  import { parseRouteFilter } from '$lib/map/explore/filter'
  import { filteredRouteList } from '$lib/map/explore/filteredRoutes.svelte'
  import { userLocation } from '$lib/map/locate/userLocation.svelte'
  import { m } from '$lib/paraglide/messages.js'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import { sheetState } from '../../../../Modal/sheetState.svelte'
  import Filter from '../../../Filter/Filter.svelte'
  import SearchField from '../../../SearchBar/SearchField.svelte'
  import { DEFAULT_DIR, parseSort, sortRoutes } from './sort'

  const global = getGlobalState()

  const areaId = $derived.by(rowNid('areas', () => page.params.id))

  // Getters keep the resources live across navigation, mirroring the area page.
  const area = areaDetail(() => areaId)

  // Free-text route search, applied client-side via the query's `content` arg.
  // Local (not URL) so typing never navigates.
  let search = $state('')

  // Reuse the global route filter (URL params → typed filter → client-side
  // ascent/favorites), scoped to this area by injecting areaId + the search term.
  const filters = $derived.by(() => {
    const parsed = parseRouteFilter(page.url.searchParams)
    return { ...parsed, filter: { ...parsed.filter, areaId, content: search.trim() || undefined } }
  })
  const routes = filteredRouteList(
    routeList(() => filters.filter),
    () => filters,
    () => global.user?.id,
  )

  const countByGrade = $derived(countRoutesByGrade(routes.data))
  const ascentStatus = userAscentStatus(() => global.user?.id)

  // Block coordinates power the distance sort (route → block → geolocation).
  const blocks = blockList(() => ({ areaId }))
  const blockGeo = $derived.by(() => {
    const map = new SvelteMap<number, Coords>()
    for (const block of blocks.data) {
      if (block.geolocation != null) {
        map.set(block.id, { lat: block.geolocation.lat, long: block.geolocation.long })
      }
    }
    return map
  })

  // Sort lives in the URL now (set from the Filter sheet); the page only reads it.
  const sort = $derived(parseSort(page.url.searchParams))

  // Sort options offered in the Filter sheet: distance only when blocks have coords.
  const sortOptions = $derived([
    { label: m.filter_grade(), value: 'grade' },
    { label: m.sort_name(), value: 'name' },
    { label: m.filter_rating(), value: 'rating' },
    ...(blockGeo.size > 0 ? [{ label: m.sort_distance(), value: 'distance' }] : []),
  ])

  // Request the user's location only once distance sort is chosen.
  const location = userLocation(() => sort.field === 'distance')

  const distanceOf = (route: RouteListItem): number => {
    const geo = blockGeo.get(route.blockFk)
    if (geo == null || location.current == null) {
      return Infinity
    }
    return haversineMetres(location.current, geo)
  }

  const sorted = $derived(sortRoutes(routes.data, sort.field, sort.dir, distanceOf))

  // Infinite scroll: render a growing slice so a large area doesn't dump every
  // route into the DOM at once. A sentinel below the list grows the window.
  const PAGE = 30
  let limit = $state(PAGE)
  const visible = $derived(sorted.slice(0, limit))

  let sentinel = $state<HTMLElement>()

  // Reset to the first window whenever the list changes: area, filter, sort
  // (all in the URL) or the local search term. Re-sorting scrolls back to the top
  // of the new order (the old scroll position points at different routes anyway).
  $effect(() => {
    void `${areaId}?${page.url.search}|${search}`
    limit = PAGE
  })

  $effect(() => {
    const el = sentinel
    if (el == null) {
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          limit += PAGE
        }
      },
      { rootMargin: '400px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  })

  // The shared Modal renders its header from sheetState; label it with the area
  // and pin the filter/sort controls there (the sheet's scroll wrapper breaks
  // `position: sticky`, so an in-list toolbar would scroll away).
  $effect(() => {
    sheetState.title = m.areas_allRoutes()
    sheetState.subtitle = area.data?.name ?? null
    sheetState.headerLeft = headerLeft
    sheetState.toolbar = toolbar
  })
</script>

<svelte:head>
  <title>
    {area.phase.kind === 'answered' && area.phase.empty
      ? m.areas_notFound()
      : area.data == null
        ? m.areas_allRoutes()
        : `${m.areas_allRoutes()} · ${area.data.name}`} – {PUBLIC_APPLICATION_NAME}
  </title>
</svelte:head>

{#snippet headerLeft()}
  <button
    class="btn-icon preset-filled-surface-200-800"
    onclick={() => back(entityHref('areas', page.params.id!))}
    title={m.common_back()}
  >
    <Icon name="arrow-left" />
  </button>
{/snippet}

{#snippet toolbar()}
  <SearchField bind:value={search} placeholder={m.routes_searchPlaceholder()} onClear={() => (search = '')}>
    {#snippet trailing()}
      <Filter
        loading={routes.phase.kind === 'loading'}
        phase={routes.phase}
        {countByGrade}
        total={routes.data.length}
        {sortOptions}
        sortDefaults={DEFAULT_DIR}
        placement="sheet"
      />
    {/snippet}
  </SearchField>
{/snippet}

<!-- The area is resolved outside the list, so a cleared one would otherwise show an untitled
     sheet over an empty route list rather than saying it is gone. -->
<QueryState notFound={m.areas_notFound()} resource={area}>
  {#snippet ready()}
    <QueryState resource={routes}>
      {#snippet ready()}
        <RouteList routes={visible} status={ascentStatus}>
          {#if visible.length < sorted.length}
            <div bind:this={sentinel} class="h-px"></div>
          {/if}
        </RouteList>
      {/snippet}
    </QueryState>
  {/snippet}
</QueryState>
