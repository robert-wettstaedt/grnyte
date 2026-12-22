import { isOnline } from '$lib/ui/connectivity/online.svelte'
import { leaveIfSessionEnded } from '$lib/ui/context/toast/sessionEnded'
import type { Checked } from '@grnyte/shared/app/checkSession'
import { addContextToQuery, asQueryInternals } from '@rocicorp/zero/bindings'
import { createSubscriber } from 'svelte/reactivity'
import { readQuery } from '../read/read.remote'
import type { queries } from '../zero/query/queries'
import type { QuerySource } from './resource.svelte'

type QueryName = keyof typeof queries
type Request = Parameters<QuerySource['createQuery']>[0]

/** How long after a failed read that still shows carried rows the server is asked again, doubling per failure. */
const RETRY_MS = 5000

const MAX_RETRY_MS = 60_000

/** Struggling failures in a row before a read with nothing shows its error; it keeps retrying underneath. */
const GIVE_UP_AFTER = 3

/** After a read fails on the server or gets no answer, nothing in the document is asked for this long. */
const COOLDOWN_MS = 5000

/** A request on a dead connection may never end, and nothing else is asked while one runs. */
const ASK_LIMIT_MS = 15_000

/** Server reads one document waits on at once: one gone from the screen, or past `ASK_LIMIT_MS`, frees its slot. */
const IN_FLIGHT = 4

/** Refusals that pass, a session being renewed and a rate limit: the answer is still owed. */
const PASSING = new Set([401, 429])

/** Arguments that only move the window over one list: the rows of the old window still belong to it. */
const WINDOW = new Set(['limit', 'upTo'])

// A switch of account reloads the document, so nothing here is keyed on it.
let userId: string | undefined
/** The device leaves once, however many reads are refused for it. */
let leaving = false
let checkStored: () => Promise<Checked> = async () => 'unreadable'
/** When the document may ask the server again, after a failure that said it is struggling. */
let coolUntil = 0
/** Requests out now, at most `IN_FLIGHT`. */
let flying = 0
/** Grants waiting for a slot; the newest is served first, since the screen on display registered last. */
const queued: (() => void)[] = []

/** One server read, shared by every resource that asks the same. */
class ServerRead {
  data = $state.raw<unknown>()
  readonly key: string
  /** What the request asks apart from its window. */
  readonly list: string
  readonly name: string
  type = $state<'complete' | 'error' | 'unknown'>('unknown')
  /** The latch in `Resource` is kept per view, so this object is one per request and never shared by two. */
  readonly view: { ensureSubscribed(): void }
  get details() {
    return { type: this.type }
  }
  /** Asked for, and neither answered nor refused for good since: the rows may be older than what asked. */
  get due() {
    // A late answer to an older ask settles nothing while a newer one is on its way.
    return this.#asking || this.#owed
  }
  #again = false
  #asking = false
  #asks = 0
  /** Failures since the last answer, which space this read's retries out. */
  #failures = 0
  #owed = false
  #proxy: ReturnType<typeof readQuery> | undefined
  #read: () => ReturnType<typeof readQuery>
  #release: (() => void) | undefined
  #retry: ReturnType<typeof setTimeout> | undefined

