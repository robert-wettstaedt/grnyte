import { channelFor, type PushChannel } from '#push/channel'
import type { NotificationSourceType } from '#push/sourceType'
import { describe, expect, it } from 'vitest'

/** The channels the native app declares. A new notification type does not compile until it has one here. */
const CHANNELS: Record<'admin' | 'digest' | 'test' | 'uploads' | NotificationSourceType, PushChannel> = {
  admin: 'admin',
  ascent_deleted: 'directed',
  ascent_edited: 'directed',
  comment: 'comments',
  comment_reaction: 'directed',
  comment_reply: 'comments',
  community_favorite: 'reactions',
  content_removed: 'directed',
  content_reported: 'directed',
  content_restored: 'directed',
  digest: 'digest',
  invitation_received: 'directed',
  invite_accepted: 'directed',
  membership_removed: 'directed',
  mention: 'directed',
  reaction: 'reactions',
  report_closed: 'directed',
  role_changed: 'directed',
  test: 'digest',
  uploads: 'uploads-sync',
  video_ready: 'directed',
}

describe('channelFor', () => {
  it.each(Object.entries(CHANNELS) as [keyof typeof CHANNELS, PushChannel][])('puts %s on %s', (source, channel) => {
    expect(channelFor(source)).toBe(channel)
  })

  it('puts a type this build does not know on directed', () => {
    expect(channelFor('from_a_newer_build' as never)).toBe('directed')
  })
})
