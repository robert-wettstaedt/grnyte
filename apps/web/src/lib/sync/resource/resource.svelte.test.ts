import { PillSurface, quietly, rootPill } from '$lib/ui/connectivity/pill.svelte'
import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { queries } from '../zero/query/queries'
import { createResource, type QuerySource } from './resource.svelte'

const env = vi.hoisted(() => ({ online: true }))

vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => env.online }))

/** A Zero client reduced to one query whose rows and result type a test sets by hand. */
function fakeSource() {
  const result = $state<{ data: unknown; details: { type: 'complete' | 'error' | 'unknown' } }>({
    data: [],
    details: { type: 'unknown' },
  })
  // One view for the life of the test, as `ViewStore` keeps one per request.
  const view = { ensureSubscribed: vi.fn() }
  const source: QuerySource = {
    createQuery: () => ({
      get data() {
        return result.data
      },
      get details() {
        return result.details
      },
      view,
    }),
  }
  return { result, source, view }
}

describe('a resource built on a fake client', () => {
  let cleanup: () => void
  let pill: PillSurface
  let fake: ReturnType<typeof fakeSource>
  let resource: ReturnType<typeof createResource<'grades', undefined, undefined, unknown, unknown, unknown>>

  const build = () => {
    pill = new PillSurface()
    cleanup = $effect.root(() => {
      fake = fakeSource()
      resource = createResource(
        () => queries.listGrades(),
        (rows) => rows,
        { source: fake.source, surface: pill },
      ) as typeof resource
    })
  }

  beforeEach(() => {
    env.online = true
    build()
  })

  afterEach(() => cleanup())

  const phase = () => {
    flushSync()
    return resource.phase
  }

  it('is loading with nothing on hand', () => {
    expect(phase()).toEqual({ kind: 'loading' })
  })

  it('is arriving once rows land before the server confirms them', () => {
    fake.result.data = [{ id: 1 }]
    expect(phase()).toEqual({ kind: 'arriving' })
  })

  it('is answered once the server confirms, with the rows mapped', () => {
    fake.result.data = [{ id: 1 }]
    fake.result.details = { type: 'complete' }
    expect(phase()).toEqual({ empty: false, kind: 'answered' })
    expect(resource.data).toEqual([{ id: 1 }])
  })

  it('answers empty for a single-row query confirmed to have no row', () => {
    fake.result.data = undefined
    fake.result.details = { type: 'complete' }
    expect(phase()).toEqual({ empty: true, kind: 'answered' })
  })

  it('subscribes its view, or nothing would ever materialise it', () => {
    phase()
    expect(fake.view.ensureSubscribed).toHaveBeenCalled()
  })

  it('stays answered when the socket parks and the result type drops back', () => {
    fake.result.data = [{ id: 1 }]
    fake.result.details = { type: 'complete' }
    expect(phase().kind).toBe('answered')

    fake.result.details = { type: 'unknown' }
    expect(phase()).toEqual({ empty: false, kind: 'answered' })
  })

  it('is unavailable offline when this device never got the data', () => {
    env.online = false
    expect(phase()).toEqual({ excluded: false, kind: 'unavailable' })
  })

  it('is unavailable as excluded offline for data never kept, rows on hand or not', () => {
    cleanup()
    env.online = false
    cleanup = $effect.root(() => {
      fake = fakeSource()
      resource = createResource(
        () => queries.listGrades(),
        (rows) => rows,
        { offline: 'excluded', source: fake.source },
      ) as typeof resource
    })
    fake.result.data = [{ id: 1 }]
    expect(phase()).toEqual({ excluded: true, kind: 'unavailable' })
  })

  it('reports a failed query as an error', () => {
    fake.result.details = { type: 'error' }
    expect(phase()).toEqual({ kind: 'error' })
  })

  it('holds the pill while arriving, and lets go once answered', () => {
    fake.result.data = [{ id: 1 }]
    expect(phase().kind).toBe('arriving')
    expect(pill.content).toEqual({ kind: 'syncing' })

    fake.result.details = { type: 'complete' }
    expect(phase().kind).toBe('answered')
    expect(pill.content).toBeUndefined()
  })

  it('lets go of the pill when its screen goes away mid-arrival', () => {
    fake.result.data = [{ id: 1 }]
    expect(phase().kind).toBe('arriving')
    expect(pill.content).toEqual({ kind: 'syncing' })
    cleanup()
    expect(pill.content).toBeUndefined()
    cleanup = () => {}
  })

  it('never holds the pill when built quietly', () => {
    cleanup()
    cleanup = $effect.root(() => {
      fake = fakeSource()
      resource = quietly(() =>
        createResource(
          () => queries.listGrades(),
          (rows) => rows,
          { source: fake.source, surface: pill },
        ),
      ) as typeof resource
    })
    fake.result.data = [{ id: 1 }]
    expect(phase().kind).toBe('arriving')
    expect(pill.content).toBeUndefined()
  })

  it('builds outside any component without throwing, holding no pill', () => {
    const outside = () =>
      createResource(
        () => queries.listGrades(),
        (rows) => rows,
        { source: fakeSource().source },
      )
    expect(outside).not.toThrow()
  })

  it('holds no pill when built in an effect outside a component, not even the root one', () => {
    cleanup()
    cleanup = $effect.root(() => {
      fake = fakeSource()
      resource = createResource(
        () => queries.listGrades(),
        (rows) => rows,
        { source: fake.source },
      ) as typeof resource
    })
    fake.result.data = [{ id: 1 }]
    expect(phase().kind).toBe('arriving')
    expect(rootPill.content).toBeUndefined()
  })
})
