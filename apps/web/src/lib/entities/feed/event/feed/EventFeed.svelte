<!--
  The card list: day dividers, a load-older button and the "N new" pill that holds the
  scroll while fresh rows queue up.

  Markup over decided cards. The window, the mark behind the pill, the grouping and the
  hydration are `eventFeed()`, so the same component serves the global feed and any
  scoped one.
-->
<script lang="ts">
  import RelativeTime from '$lib/components/display/text/RelativeTime.svelte'
  import type { EventCardView } from '$lib/entities/feed/event/card/card'
  import MediaLightbox from '$lib/entities/guidebook/file/media/viewer/MediaLightbox.svelte'
  import { m } from '$lib/paraglide/messages'
  import { pillSurface } from '$lib/ui/connectivity/pill.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
  import { SvelteSet } from 'svelte/reactivity'
  import { fade } from 'svelte/transition'
  import EventCard from '../card/EventCard.svelte'

  interface Props {
    /** The window on screen is not confirmed yet. Shares the pill's slot, and yields it to new rows. */
    arriving?: boolean
    /** Offline, the list ends where the device's rows do: older entries need a connection. */
    cut?: boolean
    /**
     * Ids of the cards whose changes are open. Passed in (and mutated in place) rather than
     * kept per card, because the feed fetches what only an open card renders. A caller that
     * does not care leaves it alone and gets a set of its own.
     */
    expandedIds?: SvelteSet<string>
    /** Whether the sync window can still grow. */
    hasMore?: boolean
    /**
     * Whether this feed mounts the viewer its thumbnails open. Off for a feed rendered onto a
     * page that already has one: both would match the same `?media` id and stack two viewers
     * (see MediaLightbox), and on such a page the file is in the page's own set anyway.
     */
    lightbox?: boolean
    /** Rows that arrived while the user was reading. Merging stays explicit so the
     *  list never jumps under the cursor. */
    newCount?: number
    onLoadOlder?: () => void
    onMergeNew?: () => void
    /** The cards, newest first, already decided by `cardView`. */
    views: readonly EventCardView[]
  }

  const {
    arriving = false,
    cut = false,
    expandedIds = new SvelteSet<string>(),
    hasMore = false,
    lightbox = true,
    newCount = 0,
    onLoadOlder,
    onMergeNew,
    views,
  }: Props = $props()

  // `createdAt` is a moment, but a divider labels a calendar day. See `calendarDay`.

  // A divider goes above the first card of each day, so the list stays one flat sequence
  // rather than nested per-day arrays (which would break the "N new" merge at a boundary).
  const rows = $derived(
    views.map((view, index) => {
      const day = calendarDay(view.createdAt)
      return { day, startsDay: index === 0 || calendarDay(views[index - 1].createdAt) !== day, view }
    }),
  )

  // One viewer for the whole list: mounting a lightbox per card would open several at
  // once on the same `?media` param (see MediaLightbox).
  const files = $derived(views.flatMap((view) => view.files))

  /**
   * Cards that render normally before `content-visibility: auto` takes over below.
   *
   * Roughly a phone screenful. The first cards are on screen anyway, so skipping their layout and
   * paint would buy nothing and only risks the browser measuring them at the placeholder size for
   * one frame.
   */
  const EAGER_CARDS = 6

  // The surface's pill: "N new" as its action, and syncing until the connection has caught up, which
  // outlasts the queries since a reopened one reports last session's answer at once.
  const pill = pillSurface()
  $effect(() =>
    pill?.offer(() =>
      newCount > 0 && onMergeNew != null
        ? { icon: 'arrow-up-down', kind: 'action', label: m.feed_newActivity({ count: newCount }), onclick: onMergeNew }
        : undefined,
    ),
  )
  const pillHolder = {}
  $effect(() => {
    if (arriving) {
      return pill?.hold(pillHolder)
    }
  })
</script>

<div class="space-y-3">
  {#each rows as { day, startsDay, view }, index (view.id)}
    {#if startsDay}
      <h2 class="text-surface-600-400 px-1 pt-1 text-xs font-bold tracking-wide uppercase">
        <RelativeTime day at={day} />
      </h2>
    {/if}

    <!-- The card swaps its own compact row for its full self, and for the length of that swap both
         halves are in the DOM. Unwrapped they would be two children of `space-y-3` for 150ms, so
         everything below would jerk down by a gap and back up again. One wrapper, one gap.

         Off screen, that same wrapper is also where the feed stops paying for cards nobody is
         looking at: a synced window opens at 50 rows and only grows from there (`load older` adds
         another 50 and nothing prunes the old ones), so everything past the first screenful skips
         layout and paint until it scrolls near.

         Two things this leans on. `content-visibility: auto` implies `contain: layout paint style`,
         which makes each wrapper a containing block and a stacking context, so it is only safe
         because every overlay a card can open (the lightbox, the reaction sheet) portals out of the
         list; keep it that way. And the intrinsic size MUST keep its `auto` keyword: the card grows
         when it expands, and without `auto` remembering the size it last rendered at, an expanded
         card that scrolled away would come back at the placeholder height and yank the scroll
         position. The one cost: Safari 18.0 to 18.6 does not find skipped content with find-in-page
         (fixed in 26), so on those a browser search misses cards below the fold. -->
    <div class={index >= EAGER_CARDS ? '[contain-intrinsic-size:auto_11rem] [content-visibility:auto]' : undefined}>
      <EventCard {view} onToggle={(open) => (open ? expandedIds.add(view.id) : expandedIds.delete(view.id))} />
    </div>
  {/each}

  {#if hasMore}
    <button type="button" class="btn bg-surface-100-900 border-surface-200-800 w-full border" onclick={onLoadOlder}>
      {m.feed_loadOlder()}
    </button>
  {:else if cut}
    <p class="text-surface-600-400 py-2 text-center text-sm" transition:fade={{ duration: motion(150) }}>
      {m.feed_olderNeedConnection()}
    </p>
  {/if}
</div>

{#if lightbox}
  <MediaLightbox items={files} />
{/if}
