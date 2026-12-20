import { afterNavigate, beforeNavigate } from '$app/navigation'
import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
import { localStoreLoaded } from '$lib/ui/connectivity/sync.svelte'
import { onMount } from 'svelte'
import { reportClientError } from './report'

/**
 * Reports a page that ended without `pagehide`: iOS killing WebKit's page process (out of memory) leaves no error,
 * only a reload. Per tab, so `sessionStorage`. Temporary: delete once the iOS reload report is settled.
 */
const KEY = `${PUBLIC_APPLICATION_NAME}.alive`
const UNSENT = `${KEY}.unsent`

/** How long a load waits for the local store before reporting without its figures. */
const STORE_WAIT_MS = 15_000

export interface Alive {
  hidden: boolean
  path: string
  /** Epoch ms of the last mark. */
  seen: number
  /** Epoch ms the page started. */
  started: number
  /** Pathname of a navigation that had started and not finished: Kit sets the URL only once the route has loaded. */
  to?: string
}

/** A dead page, with the first load that found it: a carried report keeps that load's gap and how it was loaded. */
type Dead = Alive & { nav?: string; restarted: number }

/** Unsent reports kept across a chain of deaths; the oldest go first. */
const UNSENT_CAP = 5

/** Call once from the root layout's init. */
export function watchForCrash(): void {
  const started = Date.now()
  // Unload fires `visibilitychange` after `pagehide`; marking then would report every normal reload.
  let gone = false
  let pending: string | undefined
  const mark = () => {
    if (gone) return
    const alive: Alive = { hidden: document.hidden, path: location.pathname, seen: Date.now(), started, to: pending }
    session((s) => s.setItem(KEY, JSON.stringify(alive)))
  }

  beforeNavigate((navigation) => {
    const to = navigation.to?.url.pathname
    if (navigation.willUnload || to == null) return
    pending = to
    mark()
    // A cancelled or failed navigation never reaches `afterNavigate`.
    navigation.complete.catch(() => {
      if (pending !== to) return
      pending = undefined
      mark()
    })
  })
  afterNavigate(() => {
    pending = undefined
    mark()
  })

  onMount(() => {
    // Kept until sent: the report waits for the store, and this load may die before it goes too.
    const kept = read(UNSENT)
    const carried = (Array.isArray(kept) ? kept : []).map(toDead).filter((dead) => dead != null)
    const found = toAlive(read(KEY))
    const unsent = (found == null ? carried : [...carried, { ...found, nav: loadType(), restarted: started }]).slice(
      -UNSENT_CAP,
    )
    if (unsent.length > 0) {
      session((s) => s.setItem(UNSENT, JSON.stringify(unsent)))
      void Promise.all(unsent.map(reportDead)).then(() => session((s) => s.removeItem(UNSENT)))
    }
    mark()

    const onHide = () => {
      gone = true
      session((s) => s.removeItem(KEY))
    }
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return
      gone = false
      mark()
    }
    addEventListener('pagehide', onHide)
    addEventListener('pageshow', onShow)
    document.addEventListener('visibilitychange', mark)
    return () => {
      removeEventListener('pagehide', onHide)
      removeEventListener('pageshow', onShow)
      document.removeEventListener('visibilitychange', mark)
    }
  })
}

async function figuresWhenLoaded(): Promise<Record<string, number> | undefined> {
  // shortcut: polls the store flag; fine for one report per crashed load.
  for (let waited = 0; !localStoreLoaded() && waited < STORE_WAIT_MS; waited += 500) {
    await new Promise((done) => setTimeout(done, 500))
  }
  if (!localStoreLoaded()) return undefined
  return import('$lib/ui/connectivity/engine').then(({ storeFigures }) => storeFigures()).catch(() => undefined)
}

/** How this document was loaded: a crash reload reads `reload`, a restored session or a duplicated tab does not. */
function loadType(): string | undefined {
  const [entry] = performance.getEntriesByType?.('navigation') ?? []
  return (entry as PerformanceNavigationTiming | undefined)?.type
}

function read(key: string): unknown {
  try {
    const raw = session((s) => s.getItem(key))
    return raw == null ? undefined : JSON.parse(raw)
  } catch {
    return undefined
  }
}

async function reportDead({ restarted, ...dead }: Dead): Promise<void> {
  const [estimate, store] = await Promise.all([
    navigator.storage?.estimate?.().catch(() => undefined),
    figuresWhenLoaded(),
  ])
  const figures = {
    ...dead,
    gapMs: restarted - dead.seen,
    // What PowerSync's worker picks in this browser (`powerSyncJspi` in `vite.config.ts`).
    jspi: typeof (WebAssembly as { Suspending?: unknown }).Suspending === 'function',
    openMs: dead.seen - dead.started,
    quota: estimate?.quota,
    store,
    usage: estimate?.usage,
  }
  reportClientError(`page ended without pagehide ${JSON.stringify(figures)}`, 'crash')
}

/** Blocked storage throws on access; a diagnostic must never break the page. */
function session<T>(use: (storage: Storage) => T): T | undefined {
  try {
    return use(sessionStorage)
  } catch {
    return undefined
  }
}

/** Parsed, not cast: a previous release may have written it. Anything else reads as no dead page. */
function toAlive(value: unknown): Alive | undefined {
  if (typeof value !== 'object' || value == null) return undefined
  const { hidden, path, seen, started, to } = value as Alive
  return typeof hidden === 'boolean' &&
    typeof path === 'string' &&
    typeof seen === 'number' &&
    typeof started === 'number'
    ? { hidden, path, seen, started, to: typeof to === 'string' ? to : undefined }
    : undefined
}

function toDead(value: unknown): Dead | undefined {
  const alive = toAlive(value)
  const { nav, restarted } = value as Partial<Dead>
  return alive != null && typeof restarted === 'number'
    ? { ...alive, nav: typeof nav === 'string' ? nav : undefined, restarted }
    : undefined
}
