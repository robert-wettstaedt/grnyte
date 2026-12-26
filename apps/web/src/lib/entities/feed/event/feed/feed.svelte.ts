import type { EventEntity } from '$lib/entities/feed/event/model/entity'
import { markEventFeedSeen } from '$lib/entities/feed/notification/write/writes'
import { toposByBlockIds } from '$lib/entities/guidebook/topo/model/resources.svelte'
import { reportIfOnline } from '$lib/infra/logging/capture/report'
import type { QueryResource } from '$lib/sync/resource/resource.svelte'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { getGlobalState } from '$lib/ui/context/global.svelte'
import type { CardDensity } from '@grnyte/shared/entities/feed/event/card/card'
import type { EventEntityRef } from '@grnyte/shared/entities/feed/event/entity'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { decodeMetadata } from '@grnyte/shared/entities/feed/event/metadata'
import type { EventObjectType } from '@grnyte/shared/entities/feed/event/object'
import { SvelteSet } from 'svelte/reactivity'
import { eventCard, type EventCardView } from '../card/card'
import { eventList, type EventCursor } from '../model/resources.svelte'
import { firstWindowConfirmed, shownWindowPhase } from './window'

export interface EventFeedFilter {
  /** Narrow to one actor. */
  actorFk?: number
  /** Ascents, or every other kind of edit. */
  category?: 'ascent' | 'update'
  /** Narrow to one region when the user belongs to several. */
  regionFk?: number
  /** Scope to one entity's log: events about it, plus events whose changes name it. */
  scope?: { id: number | string; type: EventObjectType }
}

export interface EventFeedResult {
  /** Take the queued rows into the window on screen, and mark them read. */
  acknowledge: () => void
  /** Online and not yet caught up: the window or what is newer than it is still unconfirmed. */
  readonly arriving: boolean
  /** Offline, the list ends where the device's rows do: older entries need a connection. */
  readonly cut: boolean
  /**
   * Ids of the cards whose changes are open, mutated in place by the feed component.
   *
   * Here rather than per card because only an open card's rows are worth a topo query: the change
   * list behind the toggle is the one thing that draws a photo, so syncing every block's topo tree
   * would charge a reader who never expands anything, again on each "load older".
   */
  readonly expandedIds: SvelteSet<string>
  /** Whether the sync window can still grow. */
  readonly hasMore: boolean
  /** Grow the window by a page. */
  loadOlder: () => void
  /** Rows that arrived while the reader was reading. */
  readonly newCount: number
  /** The window on screen, for `QueryState` to read loading, error and empty off. */
  readonly resource: QueryResource<EventListItem<EventEntity>[]>
  /** The cards, newest first, each already decided. */
  readonly views: EventCardView[]
}

/** Rows per window, and what one "load older" adds. It also caps the pill's count: past a page of
 *  unread rows the number stops being worth the rows it would sync. */
const PAGE_SIZE = 50

