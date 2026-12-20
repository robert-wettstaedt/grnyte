import { blockTree } from '$lib/entities/guidebook/block/model/resources.svelte'
import { routeAscentList } from '$lib/entities/logbook/ascent/model/resources.svelte'
import { collections } from '$lib/sync/powersync/live/collections'
import { psResource, sqlResource, treeList } from '$lib/sync/powersync/live/resource.svelte'
import { fakeWatch, type FakeWatch } from '$lib/sync/powersync/live/watch.fixture'
import { pillSurface, quietly } from '$lib/ui/connectivity/pill.svelte'
import { BasicIndex, createCollection, eq, type SyncConfig } from '@tanstack/db'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Row = Record<string, unknown> & { id: string }

// Reactive, so a stream confirming or the network dropping wakes the pill's effect as the real signals do.
const env = $state({ account: 0, confirmed: false, everSynced: true, online: true, open: true })

vi.mock('$lib/ui/connectivity/online.svelte', async (original) => ({
  ...(await original<object>()),
  isOnline: () => env.online,
}))
vi.mock('$lib/sync/powersync/db/db.svelte', async (original) => ({
  ...(await original<object>()),
  getPowerSync: () => {
    if (!env.open) throw new Error('PowerSync is not initialized')
    return (databases[env.account] ??= fakeDatabase())
  },
  // Reads the account too, as the real one reads `db`: another account's database re-runs what depends on it.
  powerSyncOpen: () => env.open && env.account >= 0,
  powerSyncStatus: () => ({ forStream: () => ({ subscription: { hasSynced: env.everSynced } }) }),
  streamConfirmed: () => env.confirmed,
}))

const watches: FakeWatch[] = []
const databases: ReturnType<typeof fakeDatabase>[] = []
const fakeDatabase = () => ({ query: () => ({ watch: () => fakeWatch(watches) }) })
vi.mock('$lib/ui/connectivity/pill.svelte', async (original) => {
  const actual = await original<typeof import('$lib/ui/connectivity/pill.svelte')>()
  const surface = new actual.PillSurface()
  return { ...actual, pillSurface: () => surface }
})
// As the real one: no open database, no collections.
vi.mock('$lib/sync/powersync/live/collections', () => ({
  collections: () => {
    if (!env.open) throw new Error('PowerSync is not initialized: initPowerSync(session) must run first')
    return fake.collections
  },
}))

/** A synced table whose rows and readiness a test sets by hand, as PowerSync's collection would deliver them. */
function fakeTable(name: string) {
  let sync!: Parameters<SyncConfig<Row, string>['sync']>[0]
  const collection = createCollection<Row, string>({
    autoIndex: 'eager',
    defaultIndexType: BasicIndex,
    getKey: (row) => row.id,
    id: `${name}-${crypto.randomUUID()}`,
    startSync: true,
    sync: { sync: (params) => void (sync = params) },
  })
  return {
    collection,
    ready: () => sync.markReady(),
    write: (rows: Row[]) => {
      sync.begin()
      for (const value of rows) sync.write({ type: 'insert', value })
      sync.commit()
    },
  }
}

function fakeTables() {
  const tables = new Map<string, ReturnType<typeof fakeTable>>()
  const table = (name: string) => tables.get(name) ?? tables.set(name, fakeTable(name)).get(name)!
  return {
    collections: new Proxy({}, { get: (_, name: string) => table(name).collection }) as ReturnType<typeof collections>,
    ready: () => tables.forEach((each) => each.ready()),
    seed: (rows: Record<string, Row[]>) => Object.entries(rows).forEach(([name, value]) => table(name).write(value)),
  }
}

let fake: ReturnType<typeof fakeTables>

// Text ids differ from the integer ids, and sort the other way, so a join or order on the wrong key shows.
const synced = {
  areas: [
    { id: 'a-10', name: 'Wall', nid: 10, parent_fk: 20, type: 'sector' },
    { id: 'a-20', name: 'Forest', nid: 20, parent_fk: null, type: 'area' },
  ],
  blocks: [
    { area_fk: 10, geolocation_fk: 5, id: 'b-1', name: 'Egg', nid: 1 },
    { area_fk: 10, geolocation_fk: null, id: 'b-2', name: 'Cube', nid: 2 },
  ],
  files: [{ id: 'f-1', path: 'topo.jpg' }],
  geolocations: [{ id: 'g-5', lat: 47.5, long: 11.25, nid: 5 }],
  routes: [
    { block_fk: 1, id: 'r-100', name: 'Hundred', nid: 100 },
    { block_fk: 1, id: 'r-99', name: 'Ninety-nine', nid: 99 },
  ],
  routes_to_tags: [
    { id: 't-1', route_fk: 99, tag_fk: 'SD' },
    { id: 't-2', route_fk: 99, tag_fk: 'defined' },
  ],
  topo_routes: [{ id: 'l-7', nid: 7, route_fk: 99, topo_fk: 3 }],
  topos: [{ block_fk: 1, file_fk: 'f-1', id: 't-3', nid: 3, order: 0 }],
}

