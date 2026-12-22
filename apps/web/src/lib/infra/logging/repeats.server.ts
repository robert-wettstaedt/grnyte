import { withoutFrames } from './capture/stringify'

/** How long a repeat of a logged failure is counted instead of logged again. */
export const REPEAT_WINDOW_MS = 60_000

/** The most distinct failures tracked at once; past it, the oldest is forgotten and logs again. */
const MAX_KINDS = 500

const seen = new Map<string, { folded: number; since: number }>()

/**
 * Whether to log this failure now, and how many repeats of it were counted since it was last logged.
 * shortcut: per instance, and a count is only reported with the next repeat after its window; a shared
 * counter would cost the database write this exists to save.
 */
export function noteFailure(key: string, now = Date.now()): { folded: number; log: boolean } {
  const entry = seen.get(key)
  if (entry != null && now - entry.since < REPEAT_WINDOW_MS) {
    entry.folded++
    return { folded: 0, log: false }
  }
  seen.delete(key)
  if (seen.size >= MAX_KINDS) seen.delete(seen.keys().next().value!)
  seen.set(key, { folded: 0, since: now })
  return { folded: entry?.folded ?? 0, log: true }
}

/** What a logged failure says about the repeats it stands for. */
export const foldedNote = (folded: number) =>
  folded === 0 ? '' : `\n(${folded} more like this since the last one logged)`

/** What makes two logged texts the same failure: the text without its frames, which differ by call site. */
export const failureKind = (text: string) => withoutFrames(text).slice(0, 400)