export function eventFeed(filter: () => EventFeedFilter = () => ({})): EventFeedResult {
  const global = getGlobalState()

  let limit = $state(PAGE_SIZE)
  /**
   * The newest event the reader has acknowledged, as the pair the list is ordered by.
   *
   * A cursor rather than an id, because event ids do not run with their timestamps: the backfill
   * emitted them in island order, so an id cut would put most of the log on the wrong side of both
   * windows.
   */
  let seen = $state<EventCursor>()

  // Two windows either side of the mark rather than one filtered list: rows that arrive while
  // reading would push the list down under the cursor, and if they merely counted against `limit`
  // they would also push an equal number of old rows off the bottom.
  const events = eventList(() => ({ ...filter(), limit, upTo: seen }))
  const incoming = eventList(() => ({ ...filter(), after: seen, limit: PAGE_SIZE }), {
    enabled: () => seen != null,
  })

  const groups = $derived(groupEvents(events.data, { batches: filter().scope == null }))

  const expandedIds = new SvelteSet<string>()
  // Only the open cards, and among those only the events that say a topo photo changed, which
  // the decoded metadata records. Taking every block event would sync that block's
  // whole topo tree (its topos and their files) for a card that merely renamed it, which is the
  // cost the "open cards only" rule exists to avoid in the first place.
  const expandedBlockIds = $derived(
    topoBlockIds(groups.filter((group) => expandedIds.has(group.id)).flatMap((group) => group.events)),
  )

  const topos = toposByBlockIds(() => expandedBlockIds)

  // Decided once per group, so the component is markup and its lightbox reads the same files the
  // cards show. The scope doubles as what the cards leave out: a feed narrowed to one entity
  // renders on that entity's page, where a row pointing at it links to the page already open.
  const views = $derived(
    groups.map((group) => eventCard(group, global.user?.id, topos.data, omitRef(filter().scope), densityOf(filter()))),
  )

  const acknowledge = () => {
    const newest = incoming.data[0] ?? events.data[0]
    seen = newest == null ? undefined : { createdAt: newest.createdAt, id: newest.id }

    // Persisted only on the UNFILTERED feed. A scoped one (an entity's log, one actor's activity)
    // is a different list, and letting it move the global watermark would mark a region's whole
    // backlog read because somebody opened one sector's history.
    if (seen != null && isGlobal(filter())) {
      // Recorded: a watermark that never moves is a digest repeating what has been read, and
      // nothing else would show it.
      void markEventFeedSeen(Math.round(seen.createdAt), global.user?.id).catch(reportIfOnline)
    }
  }

  // Caught up once the window and newer count are confirmed; latched, since every merge re-targets both.
  let caughtUp = $state(false)
  $effect(() => {
    if (!caughtUp && events.phase.kind === 'answered' && (seen == null || incoming.phase.kind === 'answered')) {
      caughtUp = true
    }
  })

  // Both reset with the filter, since a narrowed feed is a different list: an old mark would hold
  // back rows the reader has never seen, and a window grown by five "load older" taps would come
  // back as five pages of whatever they narrowed to.
  $effect(() => {
    filter()
    limit = PAGE_SIZE
    seen = undefined
    caughtUp = false
  })

  // The first confirmed window counts as read; only what lands after it queues behind the pill. A
  // one-time capture, so not `$derived`: a mark that kept following the newest row holds nothing back.
  $effect(() => {
    if (seen == null && firstWindowConfirmed(events.phase, events.data.length)) {
      acknowledge()
    }
  })

  // An entity's log keeps its rows on hand: they are that entity's own, not another query's leftovers.
  const shown: QueryResource<EventListItem<EventEntity>[]> = {
    get data() {
      return events.data
    },
    get phase() {
      return filter().scope == null ? shownWindowPhase(events.phase, seen != null) : events.phase
    },
  }

  return {
    acknowledge,
    get arriving() {
      return !caughtUp && isOnline()
    },
    get cut() {
      return events.cut === true
    },
    expandedIds,
    get hasMore() {
      // Zero hands back at most `limit` rows, so a full window is the only signal that there are
      // older ones. A window that comes back short is the end of the log.
      return events.cut !== true && events.data.length >= limit
    },
    loadOlder: () => {
      limit += PAGE_SIZE
    },
    get newCount() {
      return incoming.data.length
    },
    get resource() {
      return shown
    },
    get views() {
      return views
    },
  }
}

/** The blocks whose topo photo these events changed, which an open card needs the topos of. */
export function topoBlockIds(events: EventListItem[]): number[] {
  // A plain Set: rebuilt whole per derivation and never mutated, so a reactive one only adds bookkeeping.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  const ids = new Set(
    events.flatMap((event) =>
      event.objectType === 'block' && decodeMetadata(event.metadata).kind === 'topo' ? [Number(event.objectId)] : [],
    ),
  )
  return [...ids].filter(Number.isInteger)
}

/**
 * Whether this surface may draw a field edit quietly.
 *
 * Only where an edit is background to something else. Two surfaces are ABOUT edits and so get
 * every row at full height: the Updates half of the segmented control, where compacting
 * everything would leave a screen with no hierarchy at all rather than a quiet one; and an
 * entity's own log, where a reader came for this one route's history and nothing on the page is
 * noise.
 *
 * Not part of `isGlobal`, which answers a different question (whether the watermark may move) and
 * deliberately ignores `category` for reasons of its own.
 */
function densityOf(filter: EventFeedFilter): CardDensity {
  return filter.scope == null && filter.category !== 'update' ? 'mixed' : 'uniform'
}

/**
 * Whether this feed is the whole thing rather than a slice of it.
 *
 * Only the whole feed may move the persisted watermark, which is what the push digest counts
 * against. `category` is deliberately NOT part of it: the segmented control hides half the rows but
 * the reader is still looking at the global feed, and a digest that re-announced everything they
 * filtered out would be worse than one that skipped a card they chose not to see.
 */
function isGlobal(filter: EventFeedFilter): boolean {
  return filter.actorFk == null && filter.regionFk == null && filter.scope == null
}

/** The scope as the card reads it, whose ids are text. */
function omitRef(scope: EventFeedFilter['scope']): EventEntityRef | undefined {
  return scope == null ? undefined : { id: String(scope.id), type: scope.type }
}
