import { pathnameFor } from '#push/pathname'
import { describe, expect, it } from 'vitest'

describe('pathnameFor', () => {
  const row = { eventFk: null, fileFk: null, reactionFk: null, sourceType: 'mention' } as const

  it('sends the queue-only pair somewhere that can show them', () => {
    // Neither has an inbox row, so `/notifications` would be a dead end.
    expect(pathnameFor({ ...row, sourceType: 'invitation_received' })).toBe('/settings')
    expect(pathnameFor({ ...row, sourceType: 'membership_removed' })).toBe('/')
  })

  it('prefers the queue-only destination over a file the row also names', () => {
    expect(pathnameFor({ ...row, fileFk: 'abc', sourceType: 'invitation_received' })).toBe('/settings')
  })

  it('opens the card, and scrolls to the comment when there is one', () => {
    expect(pathnameFor({ ...row, eventFk: 12 })).toBe('/events/12')
    expect(pathnameFor({ ...row, eventFk: 12, reactionFk: 5 })).toBe('/events/12?comment=5')
  })

  it('prefers the bare file surface over the card', () => {
    expect(pathnameFor({ ...row, eventFk: 12, fileFk: 'abc' })).toBe('/f/abc')
  })

  it('opens a removal notice on its statement', () => {
    expect(pathnameFor({ ...row, decisionFk: 7, sourceType: 'content_removed' })).toBe('/notices/7')
    expect(pathnameFor({ ...row, regionFk: 3, sourceType: 'content_reported' })).toBe('/regions/3/moderation')
  })

  it('opens moderation for a report only, though every row names a region', () => {
    expect(pathnameFor({ ...row, eventFk: 12, regionFk: 3 })).toBe('/events/12')
    expect(pathnameFor({ ...row, sourceType: 'content_reported' })).toBe('/notifications')
  })

  it('falls back to the inbox for a row that names no card', () => {
    expect(pathnameFor(row)).toBe('/notifications')
  })
})
