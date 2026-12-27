import type { EventEntity } from '$lib/entities/feed/event/model/entity'
import { usersSettled } from '$lib/sync/powersync/db/db.svelte'
import { sqlResource } from '$lib/sync/powersync/live/resource.svelte'
import { toEventRow } from '$lib/sync/powersync/streams/shape/eventRows'
import { createResource, holdWhileArriving, type QueryResource } from '$lib/sync/resource/resource.svelte'
import { queries } from '$lib/sync/zero/query/queries'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { getGlobalState } from '$lib/ui/context/global.svelte'
import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import type { EventObjectType } from '@grnyte/shared/entities/feed/event/object'
import { cardsOf, windowAnswer, windowParameters, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import {
  EVENT_LATEST_AREA_SQL,
  EVENT_LATEST_BLOCK_SQL,
  EVENT_LATEST_ROUTE_SQL,
  EVENT_WINDOW_SQL,
  EVENTS_BY_ID_SQL,
} from '@grnyte/shared/powersync/sql'
import type { QueryPhase } from '@grnyte/shared/sync/phase'
import { toEvent } from './mapper'

/** A place in the list, as the pair the list is ordered by. See `queries.ts`. */
export interface EventCursor {
  createdAt: number
  id: number
}

export interface EventListFilter {
  /** Narrow to one actor. */
  actorFk?: number
  /** Only rows newer than this one: what has landed since the reader last looked. */
  after?: EventCursor
  /** Ascents, or every other kind of edit. */
  category?: 'ascent' | 'update'
  /** Exactly these events, which is how one event's own page renders the feed's card for it. */
  ids?: number[]
  /** Sync window. Defaults to the query's 50; bump it to load older rows. */
  limit?: number
  /** Narrow to one region when the user belongs to several. */
  regionFk?: number
  /**
   * Scope to one entity's log: events ABOUT that record, plus events whose changes name it. That
   * second half is what lets a block find the reorder that moved it, whose object is its area.
   */
  scope?: { id: number | string; type: EventObjectType }
  /** Only rows at or older than this one: the window the reader has acknowledged. */
  upTo?: EventCursor
}

// The card reads the feed's events with guidebook, activity, media and member rows.
const STREAMS = ['feed', 'guidebook', 'region_activity', 'media', 'members']
const LATEST = { area: EVENT_LATEST_AREA_SQL, block: EVENT_LATEST_BLOCK_SQL, route: EVENT_LATEST_ROUTE_SQL }
const DEFAULT_LIMIT = 50

type Kind = 'ids' | 'latest' | 'server' | 'window'

/**
 * `listEvents` from the device where it holds the answer: the feed down to its horizon, an entity's newest event, a
 * windowed event by id. Everything else, and past the horizon online, is the server read. `cut`: offline past the
 * horizon, the list ends where the device's rows do.
 */
export function eventList(
  filter: () => EventListFilter = () => ({}),
  opts?: { enabled?: () => boolean },
): QueryResource<EventListItem<EventEntity>[]> & { readonly cut: boolean } {
  const global = getGlobalState()
  const on = () => opts?.enabled?.() !== false
  const kind = $derived(kindOf(filter()))
  const limit = $derived(filter().limit ?? DEFAULT_LIMIT)
  const items = (cards: string[]) => cards.map((card) => toEvent(toEventRow(card), global.userRegions, usersSettled()))

  const window = sqlResource(
    () => EVENT_WINDOW_SQL,
    () => windowParameters({ ...filter(), limit }),
    (rows: WindowRow[]) => windowAnswer(rows, limit, filter().after),
    () => STREAMS,
    { enabled: () => on() && kind === 'window' },
  )
  const windowItems = $derived(items(window.data.cards))

  const latest = sqlResource(
    () => LATEST[(filter().scope?.type ?? 'area') as keyof typeof LATEST] ?? EVENT_LATEST_AREA_SQL,
    () => [Number(filter().scope?.id ?? 0)],
    (rows: { card: null | string }[]) => items(cardsOf(rows)),
    () => STREAMS,
    { enabled: () => on() && kind === 'latest' },
  )

  const ids = $derived((filter().ids ?? []).filter((id, index, all) => all.indexOf(id) === index))
  const byId = sqlResource(
    () => EVENTS_BY_ID_SQL,
    () => [JSON.stringify(ids)],
    (rows: { card: string; feed_recent: number }[]) => ({
      // A latest-only event's emoji are not on the device: its page is the server's.
      held: rows.length === ids.length && rows.every((row) => row.feed_recent === 1),
      items: items(rows.map((row) => row.card))
        .toSorted((a, b) => b.createdAt - a.createdAt || b.id - a.id)
        .slice(0, limit),
    }),
    () => STREAMS,
    { enabled: () => on() && kind === 'ids' },
  )

  const active = $derived(kind === 'latest' ? latest : kind === 'ids' ? byId : window)
  const device: QueryResource<EventListItem<EventEntity>[]> = {
    get data() {
      if (kind === 'latest') return latest.data
      return kind === 'ids' ? byId.data.items : windowItems
    },
    get phase(): QueryPhase {
      const phase = active.phase
      // The window statement always answers a row, for its horizon: the list itself may still be empty.
      return phase.kind === 'answered' ? { empty: this.data.length === 0, kind: 'answered' } : phase
    },
  }

  // The device answered, and not the whole list.
  const short = $derived(
    device.phase.kind === 'answered' &&
      ((kind === 'window' && !window.data.complete) || (kind === 'ids' && !byId.data.held)),
  )
  const key = $derived(JSON.stringify(filter()))
  // The list the server answered last: kept offline, never swapped back to the device's shorter rows.
  let answeredKey = $state<string>()
  // An event page the device cannot answer waits for the server, offline too: it never says "not found".
  const serverWanted = $derived(kind === 'server' || (short && (kind === 'ids' || isOnline() || answeredKey === key)))
  // The server read: its source asks the app server.
  const server = createResource(
    () => queries.listEvents(filter()),
    (rows) => rows.map((row) => toEvent(row, global.userRegions)),
    { enabled: () => on() && serverWanted, offline: 'excluded' },
  )
  $effect(() => {
    if (serverWanted && server.phase.kind === 'answered') answeredKey = key
  })

  // The rows last shown, by the list apart from its window: neither source carries them across a window move.
  const list = $derived(JSON.stringify({ ...filter(), limit: undefined, upTo: undefined }))
  let shown: undefined | { data: EventListItem<EventEntity>[]; list: string }
  const current = () => (serverWanted ? server : device)
  const holding = () => current().phase.kind !== 'answered' && shown?.list === list && shown.data.length > 0

  const resource = {
    // Offline past the window, kept server rows included: older ones need a connection either way.
    get cut() {
      return kind === 'window' && short && !isOnline()
    },
    get data() {
      const source = current()
      if (source.phase.kind === 'answered') {
        // Offline past what the server showed: its rows stay, under any newer ones, and the list ends below them.
        if (this.cut && shown?.list === list && shown.data.length > source.data.length) {
          return newerOnTop(source.data, shown.data)
        }
        shown = { data: source.data, list }
        return source.data
      }
      return holding() ? shown!.data : source.data
    },
    get phase(): QueryPhase {
      return holding() ? { kind: 'arriving' } : current().phase
    },
  }
  holdWhileArriving(resource)
  return resource
}

/** Which read answers a filter: the device holds the feed's window, each entity's newest event and their cards. */
function kindOf(filter: EventListFilter): Kind {
  if (filter.actorFk != null) return 'server'
  if (filter.scope != null) return filter.limit === 1 && filter.scope.type in LATEST ? 'latest' : 'server'
  return filter.ids == null ? 'window' : 'ids'
}

/** `kept`, under the rows of `fresh` that are newer than its first, as the list orders them. */
function newerOnTop(
  fresh: EventListItem<EventEntity>[],
  kept: EventListItem<EventEntity>[],
): EventListItem<EventEntity>[] {
  const [top] = kept
  return [
    ...fresh.filter((item) => item.createdAt > top.createdAt || (item.createdAt === top.createdAt && item.id > top.id)),
    ...kept,
  ]
}
