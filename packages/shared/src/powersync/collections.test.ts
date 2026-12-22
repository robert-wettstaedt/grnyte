import { createLiveQueryCollection } from '@tanstack/db'
import { buildCollections } from '#powersync/collections'
import { db } from '#queue/queue.harness'
import { describe, expect, it } from 'vitest'

const reader = (table: ReturnType<typeof buildCollections>['content_reports']) =>
  createLiveQueryCollection({ query: (q) => q.from({ r: table }), startSync: true })

describe('buildCollections', () => {
  it('makes one collection per synced table', () => {
    expect(Object.keys(buildCollections(db))).toContain('ascents')
  })

  // The sync merges its readers' filters with `or()`, where a reader with none compiles to NULL.
  it("gives every reader with no filter the table's rows", async () => {
    await db.execute("insert into content_reports (id, note) values ('a', 'x'), ('b', 'y')")
    const table = buildCollections(db).content_reports
    const reads = [reader(table), reader(table)]
    await Promise.all(reads.map((read) => read.preload()))

    expect(reads.map((read) => read.size)).toEqual([2, 2])
  })

  it('lets go of the rows a reader asked for when it leaves', async () => {
    await db.execute("insert into content_reports (id, note) values ('a', 'x')")
    const table = buildCollections(db).content_reports
    const read = reader(table)
    await read.preload()
    expect(table.size).toBe(1)
    await read.cleanup()

    await expect.poll(() => table.size).toBe(0)
  })
})
