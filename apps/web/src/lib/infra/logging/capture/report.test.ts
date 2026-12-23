import { beforeEach, describe, expect, it, vi } from 'vitest'

const send = vi.fn().mockResolvedValue(new Response('{}'))
vi.stubGlobal('fetch', send)

const isOnline = vi.fn()
vi.mock('$lib/ui/connectivity/online.svelte', () => ({ isOnline }))

const { reportClientError, reportIfOnline } = await import('./report')

/** The event of the nth report sent. */
const sentEvent = (nth = 0) => JSON.parse((send.mock.calls[nth][1].body as string).split('\n')[2])

describe('reportIfOnline', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('reports when the app can reach something', () => {
    isOnline.mockReturnValue(true)

    reportIfOnline(new Error(`online ${crypto.randomUUID()}`))

    expect(send).toHaveBeenCalledOnce()
  })

  // A background call that fails offline is the network saying no, and a PWA opened at a crag
  // would write one of these every load.
  it('stays quiet when it cannot', async () => {
    isOnline.mockReturnValue(false)

    reportIfOnline(new Error(`offline ${crypto.randomUUID()}`))

    expect(send).not.toHaveBeenCalled()
  })
})

describe('reportClientError', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('posts one envelope to the ingest, naming the page without its query', async () => {
    history.replaceState(null, '', '/routes/12?q=secret#hash')
    isOnline.mockReturnValue(false)
    reportClientError(new TypeError(`blocked ${crypto.randomUUID()}`), 'sw')

    const [url, init] = send.mock.calls[0]
    expect(url).toBe('/api/1/envelope/?sentry_key=grnyte')
    expect(init).toMatchObject({ keepalive: true, method: 'POST' })
    expect(sentEvent()).toMatchObject({
      exception: { values: [{ type: 'TypeError' }] },
      request: { url: `${location.origin}/routes/12` },
      tags: { online: 'false', scope: 'sw', worker: 'none' },
    })
  })

  it('sends one report when the same error fires repeatedly', async () => {
    const error = new Error(`loop ${crypto.randomUUID()}`)

    reportClientError(error)
    reportClientError(error)
    reportClientError(error)

    expect(send).toHaveBeenCalledOnce()
  })

  it('stops after the storm cap, when every turn of a loop throws a different message', async () => {
    // A module of its own: the cap counts every report of the page load, the cases above included.
    vi.resetModules()
    const fresh = await import('./report')
    for (let i = 0; i < 30; i++) fresh.reportClientError(new Error(`storm ${i}`))

    expect(send).toHaveBeenCalledTimes(20)
  })

  it('never throws, even when the send does', () => {
    send.mockImplementationOnce(() => {
      throw new Error('no network stack')
    })

    expect(() => reportClientError(new Error(`sync ${crypto.randomUUID()}`))).not.toThrow()
  })

  it('sends a report too large for a keepalive fetch without it', () => {
    const big = () => `${crypto.randomUUID()} ${'x'.repeat(9_000)}`
    reportClientError(new Error(big(), { cause: new Error(big(), { cause: new Error(big()) }) }))

    expect(send.mock.calls[0][1].keepalive).toBe(false)
  })
})
