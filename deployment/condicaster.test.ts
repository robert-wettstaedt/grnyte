import { afterEach, expect, it, vi } from 'vitest'
import { checkCondicaster } from './condicaster'

const fetchStub = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchStub)
afterEach(() => fetchStub.mockReset())

it('passes when the usage endpoint accepts the key', async () => {
  fetchStub.mockResolvedValue(Response.json({}))

  expect(await checkCondicaster('key')).toMatchObject({ level: 'ok' })
  const [url, init] = fetchStub.mock.calls[0]
  expect(url).toBe('https://condicaster.wtf/api/v1/developer/usage')
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer key')
})

it('fails when it does not', async () => {
  fetchStub.mockResolvedValue(Response.json({}, { status: 401 }))

  expect(await checkCondicaster('key')).toMatchObject({ level: 'fail' })
})

it('fails when nothing answers', async () => {
  fetchStub.mockRejectedValue(new TypeError('fetch failed'))

  expect(await checkCondicaster('key')).toMatchObject({ level: 'fail' })
})

it('warns without a key and asks nobody, since the forecast is then only hidden', async () => {
  expect(await checkCondicaster('')).toMatchObject({ level: 'warn' })
  expect(fetchStub).not.toHaveBeenCalled()
})
