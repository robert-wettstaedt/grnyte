/** How many `readQuery` calls one instance runs at once. Below the pool's `max` of 10, so a burst of
 *  reads leaves connections for writes, the session check and the error log. */
export const READ_SLOTS = 6

let taken = 0

/** A slot's release, or `undefined` when every slot is taken: the caller refuses instead of queueing on
 *  the pool. */
export function takeReadSlot(): (() => void) | undefined {
  if (taken >= READ_SLOTS) return undefined
  taken++
  let released = false
  return () => {
    if (released) return
    released = true
    taken--
  }
}
