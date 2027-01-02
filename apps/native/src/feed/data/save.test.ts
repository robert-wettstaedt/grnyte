import { queuedIntents } from '@grnyte/shared/queue/queue'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { markFeedSeen, saveReaction } from './save'

let db: PowerSyncDatabase
let remove: () => Promise<void>

const queued = async () => (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))
const held = () =>
  db.getAll('select body, user_fk from reactions where event_fk = 100 and deleted_at is null order by user_fk')

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase([
    `insert into users (id, nid, auth_user_fk) values ('1', 1, 'account'), ('2', 2, 'other')`,
    `insert into events (id, nid, region_fk) values ('100', 100, 1), ('101', 101, 1)`,
    // Somebody else's, and the reader's own emoji on a comment: neither is the reader's on the event.
    `insert into reactions (id, nid, event_fk, parent_fk, region_fk, user_fk, type, body) values
      ('8', 8, 100, null, 1, 2, 'emoji', '👍'), ('9', 9, 100, 7, 1, 1, 'emoji', '🤔')`,
    `insert into user_settings (id, nid, auth_user_fk, seen_up_to_event_at) values ('1', 1, 'account', '2026-12-01T00:00:00Z')`,
  ]))
})
afterEach(() => remove())

describe('saveReaction', () => {
  const comment = { body: '🤔', user_fk: 1 }
  const other = { body: '👍', user_fk: 2 }

  it('shows an emoji at once and queues it for the server', async () => {
    await saveReaction(db, 'account', 100, '🔥')
    expect(await held()).toEqual(expect.arrayContaining([comment, other, { body: '🔥', user_fk: 1 }]))
    expect(await queued()).toEqual([{ args: { emoji: '🔥', eventId: 100, on: true }, name: 'reactions.toggle' }])
  })

  it('changes it, one emoji per person', async () => {
    await saveReaction(db, 'account', 100, '🔥')
    await saveReaction(db, 'account', 100, '💪')
    expect(await held()).toHaveLength(3)
    expect(await held()).toContainEqual({ body: '💪', user_fk: 1 })
  })

  it('takes back the one the device holds when it runs', async () => {
    await saveReaction(db, 'account', 100, '🔥')
    await saveReaction(db, 'account', 100, undefined)
    expect(await held()).toEqual([comment, other])
    expect((await queued())[1].args).toEqual({ emoji: '🔥', eventId: 100, on: false })
  })

  it('moves the one on another event of the row to the first, and takes back both', async () => {
    const own = () =>
      db.getAll(`select body, event_fk from reactions
        where user_fk = 1 and parent_fk is null and deleted_at is null order by event_fk`)
    await saveReaction(db, 'account', 101, '👍')
    await saveReaction(db, 'account', 100, '🔥', [101])
    expect(await own()).toEqual([{ body: '🔥', event_fk: 100 }])
    await saveReaction(db, 'account', 101, '👍')
    await saveReaction(db, 'account', 100, undefined, [101])
    expect(await own()).toEqual([])
  })

  it('takes back what the feed shows on events the device does not hold, each its own', async () => {
    const shown = (id: number) => ({ 900: '🔥', 901: '💪' })[id]
    const ids = await saveReaction(db, 'account', 900, undefined, [901, 902], shown)
    expect(await queued()).toEqual([
      { args: { emoji: '🔥', eventId: 900, on: false }, name: 'reactions.toggle' },
      { args: { emoji: '💪', eventId: 901, on: false }, name: 'reactions.toggle' },
    ])
    expect(ids).toHaveLength(2)
    expect((await queuedIntents(db)).map(({ id }) => id)).toEqual(ids)
  })

  it('changes it on such an event, and takes back the one on another event of the row', async () => {
    const ids = await saveReaction(db, 'account', 900, '👍', [901], () => '💪')
    expect((await queued()).map(({ args }) => args)).toEqual([
      { emoji: '👍', eventId: 900, on: true },
      { emoji: '💪', eventId: 901, on: false },
    ])
    expect(ids).toHaveLength(2)
  })

  it('takes back the one the device holds, whatever the feed shows', async () => {
    await saveReaction(db, 'account', 100, '🔥')
    await saveReaction(db, 'account', 100, undefined, [], () => '💪')
    expect((await queued())[1].args).toEqual({ emoji: '🔥', eventId: 100, on: false })
  })

  it('does nothing when there is none to take back', async () => {
    await saveReaction(db, 'account', 100, undefined)
    expect(await queued()).toEqual([])
  })
})

describe('markFeedSeen', () => {
  const at = (day: string) => Date.parse(`${day}T00:00:00Z`)

  it('moves forward', async () => {
    await markFeedSeen(db, 'account', at('2026-12-02'))
    expect(await queued()).toEqual([{ args: { seenAt: at('2026-12-02') }, name: 'notifications.markFeedSeen' }])
    // The device moved with it, so the same feed queues nothing again.
    await markFeedSeen(db, 'account', at('2026-12-02'))
    expect(await queued()).toHaveLength(1)
  })

  it('never moves back, and queues nothing for it', async () => {
    await markFeedSeen(db, 'account', at('2026-12-01'))
    await markFeedSeen(db, 'account', at('2026-11-30'))
    expect(await queued()).toEqual([])
  })
})
