import { isKnownSourceType, notificationView, type NotificationSubject } from '#entities/feed/notification/caption'
import type { NotificationSourceType } from '#push/sourceType'
import { describe, expect, it } from 'vitest'

const ROLES: Record<string, string> = { owner: 'Owner', region_maintainer: 'Maintainer' }
const roleLabel = (stored: string | undefined) => (stored == null ? undefined : ROLES[stored])

const subject = (over: Partial<NotificationSubject> = {}): NotificationSubject => ({
  actorName: 'Anna',
  metadata: undefined,
  object: { id: 42, type: 'route' },
  sourceType: 'mention',
  ...over,
})
const view = (over: Partial<NotificationSubject> = {}) => notificationView(subject(over), roleLabel)

/** Each type's sentence without metadata. A type added to the traits fails to compile here until it has one. */
const PLAIN = {
  ascent_deleted: 'notifications_ascentDeleted',
  ascent_edited: 'notifications_ascentEdited',
  comment: 'notifications_comment',
  comment_reaction: 'notifications_commentReaction',
  comment_reply: 'notifications_commentReply',
  community_favorite: 'notifications_communityFavorite',
  content_removed: 'notifications_contentRemoved',
  content_reported: 'notifications_contentReportedComment',
  content_restored: 'notifications_contentRestored',
  invitation_received: 'notifications_invitationReceived',
  invite_accepted: 'notifications_inviteAccepted',
  membership_removed: 'notifications_membershipRemoved',
  mention: 'notifications_mention',
  reaction: 'notifications_reaction',
  report_closed: 'notifications_reportActedOnComment',
  role_changed: 'notifications_roleChangedPlain',
  video_ready: 'notifications_videoReady',
} satisfies Record<NotificationSourceType, string>

describe('notificationView', () => {
  it.each(Object.entries(PLAIN) as [NotificationSourceType, string][])(
    'picks the sentence of %s',
    (sourceType, key) => {
      expect(view({ sourceType }).key).toBe(key)
    },
  )

  it('passes the actor and the region on as values', () => {
    expect(view({ regionName: 'Harz' }).params).toMatchObject({ actor: 'Anna', region: 'Harz' })
  })

  it.each(['region_maintainer', 'owner'])('names the granted role %s', (metadata) => {
    const made = view({ metadata, object: { id: 5, type: 'user' }, sourceType: 'role_changed' })
    expect(made.key).toBe('notifications_roleChanged')
    expect(made.params.role).toBe(ROLES[metadata])
  })

  it('keeps the plain sentence for a role the app does not assign', () => {
    const made = view({ metadata: 'app_admin', sourceType: 'role_changed' })
    expect(made.key).toBe('notifications_roleChangedPlain')
    expect(made.params.role).toBeUndefined()
  })

  it('hands the row what it is about', () => {
    expect(view({ object: { id: 9, type: 'ascent' } }).ref).toEqual({ id: '9', type: 'ascent' })
    expect(view({ object: { id: 'fil3', type: 'file' }, sourceType: 'video_ready' }).ref).toEqual({
      id: 'fil3',
      type: 'file',
    })
  })

  it.each([
    'ascent_deleted',
    'invitation_received',
    'invite_accepted',
    'membership_removed',
    'role_changed',
  ] as NotificationSourceType[])('hands no row to %s, whose sentence names its subject', (sourceType) => {
    expect(view({ object: { id: 5, type: 'user' }, sourceType }).ref).toBeUndefined()
  })

  it('hands no row to a notification whose object is gone', () => {
    expect(view({ object: undefined }).ref).toBeUndefined()
  })

  it('names the place of a ready video only when one is passed', () => {
    const video = (objectName?: string) => view({ objectName, sourceType: 'video_ready' })
    expect(video('Karma')).toMatchObject({ key: 'notifications_videoReadyNamed', params: { name: 'Karma' } })
    expect(video('').key).toBe('notifications_videoReady')
  })

  const removal = (sourceType: NotificationSourceType, items: { kind: string; name: string }[]) =>
    view({ metadata: JSON.stringify(items), object: undefined, sourceType })

  it.each([
    ['content_removed', 'route', 'notifications_contentRemoved'],
    ['content_removed', 'ascent', 'notifications_contentRemovedAscent'],
    ['content_removed', 'file', 'notifications_contentRemovedFile'],
    ['content_removed', 'topo', 'notifications_contentRemovedTopo'],
    ['content_restored', 'route', 'notifications_contentRestored'],
    ['content_restored', 'ascent', 'notifications_contentRestoredAscent'],
    ['content_restored', 'file', 'notifications_contentReversedFile'],
    ['content_restored', 'topo', 'notifications_contentReversedTopo'],
  ] as [NotificationSourceType, string, string][])('words %s of one %s as %s', (sourceType, kind, key) => {
    expect(removal(sourceType, [{ kind, name: 'Odin' }])).toMatchObject({ key, params: { count: 1, name: 'Odin' } })
  })

  it.each([
    ['content_removed', 'notifications_contentRemovedMany'],
    ['content_restored', 'notifications_contentRestoredMany'],
  ] as [NotificationSourceType, string][])('counts several items of %s', (sourceType, key) => {
    const items = [
      { kind: 'route', name: 'Odin' },
      { kind: 'file', name: 'Thor' },
    ]
    expect(removal(sourceType, items)).toMatchObject({ key, params: { count: 2 } })
  })

  it.each([
    ['content_reported', { kind: 'route', name: 'Odin' }, 'notifications_contentReported'],
    ['content_reported', { kind: 'comment' }, 'notifications_contentReportedComment'],
    ['content_reported', { kind: 'file', name: 'Odin' }, 'notifications_contentReportedFile'],
    ['report_closed', { kind: 'route', name: 'Odin', outcome: 'acted_on' }, 'notifications_reportActedOn'],
    ['report_closed', { kind: 'comment', outcome: 'acted_on' }, 'notifications_reportActedOnComment'],
    ['report_closed', { kind: 'ascent', name: 'Odin', outcome: 'acted_on' }, 'notifications_reportActedOnAscent'],
    ['report_closed', { kind: 'route', name: 'Odin', outcome: 'stays' }, 'notifications_reportStays'],
    ['report_closed', { kind: 'comment', outcome: 'stays' }, 'notifications_reportStaysComment'],
    ['report_closed', { kind: 'topo', name: 'Block 3', outcome: 'stays' }, 'notifications_reportStaysTopo'],
  ] as [NotificationSourceType, { kind: string; name?: string; outcome?: string }, string][])(
    'words a %s notice on %o as %s',
    (sourceType, notice, key) => {
      const made = view({ metadata: JSON.stringify(notice), object: undefined, sourceType })
      expect(made.key).toBe(key)
      expect(made.params.name).toBe(notice.name)
      expect(made.ref).toBeUndefined()
    },
  )

  it('reads metadata that is no JSON as none', () => {
    expect(view({ metadata: '{', sourceType: 'content_removed' }).key).toBe('notifications_contentRemoved')
  })
})

describe('isKnownSourceType', () => {
  it('knows each type with a sentence, and no other', () => {
    expect(Object.keys(PLAIN).every(isKnownSourceType)).toBe(true)
    expect(isKnownSourceType('poke')).toBe(false)
    expect(isKnownSourceType('toString')).toBe(false)
  })
})
