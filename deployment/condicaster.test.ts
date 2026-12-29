import { afterEach, expect, it, vi } from 'vitest'
import { checkCondicaster } from './condicaster'

const fetchStub = vi.fn<typeof fetch>()
vi.stubGlobal('fetch', fetchStub)
afterEach(() => fetchStub.mockReset())

it('passes when the usage endpoint accepts the key', async () => {
  fetchStub.mockResolvedValue(Response.json({}))

  expect(await checkCondicaster('key')).toMatchObject({ level: 'ok' })
  const [url, init] = fetchStub.mock.calls[0]
  expect(url).toBe('https://condicaster-api.wtf/api/v1/developer/usage')
  expect(new Headers(init?.headers).get('authorization')).toBe('Bearer key')
  expect(new Headers(init?.headers).get('user-agent')).toBe('grnyte/1.0')
})

it('fails when it does not, and says what came back', async () => {
  fetchStub.mockResolvedValue(Response.json({}, { status: 401 }))

  expect(await checkCondicaster('key')).toEqual({
    level: 'fail',
    message: 'CONDICASTER_API_KEY is accepted by the CondiCaster API, got 401 from the API, ray none',
  })
})

it.each([
  ['text/html', 'abc-FRA', '403 not from the API, ray abc-FRA'],
  ['application/json', '##[error]text', '403 from the API, ray none'],
])('only warns on a 403 in %s, and prints no ray that is none: %s', async (type, ray, answer) => {
  fetchStub.mockResolvedValue(new Response('', { headers: { 'cf-ray': ray, 'content-type': type }, status: 403 }))

  expect(await checkCondicaster('key')).toEqual({
    level: 'warn',
    message: `CondiCaster refused the request without saying whether the key is valid: ${answer}`,
  })
})

it('fails when nothing answers', async () => {
  fetchStub.mockRejectedValue(new TypeError('fetch failed'))

  expect(await checkCondicaster('key')).toEqual({
    level: 'fail',
    message: 'CONDICASTER_API_KEY is accepted by the CondiCaster API, got no answer',
  })
})

it('warns without a key and asks nobody, since the forecast is then only hidden', async () => {
  expect(await checkCondicaster('')).toMatchObject({ level: 'warn' })
  expect(fetchStub).not.toHaveBeenCalled()
})