describe('a PowerSync resource over faked TanStack collections', () => {
  let cleanup: () => void
  const id = $state({ current: 1 })
  let resource: ReturnType<typeof blockTree<unknown>>

  const build = (wrap: <T>(make: () => T) => T = (make) => make()) => {
    cleanup = $effect.root(() => {
      resource = wrap(() =>
        blockTree(
          () => id.current,
          (row) => row,
        ),
      )
    })
  }

  const phase = () => {
    flushSync()
    return resource.phase
  }

  // The live query reads its tables once they report ready; a microtask later its result is in.
  const settle = async () => {
    await new Promise((resolve) => setTimeout(resolve))
    flushSync()
  }

  beforeEach(() => {
    Object.assign(env, { account: 0, confirmed: false, everSynced: true, online: true, open: true })
    id.current = 1
    fake = fakeTables()
  })

  afterEach(() => cleanup())

  it('is loading while the tables have not been read', () => {
    build()
    expect(phase()).toEqual({ kind: 'loading' })
  })

  it('is arriving with rows on disk before this session confirms the stream', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    await settle()
    expect(phase()).toEqual({ kind: 'arriving' })
  })

  it('is answered once the stream is confirmed', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    env.confirmed = true
    await settle()
    expect(phase()).toEqual({ empty: false, kind: 'answered' })
  })

  it('answers empty for a row the confirmed stream does not have', async () => {
    build()
    fake.ready()
    env.confirmed = true
    await settle()
    expect(phase()).toEqual({ empty: true, kind: 'answered' })
    expect(resource.data).toBeUndefined()
  })

  it('answers offline from disk once the stream ever synced', async () => {
    env.online = false
    fake.seed(synced)
    build()
    fake.ready()
    await settle()
    expect(phase()).toEqual({ empty: false, kind: 'answered' })
  })

  it('is loading offline while a synced stream is still being read from disk', () => {
    env.online = false
    fake.seed(synced)
    build()
    expect(phase()).toEqual({ kind: 'loading' })
  })

  it('is unavailable offline when the stream never synced', async () => {
    env.online = false
    env.everSynced = false
    build()
    fake.ready()
    await settle()
    expect(phase()).toEqual({ excluded: false, kind: 'unavailable' })
  })

  it('keeps an answer when the confirmation drops, but only for the query that earned it', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    env.confirmed = true
    await settle()
    expect(phase().kind).toBe('answered')

    env.confirmed = false
    expect(phase()).toEqual({ empty: false, kind: 'answered' })

    id.current = 2
    await settle()
    expect(phase()).toEqual({ kind: 'arriving' })
  })

  it('holds the pill while arriving, and lets go once answered', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    await settle()
    expect(phase().kind).toBe('arriving')
    expect(pillSurface()?.content).toEqual({ kind: 'syncing' })

    env.confirmed = true
    expect(phase().kind).toBe('answered')
    expect(pillSurface()?.content).toBeUndefined()
  })

  it('never holds the pill when built quietly', async () => {
    fake.seed(synced)
    build(quietly)
    fake.ready()
    await settle()
    expect(phase().kind).toBe('arriving')
    expect(pillSurface()?.content).toBeUndefined()
  })

  it('keeps its rows and answer while the database closes, though a dep changes', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    env.confirmed = true
    await settle()
    const shown = resource.data
    expect(shown).toBeDefined()

    // A sign-out: the handle goes first, then the cleared rows change what the reads depend on.
    env.open = false
    env.confirmed = false
    id.current = 2
    await settle()
    expect(phase()).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data).toBe(shown)
  })

  it('is loading, not answered empty, before any database opens', async () => {
    env.open = false
    env.confirmed = true
    build()
    fake.ready()
    await settle()
    expect(phase()).toEqual({ kind: 'loading' })
  })

  it('watches no statement while no database is open', () => {
    env.open = false
    let read!: ReturnType<typeof sqlResource>
    cleanup = $effect.root(() => {
      read = sqlResource(
        () => 'select 1',
        () => [],
        (rows) => rows,
        () => 'guidebook',
      )
    })
    flushSync()
    expect(read.phase).toEqual({ kind: 'loading' })
  })

  it('builds no query at all while disabled', async () => {
    const query = vi.fn((q) => q.from({ b: fake.collections.blocks }))
    let on = $state(false)
    cleanup = $effect.root(() => {
      resource = psResource(query, [], (rows) => rows, 'guidebook', { enabled: () => on })
    })
    fake.ready()
    await settle()
    expect(query).not.toHaveBeenCalled()
    expect(resource.phase).toEqual({ kind: 'loading' })

    on = true
    flushSync()
    expect(query).toHaveBeenCalled()
  })

  it('builds no query while a key is not known yet (NaN), which SQL cannot read', async () => {
    const query = vi.fn((q) => q.from({ b: fake.collections.blocks }))
    let nid = $state(Number.NaN)
    cleanup = $effect.root(() => {
      resource = psResource(query, [() => nid], (rows) => rows)
    })
    fake.ready()
    await settle()
    expect(query).not.toHaveBeenCalled()
    expect(resource.phase).toEqual({ kind: 'loading' })

    nid = -4
    flushSync()
    expect(query).toHaveBeenCalled()
  })

  it('builds no tree list while a filter key is not known yet (NaN), which JSON would turn into null', async () => {
    const rows = vi.fn((q) => q.from({ b: fake.collections.blocks }))
    let areaId = $state(Number.NaN)
    cleanup = $effect.root(() => {
      resource = treeList(() => ({ areaId, limit: undefined }), {
        byIds: rows,
        rows,
        toItem: (row) => row,
        trees: (_q, bare) => bare,
      })
    })
    fake.ready()
    await settle()
    expect(rows).not.toHaveBeenCalled()

    areaId = 3
    flushSync()
    expect(rows).toHaveBeenCalled()
  })

  it('runs the block tree builders: chain, pin, routes and tags by integer id, topos with photo and lines', async () => {
    fake.seed(synced)
    build()
    fake.ready()
    await settle()
    expect(resource.data).toMatchObject({
      area: { id: 10, name: 'Wall', parent: { id: 20, name: 'Forest' } },
      geolocation: { id: 5, lat: 47.5, long: 11.25 },
      id: 1,
      name: 'Egg',
      routes: [
        { id: 99, name: 'Ninety-nine', tags: [{ tagFk: 'defined' }, { tagFk: 'SD' }] },
        { id: 100, name: 'Hundred', tags: [] },
      ],
      topos: [{ file: { id: 'f-1', path: 'topo.jpg' }, id: 3, routes: [{ id: 7, routeFk: 99 }] }],
    })
  })
})

