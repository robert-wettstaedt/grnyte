<script lang="ts">
  import { resolve } from '$app/paths'
  import RouteList from '$lib/components/display/entity/EntityRow/RouteList.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import Image from '$lib/components/display/visual/Image/Image.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import SkeletonRows from '$lib/components/feedback/Skeleton/SkeletonRows.svelte'
  import { getGradeBand } from '$lib/entities/guidebook/attributes/grade/scale/color'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import NotUploadedBadge from '$lib/entities/guidebook/file/upload/dropzone/NotUploadedBadge.svelte'
  import Selectable from '$lib/entities/guidebook/merge/picker/Selectable.svelte'
  import type { Selection } from '$lib/entities/guidebook/merge/picker/selection.svelte'
  import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
  import Topo from '$lib/entities/guidebook/topo/view/Topo.svelte'
  import { userAscentStatus } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import { formatDistance } from '$lib/map/base/map'
  import { userLocation } from '$lib/map/locate/userLocation.svelte'
  import { m } from '$lib/paraglide/messages.js'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { SegmentedControl } from '@skeletonlabs/skeleton-svelte'
  import type { Snippet } from 'svelte'
  import { SvelteMap } from 'svelte/reactivity'
  import { fade } from 'svelte/transition'

  interface Props {
    /** Trailing in the heading row, after the count. */
    action?: Snippet
    /** Blocks beneath the area, already ordered by the query. */
    blocks: BlockDetail[]
    /** The routes on hand may be counted (see `summaryOf`). */
    counted: boolean
    /** Either query failed, so nothing more is coming. */
    failed?: boolean
    /** Route ids the active route filter keeps; null with no filter. */
    matching?: null | Set<number>
    /** Every route beneath the area; grouped here by `blockFk`. */
    routes: RouteListItem[]
    /** Select mode, where a block's heading ticks it instead of opening it. */
    selection?: Selection
    /** Both lists are whole, so a "none" is true. */
    settled: boolean
  }

  const { action, blocks, counted, failed = false, matching = null, routes, selection, settled }: Props = $props()

  const global = getGlobalState()

  const ascentStatus = userAscentStatus(() => global.user?.id)

  const routesByBlock = $derived.by(() => {
    const map = new SvelteMap<number, RouteListItem[]>()
    for (const route of routes) {
      const list = map.get(route.blockFk)
      if (list == null) {
        map.set(route.blockFk, [route])
      } else {
        list.push(route)
      }
    }
    return map
  })

  // Only request location once there's a block to measure against, so areas with
  // no geolocated blocks never trigger a permission dialog. Live-updates as the
  // user moves through the area.
  const hasGeo = $derived(blocks.some((block) => block.geolocation != null))
  const location = userLocation(() => hasGeo)

  // Routes list vs. full-width topo images per block.
  let view = $state<'routes' | 'topos'>('routes')
</script>

