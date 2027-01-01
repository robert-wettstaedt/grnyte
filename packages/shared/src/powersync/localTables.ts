import { column, Schema, Table } from '@powersync/common'
import { appSchema } from '#powersync/schema'

/** The device's own tables, never synced: kept apart from `appSchema`, which mirrors exactly what the server sends. */
export const localTables = {
  /** The writes that went with a row deleted before upload, by write id, for its Undo to send: `root` is that row's
   *  uuid in `queued_rows`, `tx` the upload transaction each was queued in, which is their order. */
  dropped_writes: new Table(
    { args: column.text, name: column.text, root: column.text, tx: column.integer },
    { localOnly: true },
  ),
  /** An intent: a mutator call waiting to be sent. Insert-only, so each row is an upload and nothing stays. */
  mutations: new Table({ args: column.text, created_at: column.text, name: column.text }, { insertOnly: true }),
  /** What the uploader decided about a row created on the device, by its uuid: `sent` (tried, never dropped),
   *  `dropped` (deleted before upload, kept a day for an Undo with its `dropped_writes`) or `refused` (its dependents are
   *  refused with it). A refused write is marked under its write id, never sent again, and one the server refused under
   *  its subject or places too. */
  queued_rows: new Table(
    {
      args: column.text,
      created_at: column.text,
      name: column.text,
      root: column.text,
      state: column.text,
      /** The last upload transaction queued when it was marked: a refused subject holds back only those. */
      through: column.integer,
    },
    { localOnly: true },
  ),
  /** The map searches a person ran on this device, newest by `used_at`. Never sent anywhere. */
  recent_searches: new Table({ text: column.text, used_at: column.text }, { localOnly: true }),
  /** The rows a refused write left with its values, until the server's copy replaces them: by name, as
   *  `queuedSubjects` gives it. A name can stay longer, so it counts only while its row is `pending`. */
  refused_rows: new Table({ created_at: column.text }, { localOnly: true }),
  /** What a queued delete took off the device, by the deleted row's uuid: `{ root, rows }` as JSON, for an Undo
   *  before the server's copy returns. Kept a day, as a drop. */
  removed_rows: new Table({ created_at: column.text, rows: column.text }, { localOnly: true }),
  /** A delete's write id whose Undo toast is open: its applied answer outlives the minute others are kept. */
  undo_pins: new Table({ created_at: column.text }, { localOnly: true }),
  /** What the server answered an intent, by its write id, until a waiting form read it or the person dismissed it. */
  write_outcomes: new Table(
    {
      args: column.text,
      /** The root refusal's write id, on an intent refused unsent because the row it names was refused. */
      cause: column.text,
      /** A conflict's `Conflict[]` as JSON: who changed each field or line, and when. */
      conflicts: column.text,
      created_at: column.text,
      data: column.text,
      field: column.text,
      message: column.text,
      name: column.text,
      status: column.text,
    },
    { localOnly: true },
  ),
}

/** The schema a device opens: the synced tables and its own. `appSchema.props` are resolved already, so they join
 *  as a list. */
export const deviceSchema = new Schema([
  ...appSchema.tables,
  ...Object.entries(localTables).map(([name, table]) => table.copyWithName(name)),
])
