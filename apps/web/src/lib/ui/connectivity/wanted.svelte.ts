import { untilCaughtUp } from '$lib/sync/powersync/db/db.svelte'
import { reread } from '$lib/sync/resource/source.svelte'
import { forgetUnanswered } from '$lib/sync/write/write'
import { notifyError } from '$lib/ui/context/toast/toast'
import { untrack } from 'svelte'

export type Wanted<T> = {
  /** `persist` runs once earlier writes have settled: take its arguments at the tap, not inside it. */
  set: (next: T, persist: () => Promise<unknown>) => Promise<void>
  readonly value: T
}

/** Shows a tap until this device has synced past its write, then the read again, whatever it says: another device may
 *  have changed the value back meanwhile, so a read that never agrees must not keep the tap. */
export function createTap<T>(read: () => T, key: () => string) {
  let tap = $state.raw<{ key: string; value: T }>()
  // Held while writes are out: a second tap can agree with the stale read before the first write syncs back.
  let writing = $state(0)
  const unsynced = $derived(tap?.key === key() && (writing > 0 || tap.value !== read()) ? tap : undefined)
  // Dropped once the read agrees: kept, it would hide a later change from another device.
  $effect(() => {
    if (tap != null && unsynced == null) tap = undefined
  })
  let waiting: AbortController | undefined
  $effect(() => () => waiting?.abort())

  return {
    /** Shows `value` while `sent`, its write, is out and syncs back. Rejects as `sent` does. */
    show: async (value: T, sent: Promise<unknown>) => {
      const mine = { key: key(), value }
      const drop = () => {
        if (tap === mine) tap = undefined
      }
      tap = mine
      waiting?.abort()
      const { signal } = (waiting = new AbortController())
      writing++
      try {
        await sent
        if (tap === mine) {
          void untilCaughtUp(signal)
            .then(() => (tap === mine ? reread(signal) : undefined))
            .then(drop)
        }
      } catch (cause) {
        drop()
        throw cause
      } finally {
        writing--
      }
    },
    get value() {
      return unsynced == null ? read() : unsynced.value
    },
  }
}

/** {@link createTap} for a direct write: one at a time, and a refusal shows its error. */
export function createWanted<T>(read: () => T, key: () => string): Wanted<T> {
  const tap = createTap(read, key)
  // The row may have moved elsewhere, unwatched before mount: a write id kept for a retry could replay a stale answer.
  // Derived, so a rerun that answers the same value is no change.
  const current = $derived(read())
  $effect(() => {
    void current
    untrack(forgetUnanswered)
  })
  // One write at a time, so taps reach the server in order. Its gap: a send the client gave up on
  // (`SEND_LIMIT_MS`) may still commit after the next one.
  let queue: Promise<unknown> = Promise.resolve()

  return {
    set: (next, persist) => {
      const sent = queue.then(persist)
      queue = sent.catch(() => {})
      return tap.show(next, sent).catch(notifyError)
    },
    get value() {
      return tap.value
    },
  }
}
