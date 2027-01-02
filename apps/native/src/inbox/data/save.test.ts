import { UNREAD_SQL } from '@grnyte/shared/powersync/sql'
import { queuedIntents } from '@grnyte/shared/queue/queue'
import { expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import { markInboxRead } from './save'

it('reads what was shown at once, keeps what came later unread, and queues the mark for the server', async () => {
  const { db, remove } = await deviceDatabase([
    `insert into notifications (id, nid, created_at, read_at) values
      ('a', 1, '2026-11-01T10:00:00Z', null), ('b', 2, '2026-11-02T10:00:00Z', null),
      ('c', 3, '2026-11-03T10:00:00Z', null)`,
  ])
  const upTo = Date.parse('2026-11-02T10:00:00Z')

  await markInboxRead(db, 'account', upTo)

  expect(await db.getAll(UNREAD_SQL, [100])).toEqual([{ nid: 3 }])
  const queued = (await queuedIntents(db)).map(({ args, name }) => ({ args: JSON.parse(args), name }))
  expect(queued).toEqual([{ args: { upTo }, name: 'notifications.markRead' }])
  await remove()
})
