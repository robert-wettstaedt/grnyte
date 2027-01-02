import { resolveMessage } from '$lib/ui/i18n/message'
import { describe, expect, it } from 'vitest'
import type { NotificationSourceType } from '../model/dto'
import { notificationView, type NotificationSubject } from './caption'

const notification = (over: Partial<NotificationSubject> = {}): NotificationSubject => ({
  actorName: 'Anna',
  metadata: undefined,
  object: { id: 42, type: 'route' },
  sourceType: 'mention',
  ...over,
})

const sentence = (over: Partial<NotificationSubject>) => {
  const view = notificationView(notification(over))
  return resolveMessage(view.key, view.params)
}

// Which key and values a notification picks is tested with the shared rule. Here: the web's role label, and the
// sentences themselves, which a key and its values alone cannot show.
describe('notificationView', () => {
  it.each([
    ['region_maintainer', 'Maintainer'],
    ['owner', 'Owner'],
  ])('names the granted role %s', (metadata, role) => {
    const view = notificationView(
      notification({ metadata, object: { id: 5, type: 'user' }, sourceType: 'role_changed' }),
    )

    expect(view.key).toBe('notifications_roleChanged')
    expect(view.params.role).toBe(role)
  })

  it('names the role in the recipient’s language', () => {
    const view = notificationView(notification({ metadata: 'region_user', sourceType: 'role_changed' }), {
      locale: 'de',
    })
    expect(view.params.role).toBe('Benutzer')
  })

  /**
   * The reason this goes through `roleLabelFor`. The plain label answers "Admin" for anything it
   * does not recognise, so a role that was retired since the row was written would read as a
   * promotion. Falling back to the role-less sentence is still true.
   */
  it.each(['app_admin', 'region_overlord', undefined])('falls back to the plain sentence for %s', (metadata) => {
    const view = notificationView(
      notification({ metadata, object: { id: 5, type: 'user' }, sourceType: 'role_changed' }),
    )

    expect(view.key).toBe('notifications_roleChangedPlain')
    expect(view.params.role).toBeUndefined()
  })

  // The value is passed through for every source type: what makes the two membership ones different is that
  // they are the only sentences that READ it.
  it.each(['membership_removed', 'invitation_received'] as NotificationSourceType[])(
    'resolves %s into a sentence that names the region',
    (sourceType) => {
      expect(sentence({ regionName: 'Harz', sourceType })).toContain('Harz')
    },
  )

  it('leaves the region out of a sentence that does not say it', () => {
    expect(sentence({ regionName: 'Harz', sourceType: 'mention' })).not.toContain('Harz')
  })

  const video = { object: { id: 'fil3', type: 'file' }, sourceType: 'video_ready' } as const

  // Only the cron supplies a name, and only the push needs one: the inbox says it in the row.
  it('names the place in the sentence when the cron supplied one', () => {
    expect(sentence({ ...video, objectName: 'Karma' })).toContain('Karma')
  })

  it('keeps the plain sentence for the inbox, which passes no name', () => {
    expect(sentence(video)).not.toContain('undefined')
  })

  const removal = (sourceType: NotificationSourceType, kind: string) =>
    sentence({ metadata: JSON.stringify([{ kind, name: 'Odin' }]), object: undefined, sourceType })

  it('names the one item removed, and says a region admin did it', () => {
    const removed = removal('content_removed', 'route')

    expect(removed).toContain('Odin')
    expect(removed).toContain('region admin')
    expect(removed).not.toContain('Anna')
  })

  // Passive: an app admin may have reversed it, so naming a region admin would be false.
  it('names the one item restored, without saying who restored it', () => {
    const restored = removal('content_restored', 'route')

    expect(restored).toContain('Odin')
    expect(restored).toContain('restored')
    expect(restored).not.toContain('admin')
  })

  // A photo goes by the route it hangs on, so the sentence must not read as the route removed.
  it('says a removed photo was a photo, and a reversed one was not restored', () => {
    expect(removal('content_removed', 'file')).toBe('A region admin removed your photo or video on “Odin”')
    expect(removal('content_restored', 'file')).toBe('The removal of your photo or video on “Odin” was reversed')
  })

  it('names what was reported, and nobody involved', () => {
    const closed = sentence({
      metadata: JSON.stringify({ kind: 'route', name: 'Odin', outcome: 'stays' }),
      object: undefined,
      sourceType: 'report_closed',
    })

    expect(closed).toContain('Odin')
    expect(closed).not.toContain('Anna')
  })
})
