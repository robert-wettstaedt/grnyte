import type { OpenEntity } from '@grnyte/shared/map/explore/narrow'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createExploreMapData } from './exploreData.svelte'
import { parseRouteFilter } from './filter'

const sync = $state({ confirmed: false, online: true, refused: false })
// `answered`: every read answers, rows or none, as PowerSync's does once its stream is confirmed.
const onDevice = $state<{ answered: boolean; areas: unknown[]; blocks: unknown[] }>({
  answered: false,
  areas: [],
  blocks: [],
})
const reads: { enabled?: () => boolean }[] = []
const list = (opts?: { enabled?: () => boolean }, rows: () => unknown[] = () => []) => {
  if (opts) reads.push(opts)
  return {
    get data() {
      return rows()
    },
    get phase() {
      if (rows().length > 0) return { empty: false, kind: 'answered' }
      return onDevice.answered ? { empty: true, kind: 'answered' } : { kind: 'loading' }
    },
  }
}

vi.mock('$lib/entities/guidebook/block/model/resources.svelte', () => ({
  blockList: () => list(),
  blockMapList: (opts?: object) => list(opts, () => onDevice.blocks),
}))
vi.mock('$lib/entities/guidebook/area/model/resources.svelte', () => ({
  areaMapList: (opts?: object) => list(opts, () => onDevice.areas),
}))
vi.mock('$lib/entities/guidebook/route/model/resources.svelte', () => ({
  routeMapList: (_: unknown, opts?: object) => list(opts),
  routesByIds: () => todoRead('sent'),
}))
vi.mock('$lib/entities/logbook/ascent/model/resources.svelte', () => ({ userAscentList: () => todoRead('ascents') }))

// The reader's ascents and sent routes, set by a test when it needs them apart from the rest.
type Read = { data: unknown[]; phase: { kind: string } }
const todoReads = $state<{ ascents?: Read; sent?: Read }>({})
const todoRead = (name: 'ascents' | 'sent') => ({
  get data() {
    return todoReads[name]?.data ?? []
  },
  get phase() {
    return todoReads[name]?.phase ?? list().phase
  },
})
vi.mock('$lib/ui/connectivity/engine', () => ({ downloadRefused: () => sync.refused }))
vi.mock('$lib/sync/powersync/db/db.svelte', () => ({
  powerSyncStatus: () => ({ dataFlowStatus: { downloadError: sync.refused ? new Error('refused') : undefined } }),
  streamConfirmed: () => sync.confirmed,
}))
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => sync.online }))
vi.mock('$lib/components/display/entity/EntitySearch/search.svelte', () => ({ debouncedQuery: () => () => '' }))
vi.mock('$lib/ui/connectivity/pill.svelte', () => ({ quietly: <T>(make: () => T) => make() }))
vi.mock('./filteredRoutes.svelte', () => ({ filteredRouteList: <T>(routes: T) => routes }))

let stop = () => {}
const reader = $state<{ id: number | undefined }>({ id: undefined })
const mount = (query: string, open: OpenEntity = null) => {
  reads.length = 0
  let data!: ReturnType<typeof createExploreMapData>
  stop = $effect.root(() => {
    data = createExploreMapData(
      () => parseRouteFilter(new URLSearchParams(query)),
      () => reader.id,
      () => '',
      () => open,
    )
  })
  flushSync()
  return data
}
// The map's blocks, areas and routes: the first three lists it creates (the search's comes last).
const enabledReads = () => reads.slice(0, 3).map((opts) => opts.enabled?.() ?? true)
// Under a filter the summaries cannot answer, so the map reads routes as well.
const mapReads = (open: OpenEntity) => {
  mount('hasTopo=1', open)
  return enabledReads
}

