import { page } from '$app/state'
import { holdWhileArriving, resolvePhase, type QueryResource } from '$lib/sync/resource/resource.svelte'
import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { changedRows, sameRows } from '@grnyte/shared/powersync/rows'
import { matchesText } from '@grnyte/shared/powersync/text'
import type { QueryPhase } from '@grnyte/shared/sync/phase'
import { type Context, type InferResultType, type InitialQueryBuilder, type QueryBuilder } from '@tanstack/db'
import { useLiveQuery } from '@tanstack/svelte-db'
import { untrack } from 'svelte'
import { getPowerSync, powerSyncOpen, powerSyncStatus, streamConfirmed } from '../db/db.svelte'

export type StreamRef = string | { name: string; parameters: Record<string, unknown> }
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the builder's ref types do not survive a helper
type AnyQuery = any
type Live<T> = { data: T; isReady: boolean; stale?: boolean }
type TextFilter = { content?: string; limit?: number; references?: string }

const subscriptionOf = (ref: StreamRef) => (typeof ref === 'string' ? { name: ref, parameters: null } : ref)
const confirmedRef = (ref: StreamRef) => {
  const { name, parameters } = subscriptionOf(ref)
  return streamConfirmed(name, parameters)
}

type WatchListener<Row> = Parameters<ReturnType<typeof openWatch<Row>>['registerListener']>[0]

/**
 * A list a text match or a cap narrows: `hits` matches the bare rows in JS and returns the ids in order, `found`
 * reads only those rows in full. Building every row's related rows for a whole region is the cost. Not
 * narrowed, `all` answers.
 */
export function narrowedList<T extends { id: number }>(
  narrowed: () => boolean,
  all: QueryResource<T[]>,
  hits: QueryResource<number[]>,
  found: QueryResource<T[]>,
): QueryResource<T[]> {
  const ranked = $derived.by(() => {
    const rank: Record<number, number> = Object.fromEntries(hits.data.map((id, index) => [id, index]))
    // `found` can still hold the previous hits' rows while it rebuilds.
    return found.data.filter((item) => item.id in rank).toSorted((a, b) => rank[a.id] - rank[b.id])
  })
  return {
    get data() {
      if (!narrowed()) return all.data
      return hits.data.length > 0 ? ranked : []
    },
    get phase() {
      if (!narrowed()) return all.phase
      // Until the match settles, or when it matched nothing, the match speaks; then the hits' own rows do.
      return hits.phase.kind !== 'answered' || hits.data.length === 0 ? hits.phase : found.phase
    },
  }
}

/**
 * A TanStack DB live query as the app's `QueryResource`, so `QueryState` and `summaryOf` read it unchanged.
 * Online it answers once its stream has synced this session; until then the rows on disk show as arriving.
 * Offline, a stream that ever synced answers from disk: every device holds the whole region. Never `error`:
 * PowerSync retries a failed download itself, and offline it always reports one. A query joining tables from
 * several streams names them all, and answers once every one of them has. Disabled, it is loading, as Zero's is.
 * Arriving, it holds the nearest pill unless built `quietly`.
 */
export function psResource<TContext extends Context, TOut>(
  query: (q: InitialQueryBuilder) => QueryBuilder<TContext>,
  deps: (() => unknown)[],
  select: (rows: InferResultType<TContext>) => TOut,
  // A query mixing map and guidebook tables names `guidebook` alone: the map stream syncs at a higher priority.
  stream: string | string[] = 'guidebook',
  opts?: { enabled?: () => boolean },
): QueryResource<TOut> {
  // Disabled, no query at all: TanStack would otherwise build it in full and only the output would be hidden.
  // Derived, so a gate reading typed text rebuilds the query only when its answer flips.
  // A NaN key is one not known yet (a device id still being looked up): SQL reads it as a column and fails the query.
  const on = $derived(opts?.enabled?.() !== false && !deps.some((dep) => Number.isNaN(dep())))
  const enabled = () => on
  // shortcut: @tanstack/db 0.15.1 fails for good a live query whose join keys change while its first load settles (a
  // queued row's nid swap), so a failed query is built again, twice per query at most; drop once upstream fixes it.
  let builds = $state(0)
  const built = () => builds
  const live = useLiveQuery(
    (q) => (enabled() && powerSyncOpen() ? query(q) : undefined),
    [...deps, enabled, built],
  ) as Live<InferResultType<TContext>> & { isError: boolean }
  const queryKey = $derived(JSON.stringify([on, ...deps.map((dep) => dep())]))
  let rebuilt = { count: 0, queryKey: '' }
  $effect(() => {
    if (!live.isError) return
    if (rebuilt.queryKey !== queryKey) rebuilt = { count: 0, queryKey }
    if (rebuilt.count < 2) {
      rebuilt.count++
      builds++
    }
  })
  return resourceOf(live, deps, select, () => stream, { enabled })
}

/** The signed-in auth id as a dep that fires when the id changes, not on every `page.data` replacement:
 *  each fire rebuilds the live query. */
