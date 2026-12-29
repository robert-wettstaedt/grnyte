export interface Read {
  answered: boolean
  failed: boolean
}

export type RowsState = 'empty' | 'failed' | 'loading' | 'notDownloaded' | 'rows'

/** Why something is not there. It is only `gone` once its stream has arrived and the read has answered since. */
export function missing(
  read: Read & { offline: boolean; synced: boolean },
): 'failed' | 'gone' | 'loading' | 'notDownloaded' {
  if (read.failed) return 'failed'
  if (!read.answered) return 'loading'
  if (read.synced) return 'gone'
  return read.offline ? 'notDownloaded' : 'loading'
}

/** Rows that are there show whatever else is missing. */
export function rowsState(list: {
  offline: boolean
  read: Read
  /** How many rows there are. */
  shown: number
  /** Whether everything the rows are read from has arrived on the device. */
  synced: boolean
}): RowsState {
  const { offline, read, shown, synced } = list
  if (shown > 0) return 'rows'
  const why = missing({ ...read, offline, synced })
  return why === 'gone' ? 'empty' : why
}
