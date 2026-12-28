import { flushSync } from 'svelte'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setWriteToken, write } from '../write/write'
import { mutators } from '../zero/mutators'
import { queries } from '../zero/query/queries'
import { createResource } from './resource.svelte'
import { defaultSource, refreshReads, reread, setReadUser } from './source.svelte'

/** The exit: jsdom cannot follow it. */
const exit = vi.hoisted(() => ({ left: 0 }))
vi.mock('$lib/ui/pwa/worker/wipe', () => ({ wipeAndLeave: async () => void (exit.left += 1) }))

const network = vi.hoisted(() => ({ online: undefined as unknown as { value: boolean } }))
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline: () => network.online.value }))

// One object for the whole file: the source watches it once.
const online = $state({ value: true })
network.online = online

type Asked = { args: Record<string, unknown>; as: string; name: string }
let asked: Asked[] = []
/** What the server does with each read, in order; the last one repeats. */
let answers: (() => Promise<unknown>)[] = []

// The edge: Kit's query proxy, whose `refresh` is one request and whose `current` is its last answer.
vi.mock('../read/read.remote', () => ({
  readQuery: (arg: Asked) => {
    const proxy = {
      current: undefined as unknown,
      error: undefined as unknown,
      refresh: async () => {
        asked.push(arg)
        try {
          proxy.current = await (answers.length > 1 ? answers.shift()! : answers[0])()
          proxy.error = undefined
        } catch (cause) {
          // Kit puts a query's own refusal on `error` and resolves; only a request that fails rejects.
          if (cause instanceof TypeError) throw cause
          proxy.error = cause
        }
      },
    }
    return proxy
  },
}))

const rows =
  (...ids: number[]) =>
  async () =>
    ids.map((id) => ({ id }))
const refused = (status: number) => async () => Promise.reject(Object.assign(new Error('refused'), { status }))
const unreachable = async () => Promise.reject(new TypeError('Failed to fetch'))
const pending = () => new Promise<never>(() => {})

type Args = NonNullable<Parameters<typeof queries.listEvents>[0]>
const stops: (() => void)[] = []

/** A resource on screen: read by an effect, as a component reads it. */
function shown(args: () => Args, opts: Parameters<typeof createResource>[2] = {}) {
  let resource!: ReturnType<typeof build>
  const build = () =>
    createResource(
      () => queries.listEvents(args()),
      (events) => (events as unknown as { id: number }[]).map((event) => event.id),
      { source: defaultSource, ...opts },
    )
  const stop = $effect.root(() => {
    resource = build()
    $effect(() => void [resource.data, resource.phase])
  })
  stops.push(stop)
  flushSync()
  return { resource, stop }
}

const settle = async () => {
  await vi.advanceTimersByTimeAsync(0)
  flushSync()
}

beforeEach(() => {
  vi.useFakeTimers()
  network.online.value = true
  asked = []
  answers = [rows(1, 2)]
  setReadUser('user-a', async () => 'unreadable')
})

afterEach(() => {
  for (const stop of stops.splice(0)) stop()
  flushSync()
  vi.useRealTimers()
})

/** Shown once, its first read refused; asserts the error before handing it back. */
async function refusedAtOnce() {
  answers = [refused(400)]
  const { resource } = shown(() => ({}))
  await settle()
  expect(resource.phase).toEqual({ kind: 'error' })
  return resource
}