describe('createExploreMapData counts', () => {
  const block = {
    areas: [],
    description: '',
    gradeCounts: new Map([
      [13, 2],
      [15, 1],
    ]),
    id: 7,
    name: 'Block',
    routeCount: 4,
  }
  beforeEach(() => {
    Object.assign(sync, { confirmed: true, online: true, refused: false })
    onDevice.blocks = [block]
    onDevice.areas = [{ description: '', id: 1, name: 'Area' }]
  })
  afterEach(() => {
    stop()
    onDevice.blocks = []
    onDevice.areas = []
    onDevice.answered = false
    reader.id = undefined
    todoReads.ascents = undefined
    todoReads.sent = undefined
  })

  it('counts from the block summaries without reading routes', () => {
    const data = mount('')
    expect(data.routeCountByBlock.get(7)).toBe(4)
    expect(data.gradeCountByBlock.get(7)).toEqual(
      new Map([
        [13, 2],
        [15, 1],
      ]),
    )
    expect(enabledReads()).toEqual([true, true, false])
  })

  it('counts a grade range from the summaries', () => {
    const data = mount('minGrade=14')
    expect(data.routeCountByBlock.get(7)).toBe(1)
    expect(enabledReads()[2]).toBe(false)
  })

  it('reads routes under a filter the summaries cannot answer', () => {
    mount('hasTopo=1')
    expect(enabledReads()[2]).toBe(true)
  })

  /** No block drawn until `settle` lands what the blocks wait on, then block 7. */
  function heldUntil(data: ReturnType<typeof mount>, settle: () => void) {
    expect(data.blocks).toEqual([])
    settle()
    flushSync()
    expect(data.blocks.map((block) => block.id)).toEqual([7])
  }
  const landAreas = () => (onDevice.areas = [{ description: '', id: 1, name: 'Area' }])
  const answer = () => (onDevice.answered = true)

  it('draws no block until the areas are on hand', () => {
    onDevice.areas = []
    heldUntil(mount(''), landAreas)
  })

  // A first sync: the areas read answered empty before the rows landed, and the blocks read again first.
  it('draws no block while the areas answered with none of them', () => {
    onDevice.answered = true
    onDevice.areas = []
    heldUntil(mount(''), landAreas)
  })

  // The open block survives any filter, so drawn before its routes answer it would claim none.
  it('draws no block under a route filter until its routes answer, the open one included', () => {
    heldUntil(mount('hasTopo=1', { id: 7, kind: 'blocks' }), answer)
  })

  it('frames the open block while its counts are still pending', () => {
    const data = mount('hasTopo=1', { id: 7, kind: 'blocks' })
    expect(data.blocks).toEqual([])
    expect(data.framedBlocks.map((block) => block.id)).toEqual([7])
  })

  it('draws no block for "not sent yet" until the reader\'s ascents answer', () => {
    reader.id = 1
    heldUntil(mount('ascentStatus=todo'), answer)
  })

  // After a reload the ascents are on disk before this session confirms them, and their routes still read.
  it('draws no block for "not sent yet" while the sent routes still load', () => {
    reader.id = 1
    todoReads.ascents = { data: [{ routeFk: 9, type: 'flash' }], phase: { kind: 'arriving' } }
    todoReads.sent = { data: [], phase: { kind: 'loading' } }
    const data = mount('ascentStatus=todo')
    expect(data.blocks).toEqual([])
    todoReads.sent = { data: [{ blockFk: 7, gradeFk: 13, id: 9 }], phase: { kind: 'arriving' } }
    flushSync()
    expect(data.routeCountByBlock.get(7)).toBe(3)
    expect(data.blocks.map((block) => block.id)).toEqual([7])
  })

  // After a reload the reader arrives after the blocks: no reader yet is not "nothing sent".
  it('draws no block for "not sent yet" before the reader is known', () => {
    const data = mount('ascentStatus=todo')
    expect(data.blocks).toEqual([])
    reader.id = 1
    onDevice.answered = true
    flushSync()
    expect(data.blocks.map((block) => block.id)).toEqual([7])
  })
})

describe('createExploreMapData read gate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    Object.assign(sync, { confirmed: false, online: true, refused: false })
  })
  afterEach(() => {
    stop()
    vi.useRealTimers()
  })

  it('holds the map behind a sheet until the guidebook is taken in', () => {
    const enabled = mapReads({ id: 26, kind: 'areas' })
    expect(enabled()).toEqual([false, false, false])
    sync.confirmed = true
    flushSync()
    expect(enabled()).toEqual([true, true, true])
  })

  it('reads at once without a sheet', () => {
    expect(mapReads(null)()).toEqual([true, true, true])
  })

  it('reads at once offline or refused, and after 1.5 s at the latest', () => {
    sync.online = false
    expect(mapReads({ id: 49, kind: 'blocks' })()).toEqual([true, true, true])
    stop()
    sync.online = true
    sync.refused = true
    expect(mapReads({ id: 49, kind: 'blocks' })()).toEqual([true, true, true])
    stop()
    sync.refused = false
    const enabled = mapReads({ id: 49, kind: 'blocks' })
    vi.advanceTimersByTime(1500)
    flushSync()
    expect(enabled()).toEqual([true, true, true])
  })
})
