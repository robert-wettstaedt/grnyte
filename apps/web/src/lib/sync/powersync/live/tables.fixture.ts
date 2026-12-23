import { BasicIndex, createCollection, type SyncConfig } from '@tanstack/db'
import type { collections } from './collections'

export type Row = Record<string, unknown> & { id: string }

/** A synced table whose rows and readiness a test sets by hand, as PowerSync's collection would deliver them. */
export function fakeTable(name: string) {
  let sync!: Parameters<SyncConfig<Row, string>['sync']>[0]
  const collection = createCollection<Row, string>({
    autoIndex: 'eager',
    defaultIndexType: BasicIndex,
    getKey: (row) => row.id,
    id: `${name}-${crypto.randomUUID()}`,
    startSync: true,
    sync: { sync: (params) => void (sync = params) },
  })
  return {
    collection,
    ready: () => sync.markReady(),
    write: (rows: Row[]) => {
      sync.begin()
      for (const value of rows) sync.write({ type: collection.has(value.id) ? 'update' : 'insert', value })
      sync.commit()
    },
  }
}

/** Stands in for `collections()`: every synced table, empty until a test seeds it. */
export function fakeTables() {
  const tables = new Map<string, ReturnType<typeof fakeTable>>()
  const table = (name: string) => tables.get(name) ?? tables.set(name, fakeTable(name)).get(name)!
  return {
    collections: new Proxy({}, { get: (_, name: string) => table(name).collection }) as ReturnType<typeof collections>,
    ready: () => tables.forEach((each) => each.ready()),
    seed: (rows: Record<string, Row[]>) => Object.entries(rows).forEach(([name, value]) => table(name).write(value)),
  }
}

/** What `db.svelte` answers while the database is open; `confirmed` says whether its rows are the server's latest. */
export const openDatabase = (confirmed: () => boolean = () => true) => ({
  powerSyncOpen: () => true,
  powerSyncStatus: () => ({ forStream: () => ({ subscription: { hasSynced: true } }) }),
  streamConfirmed: confirmed,
})
