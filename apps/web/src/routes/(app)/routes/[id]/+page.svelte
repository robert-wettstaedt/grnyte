<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { trackView } from '$lib/components/display/entity/EntitySearch/recent.svelte'
  import Markdown from '$lib/components/display/text/Markdown/Markdown.svelte'
  import Avatar from '$lib/components/display/visual/Avatar.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import SkeletonImage from '$lib/components/feedback/Skeleton/SkeletonImage.svelte'
  import SkeletonRows from '$lib/components/feedback/Skeleton/SkeletonRows.svelte'
  import SkeletonText from '$lib/components/feedback/Skeleton/SkeletonText.svelte'
  import { keptEdit } from '$lib/components/feedback/WriteOutcomes/kept'
  import ReviewLine from '$lib/components/feedback/WriteOutcomes/ReviewLine.svelte'
  import Breadcrumb, { CRUMB_LINK } from '$lib/components/shell/page/Breadcrumb.svelte'
  import PageHeader, { PAGE_CHROME_WIDTH } from '$lib/components/shell/page/PageHeader.svelte'
  import { isNavKeyExempt } from '$lib/components/shell/page/siblingNav'
  import SiblingNav from '$lib/components/shell/page/SiblingNav.svelte'
  import InstallApp from '$lib/components/status/InstallApp.svelte'
  import OfflineNotice from '$lib/components/status/OfflineNotice.svelte'
  import { rowNid, uploaded } from '$lib/entities/device/deviceId.svelte'
  import EventMeta from '$lib/entities/feed/event/card/text/EventMeta.svelte'
  import { createDistanceState } from '$lib/entities/guidebook/attributes/geolocation/model/distance.svelte'
  import GradeHistogram from '$lib/entities/guidebook/attributes/grade/chart/GradeHistogram.svelte'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import { blockBreadcrumbArea } from '$lib/entities/guidebook/block/model/breadcrumb'
  import { blockDetail, blockRouteList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import MediaGrid from '$lib/entities/guidebook/file/media/gallery/MediaGrid.svelte'
  import { routeFileList } from '$lib/entities/guidebook/file/model/resources.svelte'
  import RouteGrade from '$lib/entities/guidebook/route/attributes/RouteGrade.svelte'
  import RouteRating from '$lib/entities/guidebook/route/attributes/RouteRating.svelte'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import { orderRoutesByTopo } from '$lib/entities/guidebook/topo/lines/order'
  import { selectTopoForRoute } from '$lib/entities/guidebook/topo/model/mapper'
  import { blockTopoList } from '$lib/entities/guidebook/topo/model/resources.svelte'
  import Topo from '$lib/entities/guidebook/topo/view/Topo.svelte'
  import { routeAscentList } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import AscentRow from '$lib/entities/logbook/ascent/summary/AscentRow.svelte'
  import { splitAscents } from '$lib/entities/logbook/ascent/summary/list'
  import { createSaveState } from '$lib/entities/logbook/favorite/write/save.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages.js'
  import { refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { back, push } from '$lib/ui/navigation/navigation.svelte'
  import { canEditRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
  import { canEditTopo } from '@grnyte/shared/entities/guidebook/topo/permissions'
  import { toSheetNav } from '@grnyte/shared/navigation/siblings'
  import { subjectKey } from '@grnyte/shared/queue/keys'
  import { expectingMore, summaryOf } from '@grnyte/shared/sync/phase'
  import { getGradeBand } from '@grnyte/shared/theme/colors'
  import { SvelteMap } from 'svelte/reactivity'
  import { fade } from 'svelte/transition'
  import RegionLive from './RegionLive.svelte'
  import RouteActions from './RouteActions.svelte'

  const global = getGlobalState()

  const routeId = $derived.by(rowNid('routes', () => page.params.id))
  const route = routeDetail(() => routeId)

  trackView('routes', () => route.data?.id)

  // The block frames the page: header breadcrumb, back fallback, and the topos the
  // route is drawn on. `-1` while the route loads is the established idiom.
  const block = blockDetail(() => route.data?.blockFk ?? -1)
  const topos = blockTopoList(() => route.data?.blockFk ?? -1)
  const ascents = routeAscentList(() => routeId)
  const files = routeFileList(() => routeId)

  // The route's approach is its block's.
  const blockGeolocation = $derived(block.data?.geolocation)
  const location = createDistanceState(() =>
    blockGeolocation == null ? undefined : { lat: blockGeolocation.lat, long: blockGeolocation.long },
  )
  const save = createSaveState(
    () => global.user?.id,
    () => 'route',
    () => routeId,
  )

  // Everyone's ascents on this route are deliberately not kept for offline use, so offline this
  // query is incomplete by design and neither the list nor the grade histogram below may be drawn
  // from it. The resource works this out for itself now, including the part this call site kept
  // getting wrong: rows being present offline proves nothing, because your own ascents and anything
  // browsed earlier are seeded into the same table by other preloads.
  //
  // Offline only, never merely loading. `settled` keeps a list the server already confirmed on
  // screen through a signal blip; `isComplete` drops then.
  const ascentsUnavailable = $derived(ascents.phase.kind === 'unavailable')

  // The most complete drawing of this route across the block's topos.
  const hit = $derived(selectTopoForRoute(topos.data, routeId))

  const blockHref = $derived(
    route.data == null ? resolve('/(app)/(shell)/(explore)/(map)/explore') : entityHref('blocks', route.data.blockFk),
  )

  // The route row's own best line, to hold the hero's box before the block's topos arrive.
  const heroRatio = $derived.by(() => {
    const width = route.data?.topoImageWidth
    const height = route.data?.topoImageHeight
    return width == null || height == null || width <= 0 || height <= 0 ? null : width / height
  })

  // The topo editor arms a fresh line for `?route=` when the route is drawn nowhere yet.
  const drawHref = $derived(
    route.data == null
      ? null
      : `${resolve('/(app)/blocks/[id]/topos/edit', { id: String(route.data.blockFk) })}?route=${routeId}`,
  )

  // The viewer reads ?route= and opens with this route's line lit.
  const topoHref = $derived(
    hit == null || route.data == null
      ? null
      : `${resolve('/(app)/(shell)/(explore)/blocks/[id]/topos/[topoId]', {
          id: String(route.data.blockFk),
          topoId: String(hit.view.id),
        })}?route=${routeId}`,
  )

  // Community grade votes, one per logged ascent that carries an opinion.
  const countByGrade = $derived.by(() => {
    const counts = new SvelteMap<number, number>()
    for (const ascent of ascents.data) {
      if (ascent.gradeFk != null) {
        counts.set(ascent.gradeFk, (counts.get(ascent.gradeFk) ?? 0) + 1)
      }
    }
    return counts
  })
  const voteCount = $derived([...countByGrade.values()].reduce((sum, n) => sum + n, 0))
  const votesShown = $derived(summaryOf(ascents.phase, voteCount))
  const ascentCount = $derived(summaryOf(ascents.phase, ascents.data.length))
  // Bar under the pointer while scrubbing the vote histogram, echoed in the header.
  let selectedVote = $state<null | { count: number; label: string }>(null)

  // The route's own media plus beta attached to its ascents, newest upload first.
  const media = $derived(
    [...files.data, ...ascents.data.flatMap((ascent) => ascent.files)].sort((a, b) => b.createdAt - a.createdAt),
  )

  const breadcrumbArea = $derived(block.data == null ? null : blockBreadcrumbArea(block.data))

  // Prev/next through the block's routes, in the same left-to-right order the block
  // and topo pages read them. Routes have no `order` column, so the order is topo-
  // derived; `blockRouteList` rides the queries.block view already loaded for the hero.
  const siblingRoutes = blockRouteList(() => route.data?.blockFk ?? -1)
  const orderedSiblings = $derived(orderRoutesByTopo(siblingRoutes.data, topos.data))
  const routeHref = (id: number) => entityHref('routes', id)
  const nav = $derived(toSheetNav(summaryOf(siblingRoutes.phase, orderedSiblings), routeId, routeHref))

  /** Whether the event log is up. It owns the screen while it is, like the media viewer. */
  let logOpen = $state(false)

  // j / l page to the previous / next sibling, matching the explore sheet pages.
  function handleNavKey(event: KeyboardEvent) {
    if (nav == null || isNavKeyExempt(event)) return
    // The media viewer owns j/l while it's open (it pages media siblings), and so does the
    // event log: paging out from under an open sheet leaves it showing another route's history.
    if (page.url.searchParams.has('media') || logOpen) return
    const href = event.key === 'j' ? nav.prev.href : event.key === 'l' ? nav.next.href : null
    if (href == null) return
    void push(href)
  }

  const logHref = $derived(resolve('/(app)/routes/[id]/ascents/add', { id: String(routeId) }))
  const ascentsHref = $derived(resolve('/(app)/routes/[id]/ascents', { id: String(routeId) }))

  // Newest first; the signed-in climber's latest ascent is pinned above a short
  // community preview, with the full (filterable) list one tap away.
  const split = $derived(splitAscents(ascents.data, global.user?.id))
  const myAscent = $derived(split.mine[0])
  const previewAscents = $derived(split.community.slice(0, 3))
</script>

<svelte:head>
  <title>{route.data?.name ?? m.common_route()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<svelte:window onkeydown={handleNavKey} />

<!-- The header and the column render in every state, so a deep link always has a way back and the
     content never snaps into a narrower column once it loads. -->
<div class="flex min-h-full w-full flex-col">
  <!-- Mirrors the area/block detail headers: back button, the name as the title with
       the entity-type tag beside it, and the containment breadcrumb as the subtitle
       above. Grade + rating sit on the right, aligned like a RouteRow. -->
  <PageHeader onback={() => back(blockHref)}>
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- The line is held while the block loads, so the header neither grows nor sits off-centre. -->
      <div class="flex min-w-0 items-center gap-2 text-xs whitespace-nowrap">
        {#if block.data != null}
          {#if breadcrumbArea != null && block.data.areas.length > 0}
            <div class="min-w-0">
              <Breadcrumb area={breadcrumbArea} userRegions={global.userRegions} />
            </div>
            <span class="shrink-0">·</span>
          {/if}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- blockHref is pre-resolved above. -->
          <a class={CRUMB_LINK} href={blockHref}>{block.data.name}</a>
        {:else if expectingMore(route.phase) || expectingMore(block.phase)}
          <SkeletonText />
        {/if}
      </div>

      <div class="flex min-w-0 items-center gap-2">
        <span class="truncate text-base font-bold">{route.data?.name ?? m.common_route()}</span>
        {#if route.data != null}
          <span
            class="bg-primary-500/20 text-primary-700-300 inline-flex h-5.25 flex-none items-center rounded-[7px] px-2 text-[11px] font-bold tracking-[0.02em]"
          >
            {m.common_route()}
          </span>
        {/if}
      </div>
    </div>

    <!-- Both always render (an ungraded/unrated route shows the dash pill + empty stars), so until
         the route is here they keep their space invisibly rather than claim it is ungraded. -->
    <div class={['flex flex-none flex-col items-end gap-1', route.data == null && 'invisible']}>
      <RouteGrade
        band={getGradeBand(route.data?.gradeFk ?? null)}
        grade={gradeLabel(global.grades, global.gradingScale, route.data?.gradeFk ?? null)}
      />
      <RouteRating rating={route.data?.rating ?? null} />
    </div>
  </PageHeader>

  <div class="mx-auto flex w-full max-w-screen-sm flex-1 flex-col px-4 py-5">
    <QueryState
      class="gap-6"
      forceState={refusalsAnswered() ? undefined : 'loading'}
      notFound={m.routes_notFound()}
      resource={route}
    >
      {#snippet ready(detail)}
        {@const canEdit = canEditRoute(global.userRegions, detail)}
        {@const kept = keptEdit(subjectKey('routes', detail.id))}

        {#if kept}<ReviewLine refusal={kept} />{/if}

        <!-- Self-gating: renders nothing unless this is the founder's first route. -->
        <RegionLive regionFk={detail.regionFk} />

        <!-- HERO TOPO: capped height so a portrait topo can't dominate the page. The route row knows
             its own line, so the box is held at the photo's ratio until the block's topos land. -->
        {#if topoHref != null && hit != null}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- topoHref is pre-resolved above. -->
          <a class="relative block" href={topoHref} aria-label={m.routes_openTopo()}>
            <Topo
              class="max-h-88 w-full"
              imagePath={hit.view.imagePath}
              width={hit.view.imageWidth}
              height={hit.view.imageHeight}
              alt={m.topos_alt()}
              highlightId={hit.line.id}
              linesWithoutPhoto
              lines={hit.view.lines.map((line) => ({
                band: getGradeBand(line.gradeFk),
                id: line.id,
                points: line.points,
                topType: line.topType,
              }))}
            />
            <span
              class="bg-surface-50-950/80 border-surface-200-800 pointer-events-none absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold backdrop-blur"
            >
              {m.routes_openTopo()}
              <Icon name="chevron-right" size={13} />
            </span>
          </a>
        {:else if heroRatio != null && expectingMore(topos.phase)}
          <SkeletonImage class="max-h-88 w-full" ratio={heroRatio} />
        {:else if detail.topoImagePath == null && canEditTopo(global.userRegions, detail)}
          <!-- An editor's way to a hero (a reader gets nothing). Invisible until the route is confirmed
               whole, so it holds the slot without claiming a drawn route is undrawn. -->
          <!-- eslint-disable svelte/no-navigation-without-resolve -- drawHref is pre-resolved above. -->
          <a
            class={[
              'border-surface-300-700 text-surface-600-400 hover:bg-surface-100-900 flex items-center gap-3 rounded-2xl border border-dashed px-3.5 py-3 text-sm font-semibold transition-colors',
              route.phase.kind !== 'answered' && 'invisible',
            ]}
            href={drawHref}
          >
            <Icon name="route" size={18} />
            <span class="min-w-0 flex-1">{m.routes_drawOnTopo()}</span>
            <Icon name="chevron-right" size={15} />
          </a>
          <!-- eslint-enable svelte/no-navigation-without-resolve -->
        {/if}

        <!-- The block row lands before its pin, so it is held back until the pin or the answer is
             here: otherwise the line claims "no location" for a block that has one. -->
        <RouteActions
          block={block.data?.geolocation != null || block.phase.kind === 'answered' ? block.data : undefined}
          {location}
          route={detail}
          {save}
        />

        {#if detail.tags.length > 0}
          <div class="flex flex-wrap gap-2">
            {#each detail.tags as tag (tag)}
              <span
                class="border-surface-200-800 bg-surface-100-900 text-surface-600-400 inline-flex h-8 items-center rounded-full border px-3.5 text-[13px] font-semibold"
              >
                {tag}
              </span>
            {/each}
          </div>
        {/if}

        <!-- Not `CollapsibleMarkdown`, unlike the area and block pages: a route's description is
             its beta, the thing the screen exists to show, and it sits in a labelled section rather
             than as a lede. Clamping the one paragraph a reader came for behind "show more" would be
             hiding the content under its own heading. -->
        {#if detail.description.trim() !== ''}
          <section class="flex flex-col gap-2.5">
            <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">
              {m.routes_form_descriptionLabel()}
            </h2>
            <Markdown markdown={detail.description} />
          </section>
        {/if}

        {#if detail.firstAscents.length > 0 || detail.firstAscentYear != null}
          <section class="flex flex-col gap-2.5">
            <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">{m.routes_form_faLabel()}</h2>
            <div
              class="border-surface-200-800 bg-surface-50-950 flex items-center gap-3 rounded-2xl border px-3.5 py-3"
            >
              {#if detail.firstAscents.length > 0}
                <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                  {#each detail.firstAscents as fa (fa.name)}
                    <span class="flex items-center gap-2">
                      <Avatar name={fa.name} size={30} solid={fa.userFk != null} />
                      <span class="text-sm font-semibold whitespace-nowrap">{fa.name}</span>
                    </span>
                  {/each}
                </div>

                {#if detail.firstAscentYear != null}
                  <span
                    class="border-surface-200-800 bg-surface-100-900 flex flex-none flex-col items-center rounded-xl border px-3 py-1.5"
                  >
                    <span class="text-surface-500 text-[9px] font-bold tracking-wider uppercase">
                      {m.routes_form_faYearLabel()}
                    </span>
                    <span class="font-mono text-sm font-bold">{detail.firstAscentYear}</span>
                  </span>
                {/if}
              {:else}
                <!-- Year but no named climbers: read it as a plain line, not a lone right pill. -->
                <span class="text-surface-600-400 text-sm font-semibold">{m.routes_form_faYearLabel()}</span>
                <span class="font-mono text-sm font-bold">{detail.firstAscentYear}</span>
              {/if}
            </div>
          </section>
        {/if}

        {#if ascentsUnavailable}
          <section class="flex flex-col gap-2.5">
            <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">{m.ascents_title()}</h2>
            <OfflineNotice compact excluded />
          </section>
        {:else}
          <!-- Always a section: its rows, a held row while none are here, or the empty line. -->
          <section class="flex flex-col gap-2.5">
            <div class="flex items-baseline justify-between gap-3">
              <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">{m.ascents_title()}</h2>
              {#if ascentCount != null}
                <span class="text-surface-500 text-xs font-semibold" transition:fade={{ duration: motion() }}>
                  {ascentCount}
                </span>
              {/if}
            </div>

            <!-- Row thumbs duplicate the media section below on purpose: they link each
                 file to its ascent, and open the same page-level viewer. -->
            {#if myAscent != null}
              <AscentRow ascent={myAscent} highlight routeName={detail.name} />
            {/if}
            {#each previewAscents as ascent (ascent.id)}
              <AscentRow {ascent} routeName={detail.name} />
            {/each}

            {#if ascents.data.length > 0}
              <a class="btn preset-outlined-surface-200-800 w-full" href={ascentsHref}>
                {ascentCount != null ? m.ascents_seeAll({ count: ascentCount }) : m.ascents_seeAllUncounted()}
                <Icon name="chevron-right" size={15} />
              </a>
            {:else if ascents.phase.kind === 'answered'}
              <!-- The held row's height, so the answer "none" does not pull the page up. -->
              <p class="text-surface-600-400 flex h-14 items-center text-sm">{m.ascents_empty()}</p>
            {:else if ascents.phase.kind === 'error'}
              <QueryError compact />
            {:else}
              <SkeletonRows count={1} lead="avatar" />
            {/if}
          </section>
        {/if}

        <!-- Always a section, since whether anybody voted is only known once the ascents are. -->
        <section class="flex flex-col gap-2.5">
          <div class="flex items-baseline justify-between gap-3">
            <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">
              {m.routes_gradeOpinions()}
            </h2>
            {#if votesShown != null && votesShown > 0}
              <span class="text-surface-500 text-xs font-semibold tabular-nums">
                {#if selectedVote != null}
                  {selectedVote.label} · {m.routes_gradeVotes({ count: selectedVote.count })}
                {:else}
                  {m.routes_gradeVotes({ count: votesShown })}
                {/if}
              </span>
            {/if}
          </div>

          <!-- The route's grade is the grade it was created with; the community's votes
                 (the chart) are what shift the consensus away from it over time. -->
          {#if detail.rawGradeFk != null}
            <div
              class="border-surface-200-800 bg-surface-50-950 flex items-center gap-3 rounded-2xl border px-3.5 py-3"
            >
              <RouteGrade
                band={getGradeBand(detail.rawGradeFk)}
                grade={gradeLabel(global.grades, global.gradingScale, detail.rawGradeFk)}
              />
              <span class="text-surface-600-400 text-sm font-semibold">{m.routes_originalGrade()}</span>
            </div>
          {/if}

          <!-- Availability first, rows second. The votes come from everyone's ascents, which are
                 not kept offline, and testing `countByGrade.size` first made this branch
                 unreachable: one locally-held graded ascent drew a "1 vote" consensus directly
                 under the notice saying ascents were unavailable. Neither the chart nor "no
                 opinions" is a claim we can make without the whole list. -->
          {#if ascentsUnavailable}
            <OfflineNotice compact excluded />
          {:else if ascents.phase.kind === 'error'}
            <QueryError compact />
          {:else if votesShown == null}
            <!-- Votes on hand show while arriving; no votes yet, or an offline fragment, waits. -->
            <SkeletonRows count={1} lines={1} />
          {:else if countByGrade.size > 0}
            <GradeHistogram
              {countByGrade}
              grades={global.grades}
              gradingScale={global.gradingScale}
              showCounts
              unit="votes"
              onselect={(bar) => (selectedVote = bar)}
            />
          {:else}
            <!-- The held row's height. -->
            <p class="text-surface-600-400 flex h-7.5 items-center text-sm">{m.routes_noOpinions()}</p>
          {/if}
        </section>

        {#snippet mediaSection()}
          <section class="flex flex-col gap-2.5">
            <h2 class="text-surface-600-400 text-xs font-bold tracking-wider uppercase">
              {m.routes_form_mediaLabel()}
            </h2>
            <MediaGrid
              items={media}
              target={{ id: routeId, type: 'route' }}
              waiting={route.data != null && !uploaded(route.data)}
              {canEdit}
              shareText={route.data?.name ?? ''}
            />
          </section>
        {/snippet}

        <!-- An editor always has the upload tile, so the strip's height is known: it keeps its place.
             A reader's media may never come, so it goes last and appends. -->
        {#if canEdit}
          {@render mediaSection()}
        {/if}

        <!-- The deepest sector screen, and the one whose content is exactly what goes missing without
             signal, so it is where the offline pitch is concrete rather than abstract. Renders
             nothing on a desktop, in an installed app, or once the nag policy has retired it. -->
        <InstallApp dismissible offline />

        <!-- No lightbox of its own: this page already mounts one (MediaGrid below), and two
             would both match the same `?media` id and stack two viewers. The log's photos are
             this route's, so the page's set already holds them. -->
        <EventMeta
          createdAt={detail.createdAt}
          createdBy={detail.createdBy}
          lightbox={false}
          bind:open={logOpen}
          pending={detail.pending}
          scopeId={String(detail.id)}
          scopeType="route"
        />

        {#if !canEdit && media.length > 0}
          {@render mediaSection()}
        {/if}
      {/snippet}
    </QueryState>
  </div>

  <!-- Sticky footer: sibling prev/next pager (like the explore sheets' NavFooter) on the
       left, the always-visible primary action on the right. Footer treatment mirrors the
       app's modal footers (border-t-2, btn-sm). Only for a route that exists. -->
  {#if route.data != null}
    <footer class="border-surface-100-900 bg-surface-50-950 sticky bottom-0 z-10 mt-auto border-t-2 px-4 py-3">
      <div class="mx-auto flex w-full items-center justify-between gap-2 {PAGE_CHROME_WIDTH}">
        {#if nav != null}
          <div class="flex items-center gap-1.5">
            <SiblingNav {nav} />
          </div>
        {:else}
          <span></span>
        {/if}

        <a class="btn btn-sm preset-filled-primary-500" href={logHref}>
          <Icon name="check" size={16} />
          {m.routes_logAscent()}
        </a>
      </div>
    </footer>
  {/if}
</div>
