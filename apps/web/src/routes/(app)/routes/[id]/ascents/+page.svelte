<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import SkeletonText from '$lib/components/feedback/Skeleton/SkeletonText.svelte'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import OfflineNotice from '$lib/components/status/OfflineNotice.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import PushSetup from '$lib/entities/feed/notification/push/PushSetup.svelte'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import MediaLightbox from '$lib/entities/guidebook/file/media/viewer/MediaLightbox.svelte'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import type { AscentType, RouteAscent } from '$lib/entities/logbook/ascent/model/dto'
  import { routeAscentList } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import AscentRow from '$lib/entities/logbook/ascent/summary/AscentRow.svelte'
  import { splitAscents } from '$lib/entities/logbook/ascent/summary/list'
  import { ASCENT_TYPES, STATUS } from '$lib/entities/logbook/ascent/type/AscentType.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { expectingMore, summaryOf } from '$lib/sync/resource/resource.svelte'
  import { refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion, prefersStill } from '$lib/ui/context/motion.svelte'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { flip } from 'svelte/animate'
  import { fade, slide } from 'svelte/transition'

  const global = getGlobalState()

  const routeId = $derived.by(rowNid('routes', () => page.params.id))
  const route = routeDetail(() => routeId)
  const ascents = routeAscentList(() => routeId)

  const routeHref = $derived(entityHref('routes', routeId))

  // The route itself is preloaded and renders offline; everyone's ascents on it are not kept, and
  // the replica holds whatever fragment other preloads left behind. Every number on this screen is
  // derived from that list: the header tally, the filter chip counts, the "community" heading, and
  // "no ascents yet", so unless the list is trustworthy none of them may be shown. Rendering them
  // anyway said "0 ascents" on a route with fifty, and dropped the community section in silence.
  // Trustworthy is `settled`; merely loading shows the rows that are here, never the offline notice.
  const ascentsUnavailable = $derived(ascents.phase.kind === 'unavailable')

  let filter = $state<'all' | AscentType>('all')

  const countByType = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- rebuilt wholesale per derivation
    const counts = new Map<AscentType, number>()
    for (const ascent of ascents.data) {
      counts.set(ascent.type, (counts.get(ascent.type) ?? 0) + 1)
    }
    return counts
  })

  // Filter chips: everything, or one ascent type. "All" is only the first chip.
  const chips = $derived([
    { color: 'var(--color-primary-400)', count: ascents.data.length, key: 'all' as const, label: m.ascents_filterAll },
    ...ASCENT_TYPES.map(({ label, type }) => ({
      color: STATUS[type].color,
      count: countByType.get(type) ?? 0,
      key: type,
      label,
    })),
  ])

  const filtered = $derived(ascents.data.filter((ascent) => filter === 'all' || ascent.type === filter))
  const split = $derived(splitAscents(filtered, global.user?.id))

  // The same rows in the same order keep their array, so a section that only moved because its
  // sibling slid does not re-run its keyed each, whose `animate:flip` would lag the rows behind.
  const keepIfSame = () => {
    let last: RouteAscent[] = []
    return (next: RouteAscent[]) =>
      next.length === last.length && next.every((ascent, i) => ascent === last[i]) ? last : (last = next)
  }
  const sameMine = keepIfSame()
  const sameCommunity = keepIfSame()
  const mine = $derived(sameMine(split.mine))
  const community = $derived(sameCommunity(split.community))
  const ascentCount = $derived(summaryOf(ascents.phase, ascents.data.length))
  const communityCount = $derived(summaryOf(ascents.phase, community.length))

  // Viewer siblings: every row's files, newest upload first, so paging next/prev
  // follows the on-screen row order (rows render newest-first). Unfiltered so an
  // open file survives chip changes.
  const viewerFiles = $derived(ascents.data.flatMap((ascent) => ascent.files).sort((a, b) => b.createdAt - a.createdAt))

  // Deep link from /ascents/[id]: highlight the row and scroll it into view once
  // it has synced in and rendered.
  const targetId = $derived(Number(page.url.searchParams.get('ascent')) || null)
  let scrolledTo = $state<null | number>(null)
  $effect(() => {
    if (targetId == null || scrolledTo === targetId || ascents.data.length === 0) return
    const el = document.getElementById(`ascent-${targetId}`)
    if (el == null) return
    scrolledTo = targetId
    el.scrollIntoView({ block: 'center' })
  })

  // Rows reorder and fade as the filter changes; a Svelte transition ignores the media query.
  const flipDuration = $derived(motion(200))
  const fadeDuration = $derived(motion(150))

  const chipStyle = (active: boolean, color: string) =>
    active
      ? `background:color-mix(in oklab, ${color} 20%, transparent); color:${color}; border-color:color-mix(in oklab, ${color} 45%, transparent)`
      : undefined
</script>