function onDemandTables() {
  const loads: (() => void)[] = []
  const source: Record<string, Row[]> = {}
  const tables = new Map<
    string,
    { change: (row: Row) => void; collection: ReturnType<typeof fakeTable>['collection'] }
  >()
  const table = (name: string) => {
    const existing = tables.get(name)
    if (existing) return existing
    let sync!: Parameters<SyncConfig<Row, string>['sync']>[0]
    const collection = createCollection<Row, string>({
      autoIndex: 'eager',
      defaultIndexType: BasicIndex,
      getKey: (row) => row.id,
      id: `${name}-${crypto.randomUUID()}`,
      startSync: false,
      sync: {
        sync: (params) => {
          sync = params
          params.markReady()
          return {
            loadSubset: () =>
              new Promise<void>((resolve) =>
                loads.push(() => {
                  const fresh = (source[name] ?? []).filter((row) => !collection.has(row.id))
                  if (fresh.length > 0) {
                    sync.begin()
                    for (const value of fresh) sync.write({ type: 'insert', value })
                    sync.commit()
                  }
                  resolve()
                }),
              ),
            unloadSubset: () => {},
          }
        },
      },
      syncMode: 'on-demand',
    })
    const made = {
      change: (row: Row) => {
        source[name] = (source[name] ?? []).map((each) => (each.id === row.id ? row : each))
        sync.begin()
        sync.write({ type: 'update', value: row })
        sync.commit()
      },
      collection,
    }
    tables.set(name, made)
    return made
  }
  return {
    change: (name: string, row: Row) => table(name).change(row),
    collections: new Proxy({}, { get: (_, name: string) => table(name).collection }) as ReturnType<typeof collections>,
    load: () => loads.splice(0).forEach((settle) => settle()),
    seed: (rows: Record<string, Row[]>) => Object.assign(source, rows),
  }
}