<!-- Always there, so the count and Select never insert above blocks already on screen. -->
<div class="flex items-center justify-between">
  <h2 class="text-surface-600-400 text-sm font-bold tracking-wider uppercase">{m.common_blocks()}</h2>
  <span class="flex items-center gap-3">
    {#if blocks.length > 0}
      <span class="text-surface-500 text-[11px] font-semibold tabular-nums">
        {m.blocks_count({ count: blocks.length })}
      </span>
    {/if}
    {@render action?.()}
  </span>
</div>

{#if blocks.length > 0}
  <SegmentedControl value={view} onValueChange={(details) => (view = details.value as typeof view)}>
    <SegmentedControl.Control class="w-full">
      <SegmentedControl.Indicator class="preset-filled-primary-500" />
      <SegmentedControl.Item value="routes">
        <SegmentedControl.ItemText
          class="data-[state=checked]:text-primary-contrast-500 inline-flex items-center gap-2"
        >
          <Icon name="list" size={17} />
          {m.blocks_viewRoutes()}
        </SegmentedControl.ItemText>
        <SegmentedControl.ItemHiddenInput />
      </SegmentedControl.Item>
      <SegmentedControl.Item value="topos">
        <SegmentedControl.ItemText
          class="data-[state=checked]:text-primary-contrast-500 inline-flex items-center gap-2"
        >
          <Icon name="image" size={17} />
          {m.blocks_viewTopos()}
        </SegmentedControl.ItemText>
        <SegmentedControl.ItemHiddenInput />
      </SegmentedControl.Item>
    </SegmentedControl.Control>
  </SegmentedControl>
{/if}

<!-- A held row while the blocks load, then the empty line at its height, so "none" does not pull
     the page up. Offline and never confirmed, nothing, as before. -->
{#if blocks.length === 0}
  {#if settled}
    <p class="text-surface-600-400 flex h-16 items-center text-sm">{m.areas_noBlocks()}</p>
  {:else if failed}
    <QueryError compact />
  {:else if isOnline()}
    <SkeletonRows count={1} lead="thumb" />
  {/if}
{/if}

{#each blocks as block (block.id)}
  {@const blockRoutes = routesByBlock.get(block.id) ?? []}
  {@const distance =
    block.geolocation != null && location.current != null
      ? formatDistance(location.current, { lat: block.geolocation.lat, long: block.geolocation.long })
      : null}
  <section class="space-y-2">
    <Selectable id={block.id} label={block.name} {selection}>
      <a
        class="group flex items-center justify-between gap-2"
        href={resolve('/(app)/(shell)/(explore)/(map)/blocks/[id]', { id: String(block.id) })}
      >
        <span class="flex min-w-0 items-center gap-1">
          <h2
            class="text-surface-600-400 group-hover:text-primary-400 truncate text-sm font-bold tracking-wider uppercase transition-colors"
          >
            {block.name}
          </h2>
          <Icon
            name="chevron-right"
            size={14}
            class="text-surface-500 group-hover:text-primary-400 shrink-0 transition-colors"
          />
        </span>

        <span class="text-surface-500 flex shrink-0 items-center gap-1.5 text-[11px] font-semibold tabular-nums">
          {#if block.pending}
            <NotUploadedBadge />
          {/if}
          {#if block.geolocation == null}
            <Icon name="alert-triangle" size={14} class="text-warning-500" title={m.blocks_noLocation()} />
          {:else}
            {#if block.geolocation.estimated}
              <Icon name="map-pin-search" size={14} class="text-warning-500" title={m.blocks_estimatedLocation()} />
            {/if}
            {#if distance != null}
              <span class="flex items-center gap-1">
                <Icon name="map-pin" size={12} />
                {distance}
              </span>
            {/if}
          {/if}
          {#if counted && blockRoutes.length > 0}
            {#if block.geolocation == null || block.geolocation.estimated || distance != null}
              <span class="opacity-40" aria-hidden="true">·</span>
            {/if}
            {matching == null
              ? m.routes_routesCount({ count: blockRoutes.length })
              : m.routes_matchingCount({
                  count: blockRoutes.length,
                  matching: blockRoutes.filter((route) => matching.has(route.id)).length,
                })}
          {/if}
        </span>
      </a>
    </Selectable>

    {#key view}
      <div in:fade={{ duration: 150 }} inert={selection?.active}>
        {#if view === 'topos'}
          {#if block.topoImages.length > 0}
            <div class="flex flex-col gap-3">
              {#each block.topoImages as image (image.id)}
                <a
                  class="block"
                  href={resolve('/(app)/(shell)/(explore)/blocks/[id]/topos/[topoId]', {
                    id: String(block.id),
                    topoId: String(image.id),
                  })}
                  aria-label={m.topos_alt()}
                >
                  <Topo
                    class="w-full"
                    imagePath={image.path}
                    width={image.width}
                    height={image.height}
                    alt={m.topos_alt()}
                    lines={blockRoutes
                      .filter((route) => route.topoImagePath === image.path && route.topoPoints != null)
                      .map((route) => ({
                        band: getGradeBand(route.gradeFk),
                        id: route.id,
                        points: route.topoPoints ?? [],
                      }))}
                  />
                </a>
              {/each}
            </div>
          {:else if settled}
            <p class="text-surface-600-400 text-sm">{m.topos_none()}</p>
          {/if}
        {:else if blockRoutes.length > 0}
          <RouteList
            dimmed={matching == null ? undefined : (id) => !matching.has(id)}
            routes={blockRoutes}
            status={ascentStatus}
          />
        {:else}
          <div class="flex items-center gap-2">
            {#each block.topoImages as image (image.id)}
              <span class="size-13 flex-none overflow-hidden rounded-xl">
                <Image path={image.path} alt={m.topos_alt()} class="h-full w-full" previewWidth={256} />
              </span>
            {/each}

            {#if settled}
              <p class="text-surface-600-400 text-sm">{m.blocks_noRoutes()}</p>
            {/if}
          </div>
        {/if}
      </div>
    {/key}
  </section>
{/each}

<!-- Below the list it fails, so it appends rather than pushing the blocks down. -->
{#if failed && blocks.length > 0}
  <QueryError compact />
{/if}
