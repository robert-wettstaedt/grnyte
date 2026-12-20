import { closedThreadsKey, getPowerSync, powerSyncOpen } from '../db/db.svelte'

const TTL_SECONDS = 3600
/** Each held thread costs a bucket per member region, and passing 1,000 buckets stops all sync. */
const CAP = 20

type Listed = [eventId: number, stampedAt: number][]

/** Listed from the hold, so a page that unloads with a thread open still leaves it to age into the cap. */
const openHere = new Set<number>()

/**
 * Holds `eventId`'s thread on the device while open, ahead of colder buckets; the release starts its hour. The sync
 * status cannot tell an open subscription from a closed one, so this account's threads are listed here.
 */
export function holdThread(eventId: number): () => void {
  const key = closedThreadsKey()
  const held = getPowerSync()
    .syncStream('thread', { event_id: eventId })
    .subscribe({ priority: 1, ttl: TTL_SECONDS })
    .catch((error: unknown) => console.error('[threads] subscribe failed', error))
  openHere.add(eventId)
  // Room for this one once it closes.
  keepListed(stamped(eventId), CAP - 1)
  return () => {
    void held.then((subscription) => subscription?.unsubscribe())
    openHere.delete(eventId)
    // A release after sign-out or an account switch must not write into the next account's list.
    if (closedThreadsKey() === key) keepListed(stamped(eventId), CAP)
  }
}

/** Keeps the `max` closed most recently, beside those open in this page, and evicts the rest now. */
function keepListed(threads: Listed, max: number): void {
  const key = closedThreadsKey()
  // Sign-out closes the database a flush before it forgets the account.
  if (key == null || !powerSyncOpen()) return
  const sorted = threads.toSorted((a, b) => a[1] - b[1])
  const closed = sorted.filter(([id]) => !openHere.has(id))
  const evicted = new Set(closed.slice(0, Math.max(0, closed.length - max)).map(([id]) => id))
  for (const id of evicted) {
    // shortcut: a thread still open in another tab is evicted too, and reads loading there until reopened.
    void getPowerSync()
      .syncStream('thread', { event_id: id })
      .unsubscribeAll()
      .catch((error: unknown) => console.error('[threads] evict failed', error))
  }
  localStorage.setItem(key, JSON.stringify(sorted.filter(([id]) => !evicted.has(id))))
}

function listed(): Listed {
  const key = closedThreadsKey()
  try {
    return key == null ? [] : ((JSON.parse(localStorage.getItem(key) ?? '[]') as Listed) ?? [])
  } catch {
    return []
  }
}

function stamped(eventId: number): Listed {
  return [...listed().filter(([id]) => id !== eventId), [eventId, Date.now()]]
}
