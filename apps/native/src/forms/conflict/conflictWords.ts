import { timeAgo } from '../../i18n/ago'
import { m } from '../../paraglide/messages'

/** Who else changed the field, and when. */
export interface Other {
  /** In milliseconds. */
  at: null | number
  /** Their name: `null` when they can no longer be named, `undefined` while it is not on the device. */
  author: null | string | undefined
  /** The same person, from another device. */
  you: boolean
}

export interface Person {
  nid: number
  username: null | string
}

/** The name of person `by`, as `Other` wants it. `synced`: every person the device may hold has arrived. */
export function authorOf(by: null | number, people: readonly Person[], synced: boolean) {
  const person = people.find(({ nid }) => nid === by)
  return person?.username ?? (by == null || synced ? null : undefined)
}

/** What the other version is called, on its switch and on a map. */
export const theirsOf = ({ author, you }: Pick<Other, 'author' | 'you'>) => (!you && author) || m.queued_theirs()

/** Who and when, and what their version is called. What happened stands once above the form's fields. */
export function conflictWords({ at, author, you }: Other, now: number) {
  const time = at == null ? undefined : timeAgo(at, now)
  const who = you ? m.queued_otherDevice() : author || m.queued_someoneElse()
  return {
    said: time == null ? who : `${who}, ${time}`,
    theirs: theirsOf({ author, you }),
  }
}