describe('a PowerSync resource whose related rows hang on a key that changes', () => {
  let cleanup = () => {}
  afterEach(() => cleanup())

  // A queued ascent shows with a negative `nid` until the server's copy replaces it. A page mounting while that row's
  // files still load must answer: TanStack DB 0.15.1 aborted the demand and the route's count never showed.
  it('answers after a row it relates by `nid` is replaced by the server copy mid-load', async () => {
    Object.assign(env, { account: 0, confirmed: true, everSynced: true, online: true, open: true })
    const tables = onDemandTables()
    fake = tables as unknown as ReturnType<typeof fakeTables>
    const queued = { created_by: 3, id: 'a-u', nid: -5, route_fk: 1 }
    tables.seed({
      ascents: [{ created_by: 3, id: 'a-1', nid: 1, route_fk: 1 }, queued],
      users: [{ id: 'u-3', nid: 3 }],
    })
    const tick = async () => {
      await new Promise((resolve) => setTimeout(resolve))
      flushSync()
    }
    // The form's own read of the route's ascents has them on the device already.
    const form = $effect.root(() => void routeAscentList(() => 1))
    for (let round = 0; round < 3; round++) {
      await tick()
      tables.load()
    }
    let resource!: ReturnType<typeof routeAscentList>
    cleanup = $effect.root(() => {
      resource = routeAscentList(() => 1)
    })
    form()
    // The route page asks for the rows' files at once; they are still loading when the server's copy lands.
    await tick()
    tables.change('ascents', { ...queued, nid: 7 })
    for (let round = 0; round < 5; round++) {
      await tick()
      tables.load()
    }
    await tick()
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data.map((ascent) => ascent.id).sort()).toEqual([1, 7])
  })

  it('builds a query whose load keeps failing three times, then lets it fail, and so each query it reads', async () => {
    const load = vi.fn(() => Promise.reject(new Error('down')))
    const route = $state({ id: 1 })
    const broken = createCollection<Row, string>({
      getKey: (row) => row.id,
      id: `broken-${crypto.randomUUID()}`,
      startSync: false,
      sync: {
        sync: ({ markReady }) => {
          markReady()
          return { loadSubset: load }
        },
      },
      syncMode: 'on-demand',
    })
    cleanup = $effect.root(
      () =>
        void psResource(
          (q) => q.from({ b: broken }).where(({ b }) => eq(b.route_fk, route.id)),
          [() => route.id],
          (rows) => rows,
        ),
    )
    const settle = async () => {
      for (let round = 0; round < 5; round++) {
        await new Promise((resolve) => setTimeout(resolve))
        flushSync()
      }
    }
    await settle()
    expect(load).toHaveBeenCalledTimes(3)

    route.id = 2
    await settle()
    expect(load).toHaveBeenCalledTimes(6)
  })
})

