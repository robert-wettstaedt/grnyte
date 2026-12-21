import { OUTLIVES_MEMBERSHIP, QUEUE_ONLY, sourceTraits, type NotificationSourceType } from '#push/sourceType'
import { describe, expect, it } from 'vitest'

const TYPES = Object.keys({
  ascent_deleted: true,
  ascent_edited: true,
  comment: true,
  comment_reaction: true,
  comment_reply: true,
  community_favorite: true,
  content_removed: true,
  content_reported: true,
  content_restored: true,
  invitation_received: true,
  invite_accepted: true,
  membership_removed: true,
  mention: true,
  reaction: true,
  report_closed: true,
  role_changed: true,
  video_ready: true,
} satisfies Record<NotificationSourceType, true>) as NotificationSourceType[]

const where = (pick: (type: NotificationSourceType) => boolean) => TYPES.filter(pick).sort()

describe('sourceTraits', () => {
  it('keeps the queue-only pair exactly, since the inbox query hash includes it', () => {
    expect(QUEUE_ONLY).toEqual(['invitation_received', 'membership_removed'])
  })

  // The notifications SELECT policy is built from this list, so a third type widens RLS too.
  it('lets only the removal notices past a region the reader left', () => {
    expect(OUTLIVES_MEMBERSHIP).toEqual(['content_removed', 'content_restored'])
  })

  it('stores no actor on a removal, a report notice or a community favorite', () => {
    expect(where((type) => sourceTraits(type).anonymous)).toEqual([
      'community_favorite',
      'content_removed',
      'content_reported',
      'content_restored',
      'report_closed',
    ])
  })

  it('mutes a community favorite with the reactions switch', () => {
    expect(sourceTraits('community_favorite').push).toBe('reactions')
  })

  it('lets only video_ready notify its own actor', () => {
    expect(where((type) => sourceTraits(type).selfAddressed)).toEqual(['video_ready'])
  })
})

describe('sourceTraits for a type this build does not know', () => {
  it('behaves as an ordinary row rather than throwing', () => {
    expect(sourceTraits('from_a_newer_build' as never)).toEqual({
      anonymous: false,
      outlivesMembership: false,
      push: 'directed',
      queueOnly: false,
      row: true,
      selfAddressed: false,
    })
  })
})