export function signedInAuthId(): () => string {
  const id = $derived(page.data.session?.user.id ?? '')
  return () => id
}

/**
 * A statement from `sql.ts`, watched, as a `QueryResource` that answers as {@link psResource} does. For what a
 * TanStack query cannot express (EXISTS filters). `streams` names every stream the statement reads.
 */
export function sqlResource<Row, TOut>(
  sql: () => string,
  parameters: () => (null | number | string)[],
  select: (rows: Row[]) => TOut,
  streams: () => StreamRef | StreamRef[],
  /** Shared, the watch stays open for the database's life: only for fixed parameters, or every value leaves one open. */
  opts?: { enabled?: () => boolean; shared?: boolean },
): QueryResource<TOut> {
  // The rows apart from the flags: a read that finds the rows on hand unchanged flips only the flags, so nothing that
  // maps the rows runs again (confirmation restarts every watch, and its first read mostly finds the same rows).
  let rows = $state.raw<Row[]>([])
  let live = $state.raw<Omit<Live<Row[]>, 'data'>>({ isReady: false })
  // Strings, so an equal but rebuilt filter keeps its watch: a derived array compares by identity.
  const key = $derived(JSON.stringify([sql(), parameters()]))
  const on = $derived(opts?.enabled?.() !== false)
  const streamsConfirmed = $derived([streams()].flat().every(confirmedRef))
  let last: undefined | { database?: ReturnType<typeof getPowerSync>; key: string }
  // A restart on the same database and statement keeps its rows, marked stale; anything else starts empty.
  const restart = (same: boolean) => {
    if (!same) rows = []
    live = same ? { ...untrack(() => live), stale: true } : { isReady: false }
  }
  const receive = (data: readonly Row[], stale: boolean) => {
    if (
      !sameRows(
        untrack(() => rows),
        data,
      )
    )
      rows = [...data]
    live = { isReady: true, stale }
  }
  $effect(() => {
    const stale = !streamsConfirmed
    const database = on && powerSyncOpen() ? getPowerSync() : undefined
    // New parameters, or another account's database, answer nothing until their own first result.
    restart(database != null && database === last?.database && key === last.key)
    last = { database, key }
    if (database == null) return
    const { listen, release } = watchFor<Row>(database, key, stale, opts?.shared)
    const stop = listen({
      onData: (data) => receive(data, stale),
      onError: (error) => console.error('PowerSync watched query failed', error),
    })
    return () => {
      stop()
      release()
    }
  })
  const current = {
    get data() {
      return rows
    },
    get isReady() {
      return live.isReady
    },
    get stale() {
      return live.stale
    },
  }
  return resourceOf(current, [sql, parameters], select, streams, opts)
}

/** A statement keyed as `JSON.stringify([sql, parameters])`, watched: every write to a table it reads re-runs it, and
 *  only a changed result reaches the listeners. */
function openWatch<Row>(database: ReturnType<typeof getPowerSync>, key: string) {
  const [statement, values] = JSON.parse(key) as [string, (null | number | string)[]]
  return database.query<Row>({ parameters: values, sql: statement }).watch({ comparator: changedRows<Row>() })
}

/** A watch of the mount's own: closed with it. */
function ownWatch<Row>(database: ReturnType<typeof getPowerSync>, key: string) {
  const watched = openWatch<Row>(database, key)
  return {
    listen: (listener: WatchListener<Row>) => watched.registerListener(listener),
    release: () => void watched.close(),
  }
}

function watchFor<Row>(database: ReturnType<typeof getPowerSync>, key: string, stale: boolean, shared?: boolean) {
  return shared === true ? sharedWatch<Row>(database, key, stale) : ownWatch<Row>(database, key)
}

// Per database, so sign-out's new database starts with none; PowerSync closes them with the old one. `stale`: opened
// before its streams were confirmed, so it read before the sync landed.
const sharedWatches = new WeakMap<object, Map<string, { stale: boolean; watched: ReturnType<typeof openWatch> }>>()

/**
 * A TanStack list whose rows carry related rows, narrowed by a text match or a cap as {@link narrowedList} reads
 * it. A keystroke (text only) rebuilds no live query: every value its builds read is derived.
 */
