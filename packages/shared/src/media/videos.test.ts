import { describe, expect, it } from 'vitest'
import { sourceHost, streamUrl, videoState } from './videos'

describe('videoState', () => {
  it.each([
    ['pending', 'preparing'],
    ['failed', 'unavailable'],
    ['ready', 'media'],
    [undefined, 'media'],
    [null, 'media'],
  ])('reads %s as %s', (readiness, state) => {
    expect(videoState(readiness, false)).toBe(state)
  })

  it.each(['pending', 'failed', 'ready', undefined])('is playable for %s once this device saw it play', (readiness) => {
    expect(videoState(readiness, true)).toBe('media')
  })
})

it('addresses a video by its id', () => {
  expect(streamUrl('videos.example', 'g1', 'thumbnail.jpg')).toBe('https://videos.example/g1/thumbnail.jpg')
})

describe('sourceHost', () => {
  it('credits the host of a followable URL', () => {
    expect(sourceHost('https://www.youtube.com/watch?v=x')).toBe('www.youtube.com')
    expect(sourceHost('http://vimeo.com/1')).toBe('vimeo.com')
  })

  it('refuses a scheme that is not worth linking, however well it parses', () => {
    // Whatever this returns becomes an href. `javascript:` parses as a URL, and with an
    // authority it even yields a hostname that reads like a video site, so returning one
    // would put a script-scheme link on the page under a plausible label.
    expect(sourceHost('javascript:alert(1)')).toBeUndefined()
    expect(sourceHost('javascript://example.com/%0aalert(1)')).toBeUndefined()
    expect(sourceHost('data:text/html,<script>alert(1)</script>')).toBeUndefined()
    expect(sourceHost('mailto:someone@example.com')).toBeUndefined()
  })

  it('leaves legacy free text as no host at all', () => {
    expect(sourceHost('filmed by Jonas')).toBeUndefined()
    expect(sourceHost(undefined)).toBeUndefined()
  })
})