describe('a PowerSync SQL resource', () => {
  let cleanup: () => void
  let resource: ReturnType<typeof sqlResource<unknown, unknown[]>>

  const build = () => {
    cleanup = $effect.root(() => {
      resource = sqlResource(
        () => 'select 1 as found from areas limit 1',
        () => [],
        (rows: unknown[]) => rows,
        () => 'map',
      )
    })
    flushSync()
  }
  const latest = () => watches.filter((watch) => !watch.closed).at(-1)!
  const emit = (rows: unknown[]) => {
    latest().emit(rows)
    flushSync()
  }
  const confirm = () => {
    env.confirmed = true
    flushSync()
  }

  beforeEach(() => {
    Object.assign(env, { account: 0, confirmed: false, everSynced: true, online: true, open: true })
    watches.length = 0
  })

  afterEach(() => cleanup())

  it('does not answer empty from a read taken before its stream was confirmed', () => {
    build()
    emit([])
    confirm()
    expect(resource.phase).toEqual({ kind: 'loading' })

    emit([{ found: 1 }])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data).toEqual([{ found: 1 }])
  })

  // A stream that synced no rows writes nothing, so only a new read can deliver the empty answer.
  it('answers empty for a region with nothing in it, one read after confirmation', () => {
    build()
    emit([])
    confirm()
    emit([])
    expect(resource.phase).toEqual({ empty: true, kind: 'answered' })
  })

  // The restarted watch's first read usually finds the rows already on screen: handing on new arrays redraws them all.
  it('keeps the same rows when the read after confirmation finds them unchanged', () => {
    cleanup = $effect.root(() => {
      // Mapping, as the map's selects do: a new input array means new output objects.
      resource = sqlResource(
        () => 'select 1 as found from areas limit 1',
        () => [],
        (rows: unknown[]) => rows.map((row) => ({ ...(row as object) })),
        () => 'map',
      )
    })
    flushSync()
    emit([{ found: 1 }])
    const before = resource.data
    confirm()
    emit([{ found: 1 }])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data).toBe(before)
  })

  it('keeps rows on disk arriving through confirmation until the read after it answers', () => {
    build()
    emit([{ found: 1 }])
    expect(resource.phase).toEqual({ kind: 'arriving' })

    confirm()
    expect(resource.phase).toEqual({ kind: 'arriving' })
    expect(resource.data).toEqual([{ found: 1 }])

    emit([{ found: 1 }])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it('answers on its first read when mounted after confirmation, with one watch', () => {
    env.confirmed = true
    build()
    emit([])
    expect(resource.phase).toEqual({ empty: true, kind: 'answered' })
    expect(watches).toHaveLength(1)
  })

  it('answers offline from the first read once the stream ever synced', () => {
    env.online = false
    build()
    emit([])
    expect(resource.phase).toEqual({ empty: true, kind: 'answered' })
  })

  // A sign-out closes the database, dropping every confirmation, while the page is still on screen.
  it('keeps its answer while the database closes under it', () => {
    env.confirmed = true
    build()
    emit([{ found: 1 }])

    Object.assign(env, { confirmed: false, open: false })
    flushSync()
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data).toEqual([{ found: 1 }])
  })

  // An account switch that skips the reload closes one database and opens the next in the same tick.
  it("shows none of the last account's rows once another account's database opens", () => {
    env.confirmed = true
    build()
    emit([{ found: 1 }])

    Object.assign(env, { account: 1, confirmed: false })
    flushSync()
    expect(resource.phase).toEqual({ kind: 'loading' })
    expect(resource.data).toEqual([])
  })
})

describe('a shared PowerSync SQL resource', () => {
  const stops: (() => void)[] = []
  const mount = () => {
    let resource!: ReturnType<typeof sqlResource<{ id: number }, { id: number }[]>>
    stops.push(
      $effect.root(() => {
        resource = sqlResource(
          () => 'select id from blocks',
          () => [],
          (rows: { id: number }[]) => rows,
          () => 'map',
          { shared: true },
        )
      }),
    )
    flushSync()
    return resource
  }
  const open = () => watches.filter((watch) => !watch.closed)

  beforeEach(() => {
    Object.assign(env, { account: 0, confirmed: true, everSynced: true, online: true, open: true })
    watches.length = 0
    // Fresh databases: shared watches live per database.
    databases.length = 0
  })
  afterEach(() => stops.splice(0).forEach((stop) => stop()))

  it('answers a second mount at once from the watch the first left open', () => {
    const first = mount()
    watches[0].emit([{ id: 1 }])
    flushSync()
    expect(first.data).toEqual([{ id: 1 }])
    stops.pop()!()
    expect(watches[0].closed).toBe(false)

    const second = mount()
    expect(second.data).toEqual([{ id: 1 }])
    expect(second.phase.kind).toBe('answered')
    expect(watches).toHaveLength(1)
  })

  it('follows the open watch after the second mount', () => {
    mount()
    watches[0].emit([{ id: 1 }])
    const second = mount()
    watches[0].emit([{ id: 1 }, { id: 2 }])
    flushSync()
    expect(second.data).toEqual([{ id: 1 }, { id: 2 }])
  })

  it("opens a new watch on another account's database, so one account never sees another", () => {
    mount()
    watches[0].emit([{ id: 1 }])
    stops.pop()!()
    env.account = 1
    const next = mount()
    expect(next.data).toEqual([])
    expect(watches).toHaveLength(2)
  })

  // Opened before its stream was confirmed, a shared watch read before the sync landed: no mount may answer from it.
  it('reopens a watch opened before confirmation, and a later mount waits for the read after it', () => {
    env.confirmed = false
    const first = mount()
    watches[0].emit([])
    flushSync()
    env.confirmed = true
    flushSync()
    expect(first.phase.kind).toBe('loading')
    expect(watches[0].closed).toBe(true)
    expect(open()).toHaveLength(1)

    stops.pop()!()
    const second = mount()
    expect(second.phase.kind).toBe('loading')
    open()[0].emit([{ id: 1 }])
    flushSync()
    expect(second.data).toEqual([{ id: 1 }])
    expect(second.phase.kind).toBe('answered')
  })
})
