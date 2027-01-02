export interface Read {
  answered: boolean
  failed: boolean
}

export type RowsState = 'empty' | 'failed' | 'loading' | 'notDownloaded' | 'rows'

interface List {
  offline: boolean
  read: Read
  /** How many rows there are. */
  shown: number
  /** Whether everything the rows are read from has arrived on the device. */
  synced: boolean
}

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
export const rowsState = (list: List): RowsState => (list.shown > 0 ? 'rows' : derivedState(list))

/** Rows that one more could still change, such as the projects of a logbook, show only once nothing is missing. */
export function derivedState({ offline, read, shown, synced }: List): RowsState {
  const why = missing({ ...read, offline, synced })
  if (why !== 'gone') return why
  return shown > 0 ? 'rows' : 'empty'
}
