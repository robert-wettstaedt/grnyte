import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const reportClientError = vi.fn()
vi.mock('./report', () => ({ reportClientError }))
// The latest mount's navigation hooks, to drive as Kit would.
const hooks: { after?: () => void; before?: (navigation: unknown) => void } = {}
vi.mock('$app/navigation', () => ({
  afterNavigate: (run: () => void) => (hooks.after = run),
  beforeNavigate: (run: (navigation: unknown) => void) => (hooks.before = run),
}))
vi.mock('$lib/ui/connectivity/sync.svelte', () => ({ localStoreLoaded: () => true }))
vi.mock('$lib/ui/connectivity/engine', () => ({ storeFigures: async () => ({ bytes: 4096, crud: 2 }) }))
// Each mount's teardown, so one test's listeners do not write into the next.
const mounted: (() => void)[] = []
vi.mock('svelte', () => ({ onMount: (run: () => () => void) => mounted.push(run()) }))

const { watchForCrash } = await import('./crash')

const settle = () => new Promise((done) => setTimeout(done, 0))
const stored = () => Object.entries(sessionStorage).find(([key]) => key.endsWith('.alive'))

describe('watchForCrash', () => {
  beforeEach(() => {
    sessionStorage.clear()
    vi.clearAllMocks()
  })
  afterEach(() => mounted.splice(0).forEach((teardown) => teardown()))

  it('reports the previous page in this tab when it never fired pagehide', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    sessionStorage.setItem(key!, JSON.stringify({ hidden: false, path: '/blocks/1', seen: 2000, started: 1000 }))

    watchForCrash()
    await settle()

    expect(reportClientError).toHaveBeenCalledOnce()
    const [message, scope] = reportClientError.mock.calls[0]!
    expect(scope).toBe('crash')
    expect(message).toContain('"path":"/blocks/1"')
    expect(message).toContain('"openMs":1000')
    expect(message).toContain('"crud":2')
  })

  it('reports nothing after a page that ended normally', async () => {
    watchForCrash()
    expect(stored()).toBeDefined()
    dispatchEvent(new PageTransitionEvent('pagehide'))
    // The browser's order on unload: `visibilitychange` follows `pagehide`.
    document.dispatchEvent(new Event('visibilitychange'))
    expect(stored()).toBeUndefined()

    watchForCrash()
    await settle()

    expect(reportClientError).not.toHaveBeenCalled()
  })

  it('ignores a marker it cannot read', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    sessionStorage.setItem(key!, '{"path":1}')

    watchForCrash()
    await settle()

    expect(reportClientError).not.toHaveBeenCalled()
  })

  it('keeps a dead page until its report is sent', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    sessionStorage.setItem(key!, JSON.stringify({ hidden: true, path: '/blocks/2', seen: 2000, started: 1000 }))

    watchForCrash()
    expect(sessionStorage.getItem(`${key}.unsent`)).toContain('/blocks/2')
    await settle()

    expect(sessionStorage.getItem(`${key}.unsent`)).toBeNull()
  })

  it('reports a dead page whose report the last load never sent', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    sessionStorage.removeItem(key!)
    const dead = { hidden: true, path: '/blocks/3', restarted: 2500, seen: 2000, started: 1000 }
    sessionStorage.setItem(`${key}.unsent`, JSON.stringify([dead]))

    watchForCrash()
    await settle()

    expect(reportClientError).toHaveBeenCalledOnce()
    const [message] = reportClientError.mock.calls[0]!
    expect(message).toContain('"path":"/blocks/3"')
    // The gap to the load that first found it, not to this one.
    expect(message).toContain('"gapMs":500')
  })

  it('names the navigation a page died in, and forgets it once that navigation ends', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    const to = (pathname: string, complete: Promise<void>) => ({
      complete,
      to: { url: { pathname } },
      willUnload: false,
    })

    hooks.before!(to('/blocks/7', new Promise(() => {})))
    expect(sessionStorage.getItem(key!)).toContain('"to":"/blocks/7"')
    hooks.after!()
    expect(sessionStorage.getItem(key!)).not.toContain('"to"')

    hooks.before!(to('/blocks/8', Promise.reject(new Error('aborted'))))
    await settle()
    expect(sessionStorage.getItem(key!)).not.toContain('"to"')

    hooks.before!(to('/blocks/9', new Promise(() => {})))
    watchForCrash()
    await settle()

    const [message] = reportClientError.mock.calls[0]!
    expect(message).toContain('"to":"/blocks/9"')
  })

  it('says how the finding load was loaded and which SQLite build this browser picks', async () => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ type: 'reload' } as unknown as PerformanceEntry])
    watchForCrash()
    const [key] = stored() ?? []
    sessionStorage.setItem(key!, JSON.stringify({ hidden: false, path: '/blocks/6', seen: 2000, started: 1000 }))

    watchForCrash()
    await settle()

    const [message] = reportClientError.mock.calls[0]!
    expect(message).toContain('"nav":"reload"')
    expect(message).toMatch(/"jspi":(true|false)/)
  })

  it('reports every death in a chain, not only the last', async () => {
    watchForCrash()
    const [key] = stored() ?? []
    const carried = { hidden: true, path: '/blocks/4', restarted: 2500, seen: 2000, started: 1000 }
    sessionStorage.setItem(`${key}.unsent`, JSON.stringify([carried]))
    sessionStorage.setItem(key!, JSON.stringify({ hidden: false, path: '/blocks/5', seen: 3000, started: 2500 }))

    watchForCrash()
    await vi.waitFor(() => expect(reportClientError).toHaveBeenCalledTimes(2))

    const messages = reportClientError.mock.calls.map(([message]) => message as string)
    expect(messages.some((message) => message.includes('"path":"/blocks/4"'))).toBe(true)
    expect(messages.some((message) => message.includes('"path":"/blocks/5"'))).toBe(true)
  })
})
