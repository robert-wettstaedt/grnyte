import { describe, expect, it } from 'vitest'
import { DIGEST_MAX_WAIT_MS, DIGEST_QUIET_MS, digestFloor, DIRECTED_DEBOUNCE_MS, isDigestDue } from './push'

const NOW = 1_700_000_000_000
const ago = (ms: number) => NOW - ms

describe('DIRECTED_DEBOUNCE_MS', () => {
  // A hardcoded 30s, deliberately: an edit and its immediate correction must stay one buzz.
  it('outlasts a typo fix landing', () => {
    expect(DIRECTED_DEBOUNCE_MS).toBeGreaterThan(30_000)
  })
})

describe('isDigestDue', () => {
  it('is never due with an empty queue', () => {
    expect(isDigestDue(undefined, undefined, NOW)).toBe(false)
  })

  /**
   * The rule that turns a forty-minute sector import into one buzz. Rows are still arriving, so the
   * oldest being well past the quiet period does not matter.
   */
  it('waits while events are still arriving', () => {
    expect(isDigestDue(ago(45 * 60_000), ago(60_000), NOW)).toBe(false)
  })

  it('sends once the region has gone quiet', () => {
    expect(isDigestDue(ago(45 * 60_000), ago(DIGEST_QUIET_MS), NOW)).toBe(true)
  })

  /**
   * The ceiling, and the reason it exists: a region that never goes quiet would otherwise never
   * push at all, which is a silent failure rather than a quiet one.
   */
  it('sends anyway once the oldest row is too old, however busy it still is', () => {
    expect(isDigestDue(ago(DIGEST_MAX_WAIT_MS), NOW, NOW)).toBe(true)
  })
})

describe('digestFloor', () => {
  /** Reading the feed silences the push for what was read, even though no push has gone out. */
  it('takes the reader s own progress when it is ahead', () => {
    expect(digestFloor(10, 42)).toBe(42)
  })

  /** And a push that went out is not repeated because the reader never opened the feed. */
  it('takes the push watermark when that is ahead', () => {
    expect(digestFloor(42, 10)).toBe(42)
  })

  // An account that has neither starts at the beginning, which is what watermark initialisation
  // on first subscribe exists to move off.
  it('treats a missing mark as the beginning', () => {
    expect(digestFloor(null, null)).toBe(0)
    expect(digestFloor(undefined, undefined)).toBe(0)
    expect(digestFloor(null, 7)).toBe(7)
    expect(digestFloor(7, null)).toBe(7)
  })
})
