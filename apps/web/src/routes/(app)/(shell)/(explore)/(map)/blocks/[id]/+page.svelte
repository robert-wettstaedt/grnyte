<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import RouteList from '$lib/components/display/entity/EntityRow/RouteList.svelte'
  import { trackView } from '$lib/components/display/entity/EntitySearch/recent.svelte'
  import ReferencedBy from '$lib/components/display/entity/ReferencedBy.svelte'
  import CollapsibleMarkdown from '$lib/components/display/text/Markdown/CollapsibleMarkdown.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import SkeletonRows from '$lib/components/feedback/Skeleton/SkeletonRows.svelte'
  import { keptEdit } from '$lib/components/feedback/WriteOutcomes/kept'
  import ReviewLine from '$lib/components/feedback/WriteOutcomes/ReviewLine.svelte'
  import Breadcrumb from '$lib/components/shell/page/Breadcrumb.svelte'
  import { toSheetNav } from '$lib/components/shell/page/siblingNav'
  import { rowNid, uploaded } from '$lib/entities/device/deviceId.svelte'
  import EventMeta from '$lib/entities/feed/event/card/text/EventMeta.svelte'
  import { createDistanceState } from '$lib/entities/guidebook/attributes/geolocation/model/distance.svelte'
  import { getGradeBand } from '$lib/entities/guidebook/attributes/grade/scale/color'
  import { blockBreadcrumbArea } from '$lib/entities/guidebook/block/model/breadcrumb'
  import { canEditBlock } from '$lib/entities/guidebook/block/model/permissions'
  import { blockDetail, blockList, blockRouteList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import BulkMove from '$lib/entities/guidebook/merge/move/BulkMove.svelte'
  import { Selection } from '$lib/entities/guidebook/merge/picker/selection.svelte'
  import SelectToggle from '$lib/entities/guidebook/merge/picker/SelectToggle.svelte'
  import { orderRoutesByTopo } from '$lib/entities/guidebook/topo/lines/order'
  import { selectTopoForRoute } from '$lib/entities/guidebook/topo/model/mapper'
  import { canEditTopo } from '$lib/entities/guidebook/topo/model/permissions'
  import { blockTopoList } from '$lib/entities/guidebook/topo/model/resources.svelte'
  import Topo from '$lib/entities/guidebook/topo/view/Topo.svelte'
  import { userAscentStatus } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import { createSaveState } from '$lib/entities/logbook/favorite/write/save.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { subjectKey } from '$lib/entities/ref/subject'
  import { m } from '$lib/paraglide/messages.js'
  import { summaryOf } from '$lib/sync/resource/resource.svelte'
  import { refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { matchingRoutes } from '$lib/ui/navigation/search/searchQuery.svelte'
  import { untrack } from 'svelte'
  import { sheetState } from '../../../Modal/sheetState.svelte'
  import BlockActions from './BlockActions.svelte'
  import BlockEmpty from './BlockEmpty.svelte'

  const global = getGlobalState()

  const blockId = $derived.by(rowNid('blocks', () => page.params.id))
  // One per page instance, which Kit reuses across blocks: leave select mode with the block.
  const selection = new Selection()
  $effect(() => {
    void blockId
    untrack(selection.done)
  })

  // Getter keeps the resource live across navigation between blocks: the query
  // re-targets as the param changes.
  const block = blockDetail(() => blockId)
  // The topo editor needs the block's server copy.
  const toposWaiting = $derived(!uploaded({ id: blockId }))
  const toposHint = $derived(toposWaiting ? m.queued_afterUpload() : undefined)
  const toposTab = $derived(toposWaiting ? -1 : undefined)

  trackView('blocks', () => block.data?.id)

  // Topos (with their drawn route lines) and the block's routes, both off the same
  // `queries.block` instance Zero dedupes. Routes are ordered the way they read
  // left-to-right across the topos.
  const topos = blockTopoList(() => blockId)
  const routes = blockRouteList(() => blockId)
  const orderedRoutes = $derived(orderRoutesByTopo(routes.data, topos.data))
  const routeCount = $derived(summaryOf(routes.phase, orderedRoutes.length))
  // Under a route filter, how many of these routes it keeps, from the map's filtered rows.
  const matching = matchingRoutes()
  const matches = $derived(matching.current.matches)
  const matchingIds = $derived(matches == null ? null : new Set(orderedRoutes.filter(matches).map((route) => route.id)))
  const matchingCount = $derived(matchingIds == null ? undefined : summaryOf(matching.current.phase, matchingIds.size))
  // The topo thumbnail is folded in here rather than per row: `RouteList` renders a route as it
  // is given, and a route carries at most one topo line.
  const routesWithTopos = $derived(
    orderedRoutes.map((route) => {
      const topo = selectTopoForRoute(topos.data, route.id)
      return { ...route, topoImagePath: topo?.view.imagePath, topoPoints: topo?.line.points }
    }),
  )

  const ascentStatus = userAscentStatus(() => global.user?.id)

  const geolocation = $derived(block.data?.geolocation)
  const location = createDistanceState(() =>
    geolocation == null ? undefined : { lat: geolocation.lat, long: geolocation.long },
  )
  const save = createSaveState(
    () => global.user?.id,
    () => 'block',
    () => blockId,
  )

  // Siblings for prev/next nav (ordered by `order`). The immediate area is the last
  // entry of the containment chain. -1 while the block loads → empty result, no
  // all-blocks scan.
  const areaId = $derived(block.data?.areas.at(-1)?.id ?? -1)
  const siblings = blockList(() => ({ areaId }))

  const blockHref = (id: number) => entityHref('blocks', id)

  const breadcrumbArea = $derived(block.data == null ? null : blockBreadcrumbArea(block.data))

  // The shared Modal renders its header from sheetState, so feed it the title
  // (name + Block tag), the area trail as the subtitle, and the prev/next nav as
  // floating controls pinned directly above the sheet's top edge.
  $effect(() => {
    const data = block.data
    sheetState.title = title
    sheetState.subtitle = data != null && data.areas.length > 0 ? breadcrumb : null
    sheetState.nav = toSheetNav(summaryOf(siblings.phase, siblings.data), data?.id, blockHref)
    return () => (sheetState.nav = null)
  })
</script>

<svelte:head>
  <title>{block.data?.name ?? m.common_block()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<QueryState forceState={refusalsAnswered() ? undefined : 'loading'} notFound={m.blocks_notFound()} resource={block}>
  {#snippet ready(detail)}
    {@const kept = keptEdit(subjectKey('blocks', detail.id))}
    <div class="space-y-5">
      {#if kept}<ReviewLine refusal={kept} />{/if}
      <BlockActions block={detail} {location} routeCount={routes.data.length} {save} />

      {#if topos.data.length > 0}
        <div class="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1">
          {#each topos.data as topo (topo.id)}
            <a
              class="block shrink-0 snap-start"
              href={resolve('/(app)/(shell)/(explore)/blocks/[id]/topos/[topoId]', {
                id: String(detail.id),
                topoId: String(topo.id),
              })}
              aria-label={m.topos_alt()}
            >
              <Topo
                class="h-60 w-auto"
                imagePath={topo.imagePath}
                width={topo.imageWidth}
                height={topo.imageHeight}
                alt={m.topos_alt()}
                lines={topo.lines.map((line) => ({
                  band: getGradeBand(line.gradeFk),
                  id: line.id,
                  points: line.points,
                  topType: line.topType,
                }))}
                linesWithoutPhoto
              />
            </a>
          {/each}
        </div>
      {:else if canEditTopo(global.userRegions, detail)}
        <!-- No topos yet: the strip is hidden, so this is the only entry point to author the first one.
             Invisible until the block is confirmed whole, so it holds its slot without a false claim. -->
        <a
          class={[
            'btn preset-tonal-primary w-full',
            !(block.phase.kind === 'answered' || topos.phase.kind === 'answered') && 'invisible',
            toposWaiting && 'pointer-events-none opacity-50',
          ]}
          aria-disabled={toposWaiting}
          href={resolve('/(app)/blocks/[id]/topos/edit', { id: String(detail.id) })}
          tabindex={toposTab}
          title={toposHint}
        >
          <Icon name="image" size={18} />
          {m.topos_addTopos()}
        </a>
      {/if}

      <CollapsibleMarkdown markdown={detail.description} />

      {#if orderedRoutes.length > 0}
        <section class="space-y-2">
          <div class="flex items-center justify-between gap-3">
            <h2 class="text-surface-600-400 text-sm font-bold tracking-wider uppercase">
              {#if routeCount != null && matchingCount != null}
                {m.routes_matchingCount({ count: routeCount, matching: matchingCount })}
              {:else}
                {routeCount != null ? m.routes_routesCount({ count: routeCount }) : m.common_routes()}
              {/if}
            </h2>
            {#if canEditBlock(global.userRegions, detail)}
              <SelectToggle {selection} />
            {/if}
          </div>
          <RouteList
            dimmed={matchingIds == null || matching.current.phase.kind !== 'answered'
              ? undefined
              : (id) => !matchingIds.has(id)}
            routes={routesWithTopos}
            {selection}
            status={ascentStatus}
          />
          <BulkMove
            from={detail.id}
            items={orderedRoutes.map((route) => ({ id: route.id, title: route.name, topoLines: route.topoLines }))}
            kind="routes"
            regionFk={detail.regionFk}
            {selection}
          />
        </section>
      {:else if routes.phase.kind === 'answered'}
        <!-- The routes are a relation of the block row, so `ready` arrives with the row, before them. -->
        <BlockEmpty block={detail} />
      {:else if isOnline()}
        <SkeletonRows />
      {/if}

      <ReferencedBy type="blocks" id={detail.id} />

      <!-- `beside`: this page renders inside the explore panel, so on desktop the log opens as a
           second panel next to it, the way this page's own MoreMenu does. -->
      <EventMeta
        beside
        createdAt={detail.createdAt}
        createdBy={detail.createdBy}
        pending={detail.pending}
        scopeId={String(detail.id)}
        scopeType="block"
      />
    </div>
  {/snippet}
</QueryState>

{#snippet breadcrumb()}
  {#if breadcrumbArea != null}
    <Breadcrumb area={breadcrumbArea} userRegions={global.userRegions} />
  {/if}
{/snippet}

{#snippet title()}
  {#if block.data != null}
    <div class="flex items-center gap-2">
      {block.data.name}

      <span
        class="bg-primary-500/20 text-primary-700-300 inline-flex h-5.25 items-center rounded-[7px] px-2 text-[11px] font-bold tracking-[0.02em]"
      >
        {m.common_block()}
      </span>
    </div>
  {:else}
    <!-- A fallback like the parking and topo sheets', so the header is never blank while it loads. -->
    <div class="flex items-center gap-2">{m.common_block()}</div>
  {/if}
{/snippet}
