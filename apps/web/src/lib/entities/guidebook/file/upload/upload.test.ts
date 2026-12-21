import { MAX_IMAGE_SIZE } from '@grnyte/shared/upload/limits'
import { describe, expect, it } from 'vitest'
import { formatFileSize, isValidSource, normalizeSource, sourceHost, stagingPath } from './upload'

describe('stagingPath', () => {
  it('prefixes the auth uid (the RLS scope) and keeps the extension', () => {
    const path = stagingPath('7f9c0e4a-uid', 'IMG_2041.JPG')
    expect(path).toMatch(/^7f9c0e4a-uid\/[a-z0-9-]+\.jpg$/)
  })

  it('generates distinct names for the same input', () => {
    expect(stagingPath('uid', 'a.png')).not.toBe(stagingPath('uid', 'a.png'))
  })
})

describe('formatFileSize', () => {
  it('switches to GB at the gigabyte boundary', () => {
    expect(formatFileSize(MAX_IMAGE_SIZE)).toBe('50.0 MB')
    expect(formatFileSize(2 * 1024 ** 3)).toBe('2.0 GB')
    // The boundary itself, which is the only part of this the name was ever claiming: 50MB and
    // 2GB sit either side of it and agree under `>=`, `>`, or a 1000-based divisor.
    expect(formatFileSize(1024 ** 3)).toBe('1.0 GB')
    expect(formatFileSize(1024 ** 3 - 1)).toBe('1024.0 MB')
  })
})

describe('normalizeSource / isValidSource', () => {
  it('prefixes a bare host and leaves an explicit scheme alone', () => {
    expect(normalizeSource(' youtube.com/watch?v=x ')).toBe('https://youtube.com/watch?v=x')
    expect(normalizeSource('http://vimeo.com/1')).toBe('http://vimeo.com/1')
  })

  it('treats blank input as no source, which is valid', () => {
    expect(normalizeSource('   ')).toBeUndefined()
    expect(isValidSource(undefined)).toBe(true)
  })

  /**
   * The client rule, which is stricter than the server's and is NOT a restatement of it.
   *
   * The old name here claimed this mirrored `z.url()` on the server. It does not: against the
   * installed zod 4.4.3, `z.url().safeParse('https://youtube')` succeeds, and the server field
   * (`sourceUrl` in files.remote.ts) only adds a scheme filter and a length cap on top of that. So
   * `isValidSource` requiring a dot in the hostname is an extra gate, and a reader who "synced the
   * two" would be deleting it.
   */
  it('rejects a host with no dot, which parses as a URL but is never a real origin', () => {
    expect(isValidSource(normalizeSource('youtube'))).toBe(false)
    expect(isValidSource(normalizeSource('instagram.com/reel/1'))).toBe(true)
  })

  // `file.source` is rendered as an `<a href>` (the caption's source link in Media/MediaStage.svelte), so a scheme that
  // executes has to fail this. It does, because `new URL('javascript:alert(1)').hostname` is
  // empty and carries no dot. Pinned explicitly rather than left as a side effect of the dot
  // rule, since that rule could be loosened for a plausible-sounding reason.
  it('rejects a scheme that would execute if it reached the link', () => {
    expect(isValidSource('javascript:alert(1)')).toBe(false)
    expect(isValidSource('data:text/html,<script>alert(1)</script>')).toBe(false)
  })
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
