import { DIGEST_TAG, directedTag, isPushPayload } from '#push/payload'
import { describe, expect, it } from 'vitest'

describe('tags', () => {
  /**
   * A digest is a complete restatement, so a new one must REPLACE the last rather than stack,
   * which is what one fixed tag across every send buys. Directed events are each their own
   * sentence, so they must not replace one another, nor collapse into the digest.
   *
   * The digest tag's literal value is not asserted: every consumer imports the constant and
   * `sw.ts` hands `payload.tag` to `showNotification` without comparing it, so the string is a
   * rename. What has to hold is that the tags stay distinct.
   */
  it('gives every directed row its own tag', () => {
    expect(directedTag(1)).not.toBe(directedTag(2))
    expect(directedTag(1)).not.toBe(DIGEST_TAG)
  })
})

describe('isPushPayload', () => {
  // The contract the service worker parses. 1.0 shipped a worker reading a shape nothing
  // produced, and the failure was invisible: the push arrives and nothing appears.
  it('accepts what the sender produces', () => {
    expect(
      isPushPayload({ badge: 3, body: 'and 4 more updates', pathname: '/feed', tag: 'digest', title: 'Anna' }),
    ).toBe(true)
  })

  it('requires a tag and a title, which are what replacement and the headline need', () => {
    expect(isPushPayload({ title: 'Anna' })).toBe(false)
    expect(isPushPayload({ tag: 'digest' })).toBe(false)
  })

  it('accepts a payload with nothing optional set', () => {
    expect(isPushPayload({ tag: 'digest', title: 'Anna' })).toBe(true)
  })

  it('rejects a wrong type on an optional field rather than passing it to showNotification', () => {
    expect(isPushPayload({ badge: '3', tag: 'digest', title: 'Anna' })).toBe(false)
    expect(isPushPayload({ body: 42, tag: 'digest', title: 'Anna' })).toBe(false)
    expect(isPushPayload({ pathname: 42, tag: 'digest', title: 'Anna' })).toBe(false)
  })

  it('rejects what is not an object at all, which is what a probe or an older sender delivers', () => {
    expect(isPushPayload(undefined)).toBe(false)
    expect(isPushPayload(null)).toBe(false)
    expect(isPushPayload('digest')).toBe(false)
  })

  // Passthrough, unlike Zod's `parse`: a sender one release ahead should still buzz the phone.
  it('keeps a payload carrying a field this release does not know', () => {
    expect(isPushPayload({ nextRelease: true, tag: 'digest', title: 'Anna' })).toBe(true)
  })
})