describe('a server read', () => {
  it('is loading until the server answers, then answered with the mapped rows', async () => {
    const { resource } = shown(() => ({ limit: 5 }))
    expect(resource.phase).toEqual({ kind: 'loading' })

    await settle()

    expect(asked).toEqual([{ args: { limit: 5 }, as: 'user-a', name: 'listEvents' }])
    expect(resource.data).toEqual([1, 2])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it('is answered and empty when the answer is', async () => {
    answers = [rows()]
    const { resource } = shown(() => ({}))
    await settle()

    expect(resource.phase).toEqual({ empty: true, kind: 'answered' })
  })

  it('is one request for two resources that ask the same', async () => {
    const one = shown(() => ({ limit: 5 }))
    const two = shown(() => ({ limit: 5 }))
    await settle()

    expect(asked).toHaveLength(1)
    expect([one.resource.data, two.resource.data]).toEqual([
      [1, 2],
      [1, 2],
    ])
  })

  it('stays loading while a first read the server refused as busy waits to retry, then shows its rows', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      answers = [refused(503), rows(1)]
      const { resource } = shown(() => ({}))
      await settle()
      expect(resource.phase).toEqual({ kind: 'loading' })

      await vi.advanceTimersByTimeAsync(5000)
      await settle()

      expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('is an error once the first read and two retries failed on the server', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      answers = [refused(500)]
      const { resource } = shown(() => ({}))
      await settle()
      await vi.advanceTimersByTimeAsync(5000)
      await settle()
      expect(resource.phase).toEqual({ kind: 'loading' })

      await vi.advanceTimersByTimeAsync(10_000)
      await settle()
      expect(asked).toHaveLength(3)
      expect(resource.phase).toEqual({ kind: 'error' })
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('is an error at once when the server refuses the first read', async () => {
    await refusedAtOnce()
  })

  it('asks nothing and shows nothing while disabled, also beside an enabled one that asks the same', async () => {
    shown(() => ({ limit: 5 }))
    await settle()
    const { resource } = shown(() => ({ limit: 5 }), { enabled: () => false })
    await settle()

    expect(asked).toHaveLength(1)
    expect(resource.data).toEqual([])
  })
})

describe('a request that changes', () => {
  it('starts over when a filter does, never answered and empty by the old request', async () => {
    let category = $state<'ascent' | 'update'>('ascent')
    answers = [rows(1), pending]
    const { resource } = shown(() => ({ category }))
    await settle()
    category = 'update'
    flushSync()

    expect(resource.data).toEqual([])
    expect(resource.phase).toEqual({ kind: 'loading' })
  })

  it.each([
    ['limit', { limit: 1 }, { limit: 2 }],
    ['upTo', { upTo: { createdAt: 1, id: 1 } }, { upTo: { createdAt: 2, id: 2 } }],
  ])('keeps its rows and is arriving when only %s does', async (_, before: Args, after: Args) => {
    let args = $state.raw<Args>(before)
    answers = [rows(1), pending]
    const { resource } = shown(() => args)
    await settle()
    args = after
    flushSync()

    expect(resource.data).toEqual([1])
    expect(resource.phase).toEqual({ kind: 'arriving' })
    expect(resource.data).toEqual([1])
  })

  /** Shown at limit 1, then widened to 2 once the first answer settled. */
  async function widened(...given: typeof answers) {
    let limit = $state(1)
    answers = given
    const { resource } = shown(() => ({ limit }))
    await settle()
    limit = 2
    flushSync()
    await settle()
    return resource
  }

  it('is answered by the new rows once they come', async () => {
    const resource = await widened(rows(1), rows(1, 2))

    expect(resource.data).toEqual([1, 2])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it.each([
    ['on the network', unreachable],
    ['on the server', refused(503)],
  ])(
    'stays arriving with its rows when the new answer fails %s, and is asked again within 5 to 6 s',
    async (_, failure) => {
      const resource = await widened(rows(1), failure, rows(1, 2))
      expect(resource.data).toEqual([1])
      expect(resource.phase).toEqual({ kind: 'arriving' })

      await vi.advanceTimersByTimeAsync(4999)
      expect(asked).toHaveLength(2)
      // Up to a fifth later at random.
      await vi.advanceTimersByTimeAsync(1001)
      await settle()

      expect(asked).toHaveLength(3)
      expect(resource.data).toEqual([1, 2])
    },
  )

  it.each([409, 429])(
    'keeps its rows when the new answer is refused with %s, and the clock asks no more',
    async (status) => {
      let limit = $state(1)
      answers = [rows(1), refused(status)]
      const { resource } = shown(() => ({ limit }))
      await settle()
      limit = 2
      flushSync()
      await settle()
      await vi.advanceTimersByTimeAsync(60_000)

      expect(resource.data).toEqual([1])
      expect(resource.phase).toEqual({ kind: 'arriving' })
      expect(asked).toHaveLength(2)
    },
  )
})

describe('a server read off the network', () => {
  it('is not an error when it fails there', async () => {
    let fail!: (cause: unknown) => void
    answers = [() => new Promise((_, reject) => (fail = reject))]
    const { resource } = shown(() => ({}))
    await settle()
    network.online.value = false
    fail(new TypeError('Failed to fetch'))
    await settle()

    expect(resource.phase.kind).toBe('unavailable')
  })

  it('stops being an error when the device goes offline', async () => {
    const resource = await refusedAtOnce()
    network.online.value = false
    flushSync()

    expect(resource.phase.kind).toBe('unavailable')
  })

  it('waits for its retries again after coming back online, before it shows an error', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      answers = [refused(503)]
      const { resource } = shown(() => ({}))
      await settle()
      await vi.advanceTimersByTimeAsync(15_000)
      await settle()
      expect(resource.phase).toEqual({ kind: 'error' })

      network.online.value = false
      flushSync()
      network.online.value = true
      flushSync()
      // Past the cooldown the last failure started.
      await vi.advanceTimersByTimeAsync(5000)
      await settle()

      expect(asked).toHaveLength(4)
      expect(resource.phase).toEqual({ kind: 'loading' })
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('asks nothing while no account is known', async () => {
    setReadUser(undefined, async () => 'unreadable')
    shown(() => ({}))
    await settle()

    expect(asked).toHaveLength(0)
  })

  it('is unavailable before any answer', async () => {
    network.online.value = false
    const { resource } = shown(() => ({}), { offline: 'excluded' })
    await settle()

    expect(resource.phase).toEqual({ excluded: true, kind: 'unavailable' })
  })
})

describe('fetching again', () => {
  it('asks every read on screen again, and shows the new rows', async () => {
    answers = [rows(1), rows(1, 2)]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    await settle()

    expect(asked).toHaveLength(2)
    expect(resource.data).toEqual([1, 2])
  })

  it('happens when the device comes back online, and not while it is offline', async () => {
    shown(() => ({}))
    await settle()
    network.online.value = false
    flushSync()
    refreshReads()
    await settle()
    expect(asked).toHaveLength(1)

    network.online.value = true
    flushSync()
    await settle()
    expect(asked).toHaveLength(2)
  })

  it('ends on the newest answer when a refresh overtakes the read before it', async () => {
    let first!: (rows: unknown) => void
    answers = [() => new Promise((resolve) => (first = resolve)), rows(1, 2)]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    await settle()
    first([{ id: 1 }])
    await settle()

    expect(asked).toHaveLength(2)
    expect(resource.data).toEqual([1, 2])
  })

  it('is not held up for good by a read that never ends', async () => {
    answers = [pending, rows(1)]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    // The limit, then the cooldown a read without an answer starts.
    await vi.advanceTimersByTimeAsync(20_000)
    await settle()

    expect(resource.data).toEqual([1])
  })

  it('still shows an answer that comes after the limit', async () => {
    let late!: (rows: unknown) => void
    answers = [() => new Promise((resolve) => (late = resolve))]
    const { resource } = shown(() => ({}))
    await vi.advanceTimersByTimeAsync(15_000)
    flushSync()
    expect(resource.phase).toEqual({ kind: 'loading' })
    late([{ id: 1 }])
    await settle()

    expect(resource.data).toEqual([1])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it('is no error while it is about to be asked again', async () => {
    answers = [pending, pending]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    // The limit, then the cooldown a read without an answer starts.
    await vi.advanceTimersByTimeAsync(20_000)
    flushSync()

    expect(asked).toHaveLength(2)
    expect(resource.phase).toEqual({ kind: 'loading' })
  })

  it('keeps the rows and stays answered when it fails', async () => {
    answers = [rows(1), refused(500)]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    await settle()

    expect(resource.data).toEqual([1])
    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it('asks again after a refresh the server refused as busy, and shows the newer rows', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      answers = [rows(1), refused(503), rows(1, 2)]
      const { resource } = shown(() => ({}))
      await settle()
      refreshReads()
      await settle()

      await vi.advanceTimersByTimeAsync(5000)
      await settle()

      expect(asked).toHaveLength(3)
      expect(resource.data).toEqual([1, 2])
    } finally {
      vi.restoreAllMocks()
    }
  })

  describe('and waiting for the answers', () => {
    /** One read on screen, asked again after `then` was set up; whether the wait has ended. */
    async function reasked(...then: typeof answers) {
      answers = [rows(1), ...then]
      const { resource } = shown(() => ({}))
      await settle()
      const wait = { ended: false, resource }
      void reread(new AbortController().signal).then(() => (wait.ended = true))
      await settle()
      return wait
    }
    /** Longer than a cooldown, a retry and the wait's own step. */
    const later = async () => {
      await vi.advanceTimersByTimeAsync(7000)
      flushSync()
    }

    it('lasts through a failure, until the retry has answered', async () => {
      const wait = await reasked(refused(503), rows(1, 2))
      expect(wait.ended).toBe(false)

      await later()
      expect([wait.resource.data, wait.ended]).toEqual([[1, 2], true])
    })

    it('lasts through a lost connection, until the read has answered', async () => {
      let lost!: (cause: unknown) => void
      const wait = await reasked(() => new Promise((_, reject) => (lost = reject)), rows(1, 2))
      network.online.value = false
      flushSync()
      lost(new TypeError('Failed to fetch'))
      await later()
      expect(wait.ended).toBe(false)

      network.online.value = true
      flushSync()
      await later()
      expect([wait.resource.data, wait.ended]).toEqual([[1, 2], true])
    })

    it('lasts through a very late answer to an ask from before it', async () => {
      let late!: (rows: unknown) => void
      answers = [rows(1), () => new Promise((resolve) => (late = resolve)), rows(1, 2)]
      const { resource } = shown(() => ({}))
      await settle()
      refreshReads()
      await settle()
      let ended = false
      void reread(new AbortController().signal).then(() => (ended = true))
      // Past the limit, so the next ask waits out the cooldown while the old one answers.
      await vi.advanceTimersByTimeAsync(16_000)
      late([{ id: 1 }])
      await vi.advanceTimersByTimeAsync(200)
      expect(ended).toBe(false)

      await later()
      expect([resource.data, ended]).toEqual([[1, 2], true])
    })

    it.each([401, 429])('lasts through a passing %i, until a later refresh has answered', async (status) => {
      const wait = await reasked(refused(status), rows(1, 2))
      await later()
      expect(wait.ended).toBe(false)

      refreshReads()
      await later()
      expect([wait.resource.data, wait.ended]).toEqual([[1, 2], true])
    })

    it('ends when the server says no for good, also on a retry', async () => {
      const wait = await reasked(refused(503), refused(403))
      await later()

      expect([asked.length, wait.ended]).toEqual([3, true])
    })
  })

  it('asks again after a write succeeded, and not after a refused one', async () => {
    setWriteToken(
      async () => ({ token: 'token-a', userId: 'user-a' }),
      'user-a',
      async () => 'unreadable',
    )
    const save = () => write(mutators.files.setVisibility({ fileId: 'f7', visibility: 'public' }))
    shown(() => ({}))
    await settle()
    vi.stubGlobal('fetch', async () => Response.json({}, { status: 400 }))
    await save().catch(() => {})
    await settle()
    expect(asked).toHaveLength(1)

    vi.stubGlobal('fetch', async () => Response.json({ data: null }))
    await save()
    await settle()
    expect(asked).toHaveLength(2)
    vi.unstubAllGlobals()
  })

  it('recovers a read that failed, once the cooldown its failure started has passed', async () => {
    answers = [refused(500), rows(1)]
    const { resource } = shown(() => ({}))
    await settle()
    refreshReads()
    await settle()
    expect(asked).toHaveLength(1)

    await vi.advanceTimersByTimeAsync(5000)
    await settle()

    expect(resource.phase).toEqual({ empty: false, kind: 'answered' })
  })

  it('holds every read off for 5 s after one fails on the server', async () => {
    answers = [rows(1), refused(503), rows(2)]
    shown(() => ({ limit: 1 }))
    await settle()
    refreshReads()
    await settle()
    expect(asked).toHaveLength(2)

    shown(() => ({ limit: 2 }))
    await settle()
    expect(asked).toHaveLength(2)

    await vi.advanceTimersByTimeAsync(5000)
    await settle()

    expect(asked.map(({ args }) => args.limit)).toContain(2)
  })

  it('waits twice as long before each further retry', async () => {
    // No jitter: the first retry at 5 s, the next 10 s after it.
    vi.spyOn(Math, 'random').mockReturnValue(0)
    try {
      let limit = $state(1)
      answers = [rows(1), refused(503)]
      shown(() => ({ limit }))
      await settle()
      limit = 2
      flushSync()
      await settle()
      expect(asked).toHaveLength(2)

      await vi.advanceTimersByTimeAsync(5000)
      expect(asked).toHaveLength(3)
      await vi.advanceTimersByTimeAsync(9999)
      expect(asked).toHaveLength(3)
      await vi.advanceTimersByTimeAsync(1)
      expect(asked).toHaveLength(4)
    } finally {
      vi.restoreAllMocks()
    }
  })

  it('leaves a read no resource uses any more alone', async () => {
    const { stop } = shown(() => ({}))
    await settle()
    stop()
    await settle()
    refreshReads()
    await settle()

    expect(asked).toHaveLength(1)
  })
})

describe('reads in flight', () => {
  const limits = () => asked.map(({ args }) => args.limit)

  // Fixed above 0: with no jitter a retry falls due in the same millisecond as the cooldown's end.
  beforeEach(() => void vi.spyOn(Math, 'random').mockReturnValue(0.5))
  afterEach(() => void vi.restoreAllMocks())

  it('are at most four, and the newest waiting read goes next', async () => {
    answers = [pending]
    for (const limit of [1, 2, 3, 4, 5, 6]) shown(() => ({ limit }))
    await settle()

    expect(limits()).toEqual([1, 2, 3, 4])

    // The four requests never end: the limit frees their slots, then the cooldown their timeouts started passes.
    await vi.advanceTimersByTimeAsync(20_000)
    await settle()

    expect(limits()).toEqual([1, 2, 3, 4, 6, 5])
  })

  it('hold a queued read through a cooldown that started while it waited', async () => {
    answers = [refused(503)]
    for (const limit of [1, 2, 3, 4, 5]) shown(() => ({ limit }))
    await settle()
    expect(limits()).toEqual([1, 2, 3, 4])

    await vi.advanceTimersByTimeAsync(4999)
    expect(limits()).toEqual([1, 2, 3, 4])
    await vi.advanceTimersByTimeAsync(1)
    await settle()

    expect(limits()).toEqual([1, 2, 3, 4, 5])
  })

  it('free a slot when the read holding it leaves the screen', async () => {
    answers = [pending]
    const held = [1, 2, 3, 4].map((limit) => shown(() => ({ limit })))
    shown(() => ({ limit: 5 }))
    await settle()
    expect(limits()).toEqual([1, 2, 3, 4])

    held[0].stop()
    await settle()

    expect(limits()).toEqual([1, 2, 3, 4, 5])
  })
})

describe('fetching again by name', () => {
  function inbox() {
    const stop = $effect.root(() => {
      const resource = createResource(
        () => queries.listNotifications({}),
        (rows) => rows,
        { source: defaultSource },
      )
      $effect(() => void [resource.data, resource.phase])
    })
    stops.push(stop)
    flushSync()
  }
  const names = () => asked.map(({ name }) => name)

  it('asks only the reads of the names given', async () => {
    shown(() => ({}))
    inbox()
    await settle()
    asked = []
    refreshReads(['listEvents'])
    await settle()

    expect(names()).toEqual(['listEvents'])
  })

  it('asks every read when no name is given', async () => {
    shown(() => ({}))
    inbox()
    await settle()
    asked = []
    refreshReads()
    await settle()

    expect(names().sort()).toEqual(['listEvents', 'listNotifications'])
  })

  it('asks once for refreshes in one tick, every read when one of them named none', async () => {
    shown(() => ({}))
    inbox()
    await settle()
    asked = []
    // A write refreshes everything and moves the events marker in the same tick.
    refreshReads()
    refreshReads(['listEvents'])
    await settle()

    expect(names().sort()).toEqual(['listEvents', 'listNotifications'])
  })

  it('leaves a read of that name no resource uses any more alone', async () => {
    const { stop } = shown(() => ({}))
    await settle()
    stop()
    await settle()
    asked = []
    refreshReads(['listEvents'])
    await settle()

    expect(asked).toEqual([])
  })
})

describe('a server read the app server refuses as signed out', () => {
  it('answered with nothing, as Kit answers a redirect, is a refusal, not rows', async () => {
    answers = [async () => undefined]
    const { resource } = shown(() => ({}))
    await settle()

    expect(resource.phase).toEqual({ kind: 'error' })
  })

  const ended = async () =>
    Promise.reject(
      Object.assign(new Error('refused'), {
        body: { message: JSON.stringify({ message: 'auth_sessionEnded' }) },
        status: 401,
      }),
    )

  it('is an error while a session is stored', async () => {
    answers = [refused(401)]
    const { resource } = shown(() => ({}))
    await settle()

    expect(resource.phase).toEqual({ kind: 'error' })
  })

  // Last in the file: the device leaves once per document, and nothing here starts another one.
  it('because the session ended leaves once, with no error shown, however many reads there are', async () => {
    answers = [ended]
    const one = shown(() => ({ limit: 1 }))
    const two = shown(() => ({ limit: 2 }))
    await settle()
    refreshReads()
    await settle()
    await vi.waitFor(() => expect(exit.left).toBeGreaterThan(0))

    expect(exit.left).toBe(1)
    expect([one.resource.phase, two.resource.phase]).toEqual([{ kind: 'loading' }, { kind: 'loading' }])
  })
})