export function treeList<F extends TextFilter, T extends { id: number }>(
  filter: () => F,
  query: {
    /** The rows with these ids. */
    byIds: (q: InitialQueryBuilder, ids: number[]) => AnyQuery
    /** The bare rows, filtered and ordered by everything but text and limit. */
    rows: (q: InitialQueryBuilder, filter: F) => AnyQuery
    stream?: 'guidebook' | 'map'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- a tree row's shape is the caller's
    toItem: (row: any) => T
    /** A bare query with its related rows. */
    trees: (q: InitialQueryBuilder, rows: AnyQuery) => AnyQuery
  },
  opts?: { enabled?: () => boolean },
): QueryResource<T[]> {
  const narrowed = $derived(filter().content != null || filter().limit != null)
  // As in `psResource`, and the shape below would turn a NaN key into null.
  const on = $derived(opts?.enabled?.() !== false && !Object.values(filter()).some((value) => Number.isNaN(value)))
  // Everything but text and limit, as a string: JSON drops the undefined keys.
  const shape = $derived(JSON.stringify({ ...filter(), content: undefined, limit: undefined }))
  const bare = (q: InitialQueryBuilder) => query.rows(q, JSON.parse(shape) as F)
  const toItems = (rows: unknown[]) => rows.map(query.toItem)
  const stream = query.stream ?? 'guidebook'

  const all = psResource((q) => query.trees(q, bare(q)), [() => shape], toItems, stream, {
    enabled: () => !narrowed && on,
  })
  const hits = psResource(
    bare,
    [() => shape],
    (rows) =>
      (rows as { description?: null | string; name?: null | string; nid: number }[])
        .filter(matchesText(filter()))
        .slice(0, filter().limit)
        .map((row) => row.nid),
    stream,
    { enabled: () => narrowed && on },
  )
  const ids = $derived(hits.data.join())
  const found = psResource(
    (q) => query.trees(q, query.byIds(q, ids.split(',').map(Number))),
    [() => ids],
    toItems,
    stream,
    { enabled: () => narrowed && on && ids !== '' },
  )
  return narrowedList(() => narrowed, all, hits, found)
}

function resourceOf<TRows, TOut>(
  live: Live<TRows>,
  deps: (() => unknown)[],
  select: (rows: TRows) => TOut,
  stream: () => StreamRef | StreamRef[],
  opts?: { enabled?: () => boolean },
): QueryResource<TOut> {
  const streams = $derived([stream()].flat())
  const everSynced = $derived(
    streams.every((ref) => powerSyncStatus()?.forStream(subscriptionOf(ref))?.subscription.hasSynced === true),
  )
  const enabled = () => opts?.enabled?.() !== false
  // Disabled, nothing: as Zero's unmaterialized query, whatever the live query has found.
  const data = $derived(select((enabled() ? live.data : []) as TRows))
  // Latched per query, as Zero's is: coming back online must not turn an answer back into arriving.
  const queryKey = $derived(JSON.stringify(deps.map((dep) => dep())))
  let latched: string | undefined

  // fallow-ignore-next-line complexity -- psResource's phase moved unchanged; the CRAP estimate rose only because its holder is no longer exported
  const livePhase = (): QueryPhase => {
    if (!enabled()) return { kind: 'loading' }
    const online = isOnline()
    // Offline, a synced stream's first read from disk is still coming, not missing: no "Not downloaded" flash.
    if (!online && everSynced && !live.isReady) return { kind: 'loading' }
    const settled = live.isReady && (online ? !live.stale && streams.every(confirmedRef) : everSynced)
    if (settled) latched = queryKey
    const answered = live.isReady && (settled || latched === queryKey)
    // The selection when it is a list or nothing: a filter applied there can leave nothing of rows the query matched.
    const shown = Array.isArray(data) || data === undefined ? data : (live.data as unknown)
    const rawEmpty = shown == null || (Array.isArray(shown) && shown.length === 0)
    return resolvePhase({
      excluded: false,
      online,
      rawEmpty,
      settled: answered,
      // Nothing yet and nothing confirmed is loading, as Zero's is: arriving would render a screen with no row.
      status: live.isReady && everSynced && (answered || !rawEmpty) ? 'ready' : 'loading',
    })
  }
  let shownWhileOpen: undefined | { data: TOut; phase?: QueryPhase }

  const resource: QueryResource<TOut> = {
    get data() {
      if (!powerSyncOpen()) return shownWhileOpen == null ? data : shownWhileOpen.data
      shownWhileOpen = { ...shownWhileOpen, data }
      return data
    },
    get phase() {
      if (!powerSyncOpen()) return shownWhileOpen?.phase ?? { kind: 'loading' }
      const phase = livePhase()
      shownWhileOpen = { data, phase }
      return phase
    },
  }
  holdWhileArriving(resource)
  return resource
}

function sharedWatch<Row>(database: ReturnType<typeof getPowerSync>, key: string, stale: boolean) {
  const watches = sharedWatches.get(database) ?? sharedWatches.set(database, new Map()).get(database)!
  let entry = watches.get(key)
  // Confirmation reopens one opened before it, as it restarts an own watch: a new watch reads again.
  if (entry == null || (entry.stale && !stale)) {
    void entry?.watched.close()
    watches.set(key, (entry = { stale, watched: openWatch<Row>(database, key) }))
  }
  // The map holds every statement's rows, so the caller's row type is asserted here.
  const watched = entry.watched as ReturnType<typeof openWatch<Row>>
  // Left open for the next mount, which answers at once from what it last read.
  const listen = (listener: WatchListener<Row>) => {
    if (!watched.state.isLoading) void listener.onData?.(watched.state.data)
    return watched.registerListener(listener)
  }
  return { listen, release: () => {} }
}
