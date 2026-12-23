<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { trackView } from '$lib/components/display/entity/EntitySearch/recent.svelte'
  import ReferencedBy from '$lib/components/display/entity/ReferencedBy.svelte'
  import CollapsibleMarkdown from '$lib/components/display/text/Markdown/CollapsibleMarkdown.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import SkeletonChart from '$lib/components/feedback/Skeleton/SkeletonChart.svelte'
  import { keptEdit } from '$lib/components/feedback/WriteOutcomes/kept'
  import ReviewLine from '$lib/components/feedback/WriteOutcomes/ReviewLine.svelte'
  import Breadcrumb from '$lib/components/shell/page/Breadcrumb.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import EventMeta from '$lib/entities/feed/event/card/text/EventMeta.svelte'
  import { areaTypeLabel } from '$lib/entities/guidebook/area/model/mapper'
  import { areaDetail, areaList } from '$lib/entities/guidebook/area/model/resources.svelte'
  import { createDistanceState } from '$lib/entities/guidebook/attributes/geolocation/model/distance.svelte'
  import { countRoutesByGrade } from '$lib/entities/guidebook/attributes/grade/chart/counts'
  import GradeHistogram from '$lib/entities/guidebook/attributes/grade/chart/GradeHistogram.svelte'
  import { blockList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import BulkMove from '$lib/entities/guidebook/merge/move/BulkMove.svelte'
  import { Selection } from '$lib/entities/guidebook/merge/picker/selection.svelte'
  import SelectToggle from '$lib/entities/guidebook/merge/picker/SelectToggle.svelte'
  import { routeList } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { createSaveState } from '$lib/entities/logbook/favorite/write/save.svelte'
  import { regionCrumb } from '$lib/entities/membership/region/model/mapper'
  import { entityHref } from '$lib/entities/ref/href'
  import { sectorReferencePoint } from '$lib/map/base/map'
  import { m } from '$lib/paraglide/messages.js'
  import { refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { liveRouteFilter, matchingRoutes } from '$lib/ui/navigation/search/searchQuery.svelte'
  import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { toSheetNav } from '@grnyte/shared/navigation/siblings'
  import { subjectKey } from '@grnyte/shared/queue/keys'
  import { expectingMore, summaryOf } from '@grnyte/shared/sync/phase'
  import { untrack } from 'svelte'
  import { sheetState } from '../../../Modal/sheetState.svelte'
  import AreaActions from './AreaActions.svelte'
  import AreaEmpty, { areaEmptyIsActionable } from './AreaEmpty.svelte'
  import AreaList from './AreaList.svelte'
  import BlocksList from './BlocksList.svelte'
  import ForecastHint from './ForecastHint.svelte'

  const global = getGlobalState()

  // Getters keep the resources live across navigation between areas (e.g. when
  // tapping a sub-area). The underlying queries re-target as the param changes.
  const pageId = rowNid('areas', () => page.params.id)
  const area = areaDetail(() => pageId())
  // One per page instance, which Kit reuses across areas: leave select mode with the area.
  const selection = new Selection()
  $effect(() => {
    void page.params.id
    untrack(selection.done)
  })
  const subAreas = areaList(() => ({ parentFk: pageId() }))

  // Siblings for prev/next nav: areas sharing this area's parent, ordered by name.
  // Root areas (no parent) navigate the other roots via parentFk IS NULL. -1 while
  // the area loads keeps the result empty (no all-areas scan).
  const parentFk = $derived.by(() => {
    const data = area.data
    if (data == null) return -1
    return data.areas.at(-1)?.id ?? null
  })
  const siblings = areaList(() => ({ parentFk }))

  trackView('areas', () => area.data?.id)

  const areaHref = (id: number) => entityHref('areas', id)

  // Blocks beneath this sector, ordered by the query; routes (above) are grouped
  // under them by the BlocksList.
  const blocks = blockList(() => ({ areaId: pageId() }))

  // Every route beneath this area (the `areaId` filter matches descendants), so
  // the histogram reflects the whole sub-tree rather than only directly attached
  // routes.
  const routes = routeList(() => ({ areaId: pageId() }))

  const countByGrade = $derived(countRoutesByGrade(routes.data))
  // Under a route filter, the part of this area it keeps, from the map's filtered rows.
  const matching = matchingRoutes()
  const matches = $derived(matching.current.matches)
  const matchingHere = $derived(matches == null ? null : routes.data.filter(matches))
  const matchingIds = $derived(matchingHere == null ? null : new Set(matchingHere.map((route) => route.id)))
  // What is outside the filter is an absence claim, so it waits for the filtered rows to be answered.
  const matchingAnswered = $derived(matching.current.phase.kind === 'answered')
  const matchingByGrade = $derived(
    matchingHere == null || !matchingAnswered ? undefined : countRoutesByGrade(matchingHere),
  )
  const matchingCount = $derived(
    matchingHere == null ? undefined : summaryOf(matching.current.phase, matchingHere.length),
  )

  // The route list writes the shared filter from its URL, so it is entered carrying it.
  const routeFilter = liveRouteFilter()
  const routesHref = $derived(
    resolve('/(app)/(shell)/(explore)/(map)/areas/[id]/routes', { id: page.params.id! }) +
      (routeFilter.current.search ? `?${routeFilter.current.search}` : ''),
  )
  const routeCount = $derived(summaryOf(routes.phase, routes.data.length))
  const subAreaCount = $derived(summaryOf(subAreas.phase, subAreas.data.length))

  // A sub-area has no location of its own, so it gets no destination.
  const destination = $derived.by(() => {
    const data = area.data
    if (data == null || data.type === 'area') return undefined
    const pins = blocks.data.map((block) => block.geolocation)
    return sectorReferencePoint(data.parkingLocations.at(0), pins) ?? undefined
  })

  const locating = $derived(destination == null && blocks.phase.kind !== 'answered')
  const location = createDistanceState(() => destination)
  const save = createSaveState(
    () => global.user?.id,
    () => 'area',
    () => pageId(),
  )

  // An undetermined area has no content of its own, so the prompt to give it some is the answer
  // to the tap and leads, above the action bar: on a phone the sheet only shows ~415px and the
  // bar plus the description ate a third of it, leaving the choice below the fold.
  const emptyLeads = $derived.by(() => {
    const data = area.data
    return data != null && data.type == null && areaEmptyIsActionable(global.userRegions, data)
  })

  const ungradedCount = $derived(routes.data.filter((route) => route.gradeFk == null).length)
  const gradedCount = $derived(routes.data.length - ungradedCount)

  let selected = $state<null | { count: number; id: number; label: string }>(null)
  // Read at render, so the header follows a filter changed or cleared while a bar is selected.
  const selectedMatching = $derived(
    selected == null || matchingByGrade == null ? undefined : (matchingByGrade.get(selected.id) ?? 0),
  )

  // Only worth naming the region when the user belongs to more than one. With a
  // single region it's implied and would be noise in the breadcrumb.
  const regionName = $derived.by(() => {
    if (area.data == null) {
      return null
    }
    return regionCrumb(global.userRegions, area.data.regionFk) ?? null
  })

  // The shared Modal renders its header from sheetState, so feed it the title
  // (type · name) and a breadcrumb subtitle built from the region and ancestors.
  $effect(() => {
    const data = area.data
    sheetState.title = title
    sheetState.subtitle = data != null && (regionName != null || data.areas.length > 0) ? breadcrumb : null
    sheetState.nav = toSheetNav(summaryOf(siblings.phase, siblings.data), data?.id, areaHref)
    return () => (sheetState.nav = null)
  })
</script>

{#snippet selectAction()}
  <SelectToggle {selection} />
{/snippet}

<svelte:head>
  <title>{area.data?.name ?? m.areas_title()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<QueryState forceState={refusalsAnswered() ? undefined : 'loading'} notFound={m.areas_notFound()} resource={area}>
  {#snippet ready(detail)}
    {@const kept = keptEdit(subjectKey('areas', detail.id))}
    <div class="space-y-5">
      {#if kept}<ReviewLine refusal={kept} />{/if}
      {#if emptyLeads}
        <AreaEmpty area={detail} />
      {/if}

      <AreaActions
        area={detail}
        blockCount={summaryOf(blocks.phase, blocks.data.length) ?? 0}
        {destination}
        {locating}
        {location}
        {save}
      />

      <ForecastHint regionFk={detail.regionFk} />

      <CollapsibleMarkdown markdown={detail.description} />

      <!-- Counts show from the routes on hand, their box held meanwhile so the lists are not pushed
           down; "none" waits for the answer and fills the same box rather than collapsing it. -->
      {#if detail.type != null && (routes.data.length > 0 ? routes.phase.kind === 'answered' || isOnline() : expectingMore(routes.phase) || routes.phase.kind === 'answered' || routes.phase.kind === 'error')}
        <section class="space-y-2">
          <div class="flex items-baseline justify-between gap-2">
            <h2 class="text-surface-600-400 shrink-0 text-sm font-bold tracking-wider uppercase">{m.areas_grades()}</h2>
            {#if routeCount != null}
              <!-- One line whatever the counts: a wrap after routes land would push the page down. Only the graded
                   clause gives way, so the ungraded count stays readable. -->
              <span class="text-surface-600-400 flex min-w-0 text-xs tabular-nums">
                {#if selected != null}
                  <span class="truncate">
                    {selected.label} ·
                    {selectedMatching == null
                      ? m.routes_routesCount({ count: selected.count })
                      : m.routes_matchingCount({ count: selected.count, matching: selectedMatching })}
                  </span>
                {:else if matchingCount != null && routeCount != null}
                  <span class="truncate">{m.routes_matchingCount({ count: routeCount, matching: matchingCount })}</span>
                {:else}
                  <span class="truncate">{m.areas_gradedCount({ count: gradedCount })}</span>
                {/if}
                <!-- In every state, as the count under the chart was: a selection or filter narrows the graded part only. -->
                {#if ungradedCount > 0}
                  <span class="shrink-0 whitespace-nowrap">
                    &nbsp;· {m.areas_ungradedCount({ count: ungradedCount })}
                  </span>
                {/if}
              </span>
            {/if}
          </div>

          {#if routes.phase.kind === 'answered' && routes.data.length === 0}
            <p class="text-surface-600-400 flex h-31 items-center justify-center text-sm">{m.areas_noRoutes()}</p>
          {:else if routeCount != null}
            <GradeHistogram
              {countByGrade}
              {matchingByGrade}
              grades={global.grades}
              gradingScale={global.gradingScale}
              onselect={(bar) => (selected = bar)}
            />
          {:else if routes.phase.kind === 'error'}
            <div class="flex h-31 items-center justify-center"><QueryError compact /></div>
          {:else}
            <SkeletonChart />
          {/if}
        </section>
      {/if}

      <!-- Always there once a list can be: a link whose count fills in, never a card that appears. -->
      {#if detail.type != null}
        <!-- eslint-disable svelte/no-navigation-without-resolve -- resolve() plus the filter's query -->
        <a
          class="border-surface-300-700 bg-surface-200-800 hover:bg-surface-300-700 flex items-center gap-3 rounded-xl border p-3 transition-colors"
          href={routesHref}
        >
          <span
            class="bg-primary-500/15 text-primary-500 flex size-11 flex-none items-center justify-center rounded-xl"
          >
            <Icon name="list" size={22} />
          </span>
          <span class="min-w-0 flex-1">
            <span class="block font-semibold">
              {routeCount != null && routeCount > 0
                ? m.areas_allRoutesCount({ count: routeCount })
                : m.areas_allRoutes()}
            </span>
            <span class="text-surface-600-400 block text-xs">{m.areas_allRoutesHint()}</span>
          </span>
          <Icon name="chevron-right" size={18} class="text-surface-500 flex-none" />
        </a>
        <!-- eslint-enable svelte/no-navigation-without-resolve -->
      {/if}

      {#if detail.type === 'sector'}
        <BlocksList
          action={canEditArea(global.userRegions, detail) ? selectAction : undefined}
          blocks={blocks.data}
          routes={routes.data}
          matching={matchingAnswered ? matchingIds : null}
          failed={blocks.phase.kind === 'error' || routes.phase.kind === 'error'}
          counted={routeCount != null}
          {selection}
          settled={blocks.phase.kind === 'answered' && routes.phase.kind === 'answered'}
        />
        <BulkMove
          from={detail.id}
          items={blocks.data.map((block) => ({ id: block.id, title: block.name }))}
          kind="blocks"
          regionFk={detail.regionFk}
          {selection}
        />
      {:else if detail.type === 'area'}
        <AreaList
          action={canEditArea(global.userRegions, detail) ? selectAction : undefined}
          areas={subAreas.data}
          counted={subAreaCount != null}
          failed={subAreas.phase.kind === 'error'}
          {selection}
          settled={subAreas.phase.kind === 'answered'}
        />
        <BulkMove
          from={detail.id}
          items={subAreas.data.map((area) => ({ id: area.id, title: area.name }))}
          kind="areas"
          regionFk={detail.regionFk}
          {selection}
        />
      {:else if !emptyLeads}
        <AreaEmpty area={detail} />
      {/if}

      <ReferencedBy type="areas" id={detail.id} />

      <!-- `beside`: this page renders inside the explore panel, so on desktop the log opens as a
           second panel next to it, the way this page's own MoreMenu does. -->
      <EventMeta
        beside
        createdAt={detail.createdAt}
        createdBy={detail.createdBy}
        pending={detail.pending}
        scopeId={String(detail.id)}
        scopeType="area"
      />
    </div>
  {/snippet}
</QueryState>

{#snippet breadcrumb()}
  {#if area.data != null}
    <Breadcrumb area={area.data} userRegions={global.userRegions} />
  {/if}
{/snippet}

{#snippet title()}
  {#if area.data != null}
    <div class="flex items-center gap-2">
      {area.data.name}

      {#if area.data.type != null}
        <span
          class="bg-primary-500/20 text-primary-700-300 inline-flex h-5.25 items-center rounded-[7px] px-2 text-[11px] font-bold tracking-[0.02em]"
        >
          {areaTypeLabel(area.data.type)}
        </span>
      {/if}
    </div>
  {:else}
    <!-- A fallback like the parking and topo sheets', so the header is never blank while it loads. -->
    <div class="flex items-center gap-2">{m.common_area()}</div>
  {/if}
{/snippet}
