import { expect, it } from 'vitest'
import { createSources } from './sources'

const FROM = { account: 'a', apiOrigin: 'https://api.example', streamHost: 'videos.example', token: 't' }
const sources = createSources(FROM)

it('sends the token with a photo and never to the video host', () => {
  expect(sources.photo('/x/1.jpg', 256)).toMatchObject({
    headers: { Authorization: 'Bearer t' },
    uri: 'https://api.example/image/x/1.jpg?w=256',
  })
  expect(sources.video('g', 'thumbnail.jpg')).toMatchObject({
    headers: { Referer: 'https://api.example/' },
    uri: 'https://videos.example/g/thumbnail.jpg',
  })
})

it('asks without a token when there is none', () => {
  expect(createSources({ ...FROM, token: undefined }).photo('1.jpg').headers).toBeUndefined()
})

it('stores an image under its account and size, whatever the token', () => {
  const key = sources.photo('1.jpg', 256).cacheKey

  expect(createSources({ ...FROM, token: 'renewed' }).photo('1.jpg', 256).cacheKey).toBe(key)
  expect(createSources({ ...FROM, account: 'b' }).photo('1.jpg', 256).cacheKey).not.toBe(key)
  expect(sources.photo('1.jpg', 1024).cacheKey).not.toBe(key)
  expect(sources.photo('1.jpg').cacheKey).not.toBe(key)
  expect(sources.video('g', 'preview.webp').cacheKey).not.toBe(sources.video('g', 'thumbnail.jpg').cacheKey)
  expect(createSources({ ...FROM, account: 'b' }).video('g', 'preview.webp').cacheKey).not.toBe(
    sources.video('g', 'preview.webp').cacheKey,
  )
})
