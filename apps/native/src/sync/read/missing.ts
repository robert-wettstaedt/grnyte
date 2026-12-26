export interface Read {
  answered: boolean
  failed: boolean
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
