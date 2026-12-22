/**
 * What a native build reads out of a push. A build in the field keeps parsing this shape, so a
 * key here is only ever added. Channel ids are pinned in `@grnyte/shared`'s `channel.test.ts`.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('$env/dynamic/private', () => ({ env: {} }))

const { apnsBody } = await import('./apns.server')
const { fcmMessage } = await import('./fcm.server')

describe('the APNs body', () => {
  it('carries the alert, the badge and the pathname as notification data', () => {
    expect(
      JSON.parse(
        JSON.stringify(apnsBody({ badge: 2, body: 'Body', pathname: '/inbox', tag: 'digest', title: 'Title' })),
      ),
    ).toStrictEqual({
      aps: { alert: { body: 'Body', title: 'Title' }, badge: 2, sound: 'default' },
      body: { pathname: '/inbox' },
    })
  })

  it('leaves out what the payload does not hold', () => {
    expect(JSON.parse(JSON.stringify(apnsBody({ tag: 'digest', title: 'Title' })))).toStrictEqual({
      aps: { alert: { title: 'Title' }, sound: 'default' },
      body: {},
    })
  })
})

describe('the FCM message', () => {
  it('carries the notification with its tag, channel and count, and the pathname as data', () => {
    expect(
      JSON.parse(
        JSON.stringify(
          fcmMessage('token', {
            badge: 2,
            body: 'Body',
            channel: 'comments',
            pathname: '/inbox',
            tag: 'digest',
            title: 'Title',
          }),
        ),
      ),
    ).toStrictEqual({
      message: {
        android: {
          notification: { body: 'Body', channel_id: 'comments', notification_count: 2, tag: 'digest', title: 'Title' },
        },
        data: { pathname: '/inbox' },
        token: 'token',
      },
    })
  })

  it('leaves out what the payload does not hold', () => {
    expect(JSON.parse(JSON.stringify(fcmMessage('token', { tag: 'digest', title: 'Title' })))).toStrictEqual({
      message: { android: { notification: { tag: 'digest', title: 'Title' } }, token: 'token' },
    })
  })
})
