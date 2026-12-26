<!--
  One event, on a page of its own, with its thread under it.

  What a notification links to: the exact comment or event it was about, not just the route or
  area the card happened to be on, so the reader lands where the conversation is instead of
  scrolling a feed sheet, behind however many days, inside a sheet that has no URL.
  `notifications.event_fk` and `reaction_fk` exist for exactly this.

  Outside `(shell)`, so it carries no nav rail and no tab bar. It is a screen you arrive at from
  somewhere specific (a notification, a card) and leave by going back, exactly like the topo viewer
  and the editors under `areas/`; the tab bar would offer three ways out of a conversation and
  cover the composer with the third.

  The thread renders in flow rather than in the sheet the feed opens: this screen is already about
  this one event, so a second surface over it would only be something else to dismiss, and
  `?comment=<id>` needs a comment that is on the page to scroll to.
-->
<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { resolveFallback } from '$lib/components/feedback/QueryState/fallback'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import { eventCard } from '$lib/entities/feed/event/card/card'
  import EventCard from '$lib/entities/feed/event/card/EventCard.svelte'
  import { topoBlockIds } from '$lib/entities/feed/event/feed/feed.svelte'
  import { eventList } from '$lib/entities/feed/event/model/resources.svelte'
  import CommentComposer from '$lib/entities/feed/reaction/comments/CommentComposer.svelte'
  import Comments from '$lib/entities/feed/reaction/comments/Comments.svelte'
  import { createThread } from '$lib/entities/feed/reaction/comments/thread.svelte'
  import MediaLightbox from '$lib/entities/guidebook/file/media/viewer/MediaLightbox.svelte'
  import { toposByBlockIds } from '$lib/entities/guidebook/topo/model/resources.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'

  const global = getGlobalState()

  // Digits only, the same grammar the feed reads its filter ids with: anything else is not an id,
  // and `Number('')` is 0, which would query for an event nobody has.
  const eventId = $derived(/^\d+$/.test(page.params.id ?? '') ? Number(page.params.id) : 0)
  const highlightId = $derived.by(() => {
    const value = page.url.searchParams.get('comment')
    return value != null && /^\d+$/.test(value) ? Number(value) : undefined
  })

  // The feed's own query, narrowed to one row. Grouped and decided exactly as it is there, so the
  // card reads identically to the one the reader would have found by scrolling.
  const events = eventList(() => ({ ids: [eventId], limit: 1 }))
  // Topos only once the card is open, as on the feed. Closed again whenever the id changes, like the keyed card.
  let expanded = $derived.by(() => {
    void eventId
    return false
  })
  const topos = toposByBlockIds(() => (expanded ? topoBlockIds(events.data) : []))
  const views = $derived(groupEvents(events.data).map((group) => eventCard(group, global.user?.id, topos.data)))

  const event = $derived(events.data[0])

  // Held by the page rather than by a thread component, because the two halves are split across
  // the scroll area and the pinned footer: the list and the composer have to be the same thread.
  // `regionFk` off the event row, which is the same place the card reads it: 0 until it syncs, and
  // the composer that needs it only renders once it has.
  const thread = createThread(() => ({ eventId, regionFk: event?.regionFk ?? 0 }), { highlight: () => highlightId })

  // The composer answers the thread on screen, so it shows exactly when `QueryState` shows one.
  const threadShown = $derived(
    views[0] != null && event != null && resolveFallback([{ phase: events.phase }]).kind === 'open',
  )
</script>

<svelte:head>
  <title>{m.comments_title()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- A column that owns the viewport: header, one scrolling middle, composer pinned to the bottom
     edge. The composer is the reason. In a page that scrolls as one, writing four lines pushes the
     box off the bottom of the screen, so the reader is typing into something they cannot see; and
     a thread is read upward from the newest, which is exactly where the box has to stay. -->
<main class="flex min-h-0 flex-1 flex-col overflow-hidden">
  <PageHeader onback={() => back(resolve('/(app)/(shell)/feed'))} title={m.feed_title()} />

  <!-- The scroll area and its column sit outside `QueryState`, so the skeleton and the not-found
       state are as wide as the card; the composer stays pinned below the scroll area. -->
  <div class="flex min-h-0 flex-1 flex-col">
    <div class="min-h-0 flex-1 overflow-y-auto">
      <div class="container mx-auto max-w-3xl px-4 py-4">
        <QueryState class="gap-5" resource={events}>
          {#snippet ready()}
            {#if views[0] != null && event != null}
              <!-- `commentsInline`: the card's own bar keeps its emoji and drops the comment button,
                   because the thread it would open is already on the page underneath it. -->
              {#key eventId}
                <EventCard commentsInline onToggle={(open) => (expanded = open)} view={views[0]} />
              {/key}

              <section class="space-y-3">
                <!-- A count, not the bare word: this screen exists to show a conversation, and how
                     much of one there is to read is the first thing worth knowing. The rule carries
                     the section break so the heading does not have to be loud to be one. -->
                <h2
                  class="text-surface-600-400 border-surface-200-800 border-b pb-2 text-xs font-bold tracking-wide uppercase"
                >
                  {event.commentCount === 0 ? m.comments_title() : m.comments_show({ count: event.commentCount })}
                </h2>

                <Comments {thread} />
              </section>
            {/if}
          {/snippet}

          <!-- A deleted event takes its thread with it (`event_fk` cascades), so a link to one is a
               link to something that is really gone rather than something still loading. Also where a
               reader who has left the region lands, since the row simply stops syncing to them. -->
          {#snippet empty()}
            <div class="space-y-1 py-10 text-center">
              <span
                class="bg-surface-200-800 text-surface-600-400 mx-auto mb-3 grid size-14 place-items-center rounded-2xl"
              >
                <Icon name="messageCircle" size={24} />
              </span>

              <p class="text-surface-950-50 font-semibold">{m.events_notFound()}</p>
              <p class="text-surface-600-400 text-sm">{m.events_notFoundBody()}</p>

              <a class="btn preset-tonal-surface mt-3" href={resolve('/(app)/(shell)/feed')}>
                {m.notifications_emptyAction()}
              </a>
            </div>
          {/snippet}
        </QueryState>
      </div>
    </div>

    <!-- Outside the scroll area, so nothing can pass under it and it needs no reserved height:
         the same arrangement `Modal.mobile` uses for the sheet's footer. Only under a thread. -->
    {#if threadShown}
      <div class="border-surface-200-800 bg-surface-50-950 border-t">
        <div class="container mx-auto max-w-3xl px-4 py-3">
          <!-- Opened from the refusal notice: the refused words, to post again. -->
          <CommentComposer restoreId={page.url.searchParams.get('restore')} {thread} />
        </div>
      </div>
    {/if}
  </div>
</main>

<!-- The card draws thumbnails only: whoever renders it mounts the viewer they open, as `EventFeed` does. -->
<MediaLightbox items={views.flatMap((view) => view.files)} />
