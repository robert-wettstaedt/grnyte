import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted((): Record<string, string | undefined> => ({}))
vi.mock('$env/dynamic/private', () => ({ env }))

const { conditions, lookup } = await import('./condicaster.server')

const NOW = new Date('2026-12-21T09:30:00Z')
const centre = { lat: 46.55, long: 9.45 }
const crag = { crag_id: 7, crag_name: 'Testing Slab', timezone: 'Europe/Zurich' }
const fetchStub = vi.fn<typeof fetch>()

const logged = vi.spyOn(console, 'error').mockImplementation(() => {})

const answer = (body: unknown, init?: ResponseInit) => fetchStub.mockResolvedValue(Response.json(body, init))

beforeEach(() => {
  env.CONDICASTER_API_KEY = 'test-key'
  env.CONDICASTER_FIXTURES = undefined
  vi.stubGlobal('fetch', fetchStub)
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
  fetchStub.mockReset()
  logged.mockClear()
})

describe('with a key', () => {
  it('sends the lookup the given centre and nothing else, with the key', async () => {
    answer({ data: [crag] })

    expect(await lookup(centre)).toEqual({
      ok: true,
      value: { id: 7, name: 'Testing Slab', timezone: 'Europe/Zurich' },
    })
    const [url, init] = fetchStub.mock.calls[0]
    expect(String(url)).toBe('https://condicaster-api.wtf/api/v1/crags?lat=46.55&limit=1&lon=9.45&radius_km=10')
    expect(new Headers(init?.headers).get('authorization')).toBe('Bearer test-key')
    expect(new Headers(init?.headers).get('user-agent')).toBe('grnyte/1.0')
    expect(init?.signal).toBeInstanceOf(AbortSignal)
  })

  it('asks for one crag-local day', async () => {
    answer({ data: [{ condiscore: 3.4, valid_at: '2026-12-21T09:00:00Z' }] })

    expect(await conditions(7, '2026-12-21', 'hourly')).toMatchObject({ ok: true, value: [{ score: 3.4 }] })
    expect(String(fetchStub.mock.calls[0][0])).toBe(
      'https://condicaster-api.wtf/api/v1/crags/7/conditions?date=2026-12-21&resolution=hourly',
    )
  })

  it.each([
    ['seconds', '120', new Date('2026-12-21T09:32:00Z')],
    ['a date', 'Mon, 21 Dec 2026 10:00:00 GMT', new Date('2026-12-21T10:00:00Z')],
    ['nonsense', 'soon', null],
    ['nothing', undefined, null],
  ])('is unavailable on 429 and reports a Retry-After given as %s', async (_, header, retryAt) => {
    answer({}, { headers: header == null ? {} : { 'retry-after': header }, status: 429 })

    expect(await lookup(centre)).toEqual({ ok: false, retryAt })
  })

  it.each(['99999999999999999999', 'Fri, 31 Dec 9999 23:59:59 GMT'])(
    'waits a day at most, whatever Retry-After says: %s',
    async (header) => {
      answer({}, { headers: { 'retry-after': header }, status: 429 })

      expect(await lookup(centre)).toEqual({ ok: false, retryAt: new Date('2026-12-22T09:30:00Z') })
    },
  )

  it('is unavailable on 503, without a time to wait for', async () => {
    answer({}, { headers: { 'retry-after': '120' }, status: 503 })

    expect(await lookup(centre)).toEqual({ ok: false, retryAt: null })
  })

  it.each([
    ['the API', 'application/json', '403 from the API, ray abc-FRA'],
    ['what stands in front of it', 'text/html; charset=UTF-8', '403 not from the API, ray abc-FRA'],
  ])('logs a refusal by %s as such, without the cell centre', async (_, type, reason) => {
    fetchStub.mockResolvedValue(
      new Response('{}', { headers: { 'cf-ray': 'abc-FRA', 'content-type': type }, status: 403 }),
    )

    expect(await lookup(centre)).toEqual({ ok: false, retryAt: null })
    expect(logged.mock.calls).toEqual([['[forecast] CondiCaster call failed:', reason]])
  })

  it.each([new DOMException('timed out', 'TimeoutError'), new TypeError('fetch failed')])(
    'is unavailable when the call fails: %s',
    async (cause) => {
      fetchStub.mockRejectedValue(cause)

      expect(await lookup(centre)).toEqual({ ok: false, retryAt: null })
    },
  )

  it('is unavailable when the answer has another shape', async () => {
    answer({ crags: [] })

    expect(await lookup(centre)).toEqual({ ok: false, retryAt: null })
  })
})

it('answers unavailable without a key, logs that, and calls nobody', async () => {
  env.CONDICASTER_API_KEY = ''

  expect(await lookup(centre)).toEqual({ ok: false, retryAt: null })
  expect(logged.mock.calls).toEqual([['[forecast] CondiCaster call failed:', 'CONDICASTER_API_KEY is not set']])
  expect(await conditions(7, '2026-12-21', 'daily')).toEqual({ ok: false, retryAt: null })
  expect(fetchStub).not.toHaveBeenCalled()
})

describe('in fixture mode', () => {
  beforeEach(() => {
    env.CONDICASTER_FIXTURES = '1'
  })

  it('answers every call from fixtures and calls nobody, key or not', async () => {
    const found = await lookup(centre)
    expect(found).toMatchObject({ ok: true, value: { name: 'Fixture Crag (not real)' } })
    for (const date of ['2026-12-21', '2026-12-22', '2026-12-23']) {
      expect(await conditions(1, date, 'daily')).toMatchObject({ ok: true, value: { high: 7.6, low: -2.4 } })
    }

    const day = await conditions(1, '2026-12-22', 'hourly')
    expect(day.ok && day.value).toHaveLength(24)
    expect(day).toHaveProperty('value.13.at', '2026-12-22T13:00:00.000Z')
    expect(fetchStub).not.toHaveBeenCalled()
  })

  it('finds no crag south of the equator, so the empty case can be driven', async () => {
    expect(await lookup({ lat: -33.05, long: 19.25 })).toEqual({ ok: true, value: null })
  })
})
