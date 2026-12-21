import { toNotification, type NotificationRow } from '$lib/entities/feed/notification/model/mapper'
import { markReadQueue } from '@grnyte/shared/entities/feed/notification/queue'
import { cardRow, NOTIFICATION_ROW } from '@grnyte/shared/powersync/cardTree'
import { INBOX_SQL, UNREAD_SQL } from '@grnyte/shared/powersync/sql'
import { enqueue } from '@grnyte/shared/queue/queue'
import { db } from '@grnyte/shared/queue/queue.harness'
import { describe, expect, it } from 'vitest'

describe('the inbox marks', () => {
  const notification = (nid: number, createdAt: string) =>
    db.execute(`insert into notifications (id, nid, created_at, source_type) values (?, ?, ?, 'mention')`, [
      String(nid),
      nid,
      createdAt,
    ])

  it('read a queued markRead back through the inbox and the count as read up to its time only', async () => {
    await notification(1, '2026-10-02T10:00:00.123456Z')
    await notification(2, '2026-10-02T10:00:05Z')
    await enqueue(db, 'notifications.markRead', markReadQueue, { upTo: Date.UTC(2026, 9, 2, 10, 0, 0, 123) }, 'account')

    const inbox = (await db.getAll<{ row: string }>(INBOX_SQL)).map((row) =>
      toNotification(cardRow(NOTIFICATION_ROW, JSON.parse(row.row)) as NotificationRow, []),
    )
    expect(inbox.map((item) => [item.id, item.readAt == null])).toEqual([
      [2, true],
      [1, false],
    ])
    expect(await db.getAll(UNREAD_SQL, [100])).toEqual([{ nid: 2 }])
  })
})