<svelte:head>
  <title>{m.ascents_title()} – {route.data?.name ?? m.common_route()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- The header and the column render in every state; only the rows wait for the route. -->
<div class="flex min-h-full w-full flex-col">
  <PageHeader onback={() => back(routeHref)}>
    <div class="flex min-w-0 flex-1 flex-col">
      <!-- The line is held while the route loads, so the header neither grows nor sits off-centre. -->
      <span class="text-surface-600-400 truncate text-xs">
        {#if route.data == null && expectingMore(route.phase)}
          <SkeletonText />
        {:else if route.data != null}
          {route.data.name} · {gradeLabel(global.grades, global.gradingScale, route.data.gradeFk)}{ascentCount != null
            ? ` · ${m.ascents_count({ count: ascentCount })}`
            : ''}
        {/if}
      </span>
      <span class="text-base font-bold">{m.ascents_title()}</span>
    </div>

    {#snippet bottom()}
      <!-- Every chip carries a count off the same list, so they go together with it. -->
      <div class={['-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5', ascentsUnavailable && 'hidden']}>
        {#each chips as { color, count, key, label } (key)}
          <button
            class={[
              'border-surface-200-800 flex h-8.5 flex-none items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-bold transition-colors',
              filter !== key && 'bg-surface-100-900 text-surface-600-400',
            ]}
            onclick={() => (filter = key)}
            style={chipStyle(filter === key, color)}
            type="button"
          >
            {label()}
            {#if summaryOf(ascents.phase, count) != null}
              <span class="font-semibold opacity-65" transition:fade={{ duration: fadeDuration }}>{count}</span>
            {/if}
          </button>
        {/each}
      </div>
    {/snippet}
  </PageHeader>

  <div class="mx-auto flex w-full max-w-screen-sm flex-col px-4 py-4">
    <!-- A row's review line (design D10) draws with the rows, never into them after. -->
    <QueryState forceState={refusalsAnswered() ? undefined : 'loading'} notFound={m.routes_notFound()} resource={route}>
      {#snippet ready(detail)}
        <!-- One section shape for both lists. `mine` frames every row, `community` only the
             deep-linked one; the id is what the scroll effect above looks up. -->
        {#snippet ascentSection(list: RouteAscent[], heading: string, headingClass: string, frameAll: boolean)}
          <section class="flex flex-col gap-2">
            <h2 class={['text-xs font-bold tracking-wider uppercase', headingClass]}>{heading}</h2>
            {#each list as ascent (ascent.uuid)}
              <div animate:flip={{ duration: flipDuration }} transition:fade={{ duration: fadeDuration }}>
                <AscentRow
                  {ascent}
                  expanded={ascent.id === targetId}
                  highlight={frameAll || ascent.id === targetId}
                  id={`ascent-${ascent.id}`}
                  routeName={detail.name}
                />
              </div>
            {/each}
          </section>
        {/snippet}

        {#if ascentsUnavailable}
          <OfflineNotice excluded />
        {:else}
          <!-- This is where logging an ascent lands, so it is the moment somebody has just put
             something into the app and might want to hear when others touch it. Only shown once
             they have an ascent here, and only to somebody who has not answered the ask yet: the
             dismissal flag is shared with every other surface, and the card retires itself once
             permission is granted. -->
          <!-- A chip that empties a section removes it whole, and the rows' own fades do not run for
               that, so the section slides as one. The empty note waits for it to finish. The space
               below the logbook is its padding, not the column's gap, so the slide collapses it too. -->
          {#if mine.length > 0}
            <div class="flex flex-col gap-5 pb-5 last:pb-0" transition:slide={{ duration: fadeDuration }}>
              <PushSetup dismissible />

              {@render ascentSection(mine, m.ascents_yourLogbook(), 'text-primary-400', true)}
            </div>
          {/if}

          {#if community.length > 0}
            <div transition:slide={{ duration: fadeDuration }}>
              {@render ascentSection(
                community,
                communityCount != null ? `${m.ascents_community()} · ${communityCount}` : m.ascents_community(),
                'text-surface-600-400',
                false,
              )}
            </div>
          {/if}

          {#if ascents.phase.kind === 'error'}
            <QueryError compact />
          {:else if expectingMore(ascents.phase)}
            <p
              class="text-surface-600-400 flex items-center gap-2 text-sm"
              role="status"
              transition:fade={{ duration: fadeDuration }}
            >
              <span class={prefersStill() ? '' : 'animate-spin'}><Icon name="sync" size={14} /></span>
              {m.common_syncing()}
            </p>
          {:else if ascents.phase.kind === 'answered' && filtered.length === 0}
            <p class="text-surface-600-400 text-sm" in:fade={{ delay: fadeDuration, duration: fadeDuration }}>
              {m.ascents_empty()}
            </p>
          {/if}
        {/if}
      {/snippet}
    </QueryState>
  </div>

  <!-- One viewer for every row's thumbs; unfiltered so an open file survives chip changes. -->
  {#if route.data != null}
    <MediaLightbox items={viewerFiles} shareText={route.data.name} />
  {/if}
</div>