  constructor(request: Request, enabled: boolean) {
    const { args, name } = named(request)
    const windowless = Object.entries(args ?? {}).filter(([arg]) => !WINDOW.has(arg))
    this.name = name
    this.key = JSON.stringify([name, args])
    this.list = JSON.stringify([name, windowless])
    this.#read = () => readQuery({ args, as: userId ?? '', name })
    this.data = emptyOf(request)
    const ensureSubscribed = createSubscriber(() => {
      if (!enabled) return
      watchOnline()
      live.add(this)
      // Off this call: it runs inside a derived, where Kit's query may not write its own state.
      queueMicrotask(() => live.has(this) && this.refresh())
      return () => {
        live.delete(this)
        clearTimeout(this.#retry)
        this.#release?.()
        this.#release = undefined
      }
    })
    this.view = { ensureSubscribed }
  }

  /** An error is only said online; off the network the read is unanswered. */
  leftNetwork(): void {
    // Back online, it starts over: a first busy refusal waits for its retries again.
    this.#failures = 0
    if (this.type === 'error') this.type = 'unknown'
  }

  /** One request at a time: Kit resolves every overlapping refresh with the first answer, which may be the older. */
  async refresh(): Promise<void> {
    if (this.#asking) {
      this.#again = true
      return
    }
    this.#asking = true
    try {
      do {
        this.#again = false
        this.#owed = true
        await this.#ask()
      } while (this.#again && live.has(this))
    } finally {
      this.#asking = false
    }
  }

  async #ask(): Promise<void> {
    clearTimeout(this.#retry)
    if (!isOnline() || userId == null) return
    const release = await takeSlot()
    this.#release = release
    try {
      // After the slot, so a read granted from the queue cannot slip past a cooldown started meanwhile.
      await cooled()
      // The waits can outlast the reason to ask, and a read that left and came back lost its slot.
      if (isOnline() && userId != null && live.has(this) && this.#release === release) await this.#send()
    } finally {
      release()
      this.#release = undefined
    }
  }

  /** No newer ask is out and the read is still on screen online: only then does a failure show or retry. */
  #current(): boolean {
    return !this.#again && isOnline() && live.has(this)
  }

  async #failed(cause: unknown): Promise<void> {
    if (await signedOut(cause)) return
    const status = (cause as undefined | { status?: number })?.status
    // No answer or a 5xx: the server is struggling, so the whole document holds off, not just this read.
    const struggling = status == null || status >= 500
    if (struggling) coolUntil = Math.max(coolUntil, Date.now() + COOLDOWN_MS)
    if (!this.#current()) return
    // The server said no: only the next refresh asks again.
    if (!struggling) {
      this.#owed = PASSING.has(status)
      return this.#giveUp()
    }
    // Struggling, even an answered read retries, and one with nothing stays loading until its retries give up.
    if (++this.#failures >= GIVE_UP_AFTER) this.#giveUp()
    // Up to a fifth longer at random, so reads that failed together do not retry together.
    const delay = Math.min(RETRY_MS * 2 ** (this.#failures - 1), MAX_RETRY_MS) * (1 + Math.random() / 5)
    this.#retry = setTimeout(() => void this.refresh(), delay)
  }

  /** An error is put before everything else a screen could show, so it is only for a read that has nothing. */
  #giveUp(): void {
    if (this.type !== 'complete' && !hasRows(this.data)) this.type = 'error'
  }

  async #send(): Promise<void> {
    this.#proxy ??= this.#read()
    const proxy = this.#proxy
    const mine = ++this.#asks
    const request = proxy.refresh().then(() => {
      // Past the limit too, unless a newer request is out.
      if (mine === this.#asks) this.#take(proxy)
    })
    try {
      await withinLimit(request)
    } catch (cause) {
      await this.#failed(cause)
    }
  }

  // shortcut: an answer past the limit may settle a newer request in Kit first; when reads outlive 15 s, abort them.
  #take(proxy: ReturnType<typeof readQuery>): void {
    // Kit resolves a refresh the server refused, and keeps the refusal here.
    if (proxy.error != null) throw proxy.error
    // Kit answers a redirect (the auth hook's, for a request with no session) with nothing; a list is never nothing.
    // shortcut: a single-item read cannot tell it from none; wrap the answer when one moves to the server.
    if (proxy.current === undefined && Array.isArray(this.data))
      throw Object.assign(new Error('redirected'), { status: 401 })
    this.data = proxy.current
    this.#owed = false
    this.type = 'complete'
    this.#failures = 0
  }
}

/** The account every read of this document is made as, and what tells a refused one whether it is still signed in. */
export function setReadUser(id: string | undefined, check: () => Promise<Checked>): void {
  checkStored = check
  userId = id
  // A new reader inherits no other's cooldown.
  coolUntil = 0
}

/** Whether a refusal says this device is signed out, which leaves instead of showing it. */
async function signedOut(cause: unknown): Promise<boolean> {
  leaving ||= leaveIfSessionEnded(cause)
  if (leaving) return true
  return (cause as undefined | { status?: number })?.status === 401 && (await checkStored()) === 'signedOut'
}

// eslint-disable-next-line svelte/prefer-svelte-reactivity -- nothing reads it reactively
const live = new Set<ServerRead>()

/** What the next flush asks again: `all` once any caller named none. */
let wanted: 'all' | Set<string> | undefined

/**
 * Every server read on screen, or those of `names`, asked again: after an own write, on return, back online, and
 * when a change marker moves. Calls in one tick are one flush, so a write and the marker it moves ask once.
 */
export function refreshReads(names?: readonly QueryName[]): void {
  if (wanted == null) queueMicrotask(flushRefresh)
  if (names == null) {
    wanted = 'all'
    return
  }
  if (wanted === 'all') return
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- nothing reads it reactively
  wanted ??= new Set()
  for (const name of names) wanted.add(name)
}

/** {@link refreshReads}, resolved once every read on screen has answered or was refused for good, or when aborted.
 *  One that keeps failing is waited for: its rows are older than the write. */
export async function reread(signal: AbortSignal): Promise<void> {
  refreshReads()
  while (!signal.aborted && (wanted != null || [...live].some((read) => read.due)))
    await new Promise((resolve) => setTimeout(resolve, 50))
}

function flushRefresh(): void {
  const names = wanted
  wanted = undefined
  for (const read of live) if (names === 'all' || names?.has(read.name)) void read.refresh()
}

/** The source for a resource no stream holds: its query, run by the app server. */
export const defaultSource: QuerySource = {
  createQuery(request, enabled) {
    const read = new ServerRead(request, enabled)
    if (!enabled) return read
    const reads = [...live].reverse()
    const same = reads.find(({ key }) => key === read.key)
    if (same != null) return same
    const window = reads.find(({ data, list }) => list === read.list && hasRows(data))
    // Another window over the same list: its rows, unconfirmed.
    if (window != null) read.data = window.data
    return read
  },
}

/** Waits out the document's cooldown, if one is running. */
async function cooled(): Promise<void> {
  // A failure while waiting moves the deadline.
  while (coolUntil > Date.now()) await new Promise((resolve) => setTimeout(resolve, coolUntil - Date.now()))
}

/** A slot for one request, and its release, which hands the slot to the newest waiting read. */
function takeSlot(): Promise<() => void> {
  return new Promise((resolve) => {
    const grant = () => {
      let held = true
      resolve(() => {
        if (!held) return
        held = false
        const next = queued.pop()
        if (next == null) flying--
        else next()
      })
    }
    if (flying < IN_FLIGHT) {
      flying++
      grant()
    } else {
      queued.push(grant)
    }
  })
}

async function withinLimit(asked: Promise<void>): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('no answer')), ASK_LIMIT_MS)
  })
  await Promise.race([asked, limit]).finally(() => clearTimeout(timer))
}

const hasRows = (data: unknown) => (Array.isArray(data) ? data.length > 0 : data != null)

/** The value before any answer, from the definition's own format. */
const emptyOf = (request: Request): unknown =>
  asQueryInternals(addContextToQuery(request, { authUserId: userId })).format.singular ? undefined : []

/** A registered query's name and arguments. A composite's local read has none, and only Zero modules build one. */
function named(request: Request): { args: Record<string, unknown> | undefined; name: string } {
  if (typeof request === 'object' && 'query' in request) {
    return { args: request.args as Record<string, unknown> | undefined, name: request.query.queryName }
  }
  throw new Error('a server read needs a registered query')
}

let watching = false

/** One watch for the document, started with the first read. */
function watchOnline(): void {
  if (watching) return
  watching = true
  let online = isOnline()
  $effect.root(() => {
    $effect(() => {
      const was = online
      online = isOnline()
      if (online && !was) refreshReads()
      if (!online) for (const read of live) read.leftNetwork()
    })
  })
}
